import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/api/errors";
import { APP_ERROR_CODE } from "@/types/api";

import { outbox, syncOutbox } from "./outbox";

const { create, uploadReceipt } = vi.hoisted(() => ({ create: vi.fn(), uploadReceipt: vi.fn() }));
vi.mock("./api", () => ({ claimsApi: { create, uploadReceipt } }));
vi.mock("@/lib/storage/idb", async () => ({ idb: (await import("@/test/memory-idb")).memoryIdb }));

const scope = { company: "co", branch: "" };
const claim = (overrides = {}) => ({
  ...scope,
  owner: "asha",
  type: "expense" as const,
  date: "2026-12-19",
  description: "Taxi",
  items: [{ uniqueName: "travel", name: "Travel", amount: 120 }],
  paymentMode: { uniqueName: "cash", name: "Cash" },
  receipts: [],
  ...overrides,
});
const setOnline = (online: boolean) =>
  Object.defineProperty(navigator, "onLine", { configurable: true, value: online });
const states = () => outbox.list().map((item) => item.state);

beforeEach(async () => {
  await outbox.clear();
  create.mockReset().mockResolvedValue(undefined);
  uploadReceipt.mockReset().mockResolvedValue({ uniqueName: "file-1" });
  setOnline(true);
});

describe("claims waiting to upload", () => {
  it("uploads the photo first, then the claim with the photo's id, then forgets it", async () => {
    const photo = new Blob(["jpeg"], { type: "image/jpeg" });
    await outbox.add(claim({ receipts: [{ name: "bill.jpg", uniqueName: null, file: photo }] }));
    expect(await syncOutbox("asha", scope)).toBe(1);
    expect(uploadReceipt).toHaveBeenCalledTimes(1);
    expect(uploadReceipt.mock.calls[0]?.[0]).toEqual(scope);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ company: "co", description: "Taxi", receipts: ["file-1"] }),
    );
    expect(outbox.list()).toEqual([]);
  });

  it("sends nothing while offline", async () => {
    setOnline(false);
    await outbox.add(claim());
    expect(await syncOutbox("asha", scope)).toBe(0);
    expect(create).not.toHaveBeenCalled();
    expect(states()).toEqual(["waiting"]);
  });

  it("leaves another person's and another company's claims alone", async () => {
    await outbox.add(claim({ owner: "ravi" }));
    await outbox.add(claim({ company: "other" }));
    expect(await syncOutbox("asha", scope)).toBe(0);
    expect(create).not.toHaveBeenCalled();
  });

  it("shows the server's reason when a claim is refused, and goes on to the next", async () => {
    create.mockRejectedValueOnce(appError(APP_ERROR_CODE.validation, "Date is locked", 400));
    await outbox.add(claim({ description: "First" }));
    await outbox.add(claim({ description: "Second" }));
    expect(await syncOutbox("asha", scope)).toBe(1);
    expect(outbox.list()).toMatchObject([
      { description: "First", state: "failed", error: "Date is locked" },
    ]);
  });

  it("does not resend by itself when the connection dropped mid-send", async () => {
    create.mockRejectedValue(appError(APP_ERROR_CODE.network));
    await outbox.add(claim());
    expect(await syncOutbox("asha", scope)).toBe(0);
    // It may have reached the server, so the person decides.
    expect(states()).toEqual(["unconfirmed"]);
    expect(await syncOutbox("asha", scope)).toBe(0);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("keeps a photo that is already uploaded when a later step fails", async () => {
    const photo = new Blob(["jpeg"], { type: "image/jpeg" });
    create.mockRejectedValueOnce(appError(APP_ERROR_CODE.server));
    await outbox.add(claim({ receipts: [{ name: "bill.jpg", uniqueName: null, file: photo }] }));
    await syncOutbox("asha", scope);
    const [stuck] = outbox.list();
    expect(stuck?.receipts).toEqual([{ name: "bill.jpg", uniqueName: "file-1", file: null }]);
    await outbox.requeue(stuck!.id);
    expect(await syncOutbox("asha", scope)).toBe(1);
    expect(uploadReceipt).toHaveBeenCalledTimes(1);
  });
});
