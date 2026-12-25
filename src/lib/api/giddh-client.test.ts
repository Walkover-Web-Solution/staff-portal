import { afterEach, describe, expect, it, vi } from "vitest";

import { GIDDH_API } from "@/constants/giddh-api";
import { REGION } from "@/constants/regions";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({
  getServerEnv: () => ({ GIDDH_API_URL: "https://giddh.example" }),
}));
const { giddhRequest } = await import("./giddh-client");

const session = {
  sessionId: "sid",
  region: REGION.india,
  company: { uniqueName: "co", name: "Co", branchCount: 2 },
  branch: { uniqueName: "br", name: "Br" },
};

afterEach(() => vi.restoreAllMocks());

async function calledUrl(request: Parameters<typeof giddhRequest>[0]): Promise<URL> {
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify({ status: "success", body: [] })));
  await giddhRequest(request);
  return new URL(String(fetchMock.mock.calls[0]![0]));
}

describe("branch context (D4)", () => {
  it("adds the branch to company calls", async () => {
    const url = await calledUrl({ path: GIDDH_API.claims("co"), session });
    expect(url.searchParams.get("branchUniqueName")).toBe("br");
  });

  it("keeps an explicit empty branch, so every branch is listed", async () => {
    const query = { branchUniqueName: "" };
    const url = await calledUrl({ path: GIDDH_API.branches("co"), query, session });
    expect(url.searchParams.get("branchUniqueName")).toBe("");
  });

  it("leaves it off user calls and one-branch companies", async () => {
    const user = await calledUrl({ path: GIDDH_API.companies("u"), session });
    expect(user.searchParams.has("branchUniqueName")).toBe(false);
    vi.restoreAllMocks();
    const single = { ...session, company: { ...session.company, branchCount: 1 } };
    const url = await calledUrl({ path: GIDDH_API.claims("co"), session: single });
    expect(url.searchParams.has("branchUniqueName")).toBe(false);
  });
});
