import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { STORAGE_KEYS, STORAGE_PREFIX } from "@/constants/storage-keys";

import { clearUserStorage, readStored, writeStored } from "./local-store";

const scope = { company: "co", branch: "" };

beforeEach(() => window.localStorage.clear());

describe("local store", () => {
  it("gives back what was stored", () => {
    writeStored(STORAGE_KEYS.theme, "dark");
    expect(readStored(STORAGE_KEYS.theme, z.string())).toBe("dark");
  });

  it("ignores a value that no longer fits, or is not JSON", () => {
    writeStored(STORAGE_KEYS.theme, { old: true });
    expect(readStored(STORAGE_KEYS.theme, z.string())).toBeNull();
    window.localStorage.setItem(STORAGE_PREFIX + STORAGE_KEYS.theme, "{broken");
    expect(readStored(STORAGE_KEYS.theme, z.string())).toBeNull();
  });

  it("forgets a person's data and keeps the device's settings", () => {
    writeStored(STORAGE_KEYS.theme, "dark");
    writeStored(STORAGE_KEYS.owner, "asha");
    writeStored(STORAGE_KEYS.claimsFilters(scope), { status: "pending" });
    writeStored(STORAGE_KEYS.claimDraft(scope, "expense"), { description: "Taxi" });
    window.localStorage.setItem("someone-else", "kept");
    clearUserStorage();
    expect(readStored(STORAGE_KEYS.theme, z.string())).toBe("dark");
    expect(readStored(STORAGE_KEYS.owner, z.string())).toBeNull();
    expect(readStored(STORAGE_KEYS.claimsFilters(scope), z.unknown())).toBeNull();
    expect(readStored(STORAGE_KEYS.claimDraft(scope, "expense"), z.unknown())).toBeNull();
    expect(window.localStorage.getItem("someone-else")).toBe("kept");
  });
});
