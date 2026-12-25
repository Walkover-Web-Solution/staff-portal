import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CLAIMS_FILTERS, filtersFromUrl, filtersToUrl } from "./filters";

const open = (query: string) => window.history.replaceState(null, "", `/petty-cash${query}`);

beforeEach(() => open(""));

describe("claims filters in the address", () => {
  it("reads nothing from a plain address, so remembered filters can apply", () => {
    expect(filtersFromUrl()).toBeNull();
  });

  it("reads the period, custom dates and status", () => {
    open("?period=custom&from=01-12-2026&to=19-12-2026&status=rejected");
    expect(filtersFromUrl()).toEqual({
      period: "custom",
      from: "01-12-2026",
      to: "19-12-2026",
      status: "rejected",
    });
  });

  it("falls back to the default for a value it does not know", () => {
    open("?period=someday&status=lost");
    expect(filtersFromUrl()).toEqual(DEFAULT_CLAIMS_FILTERS);
  });

  it("writes only what differs from the default view", () => {
    expect(filtersToUrl(DEFAULT_CLAIMS_FILTERS)).toEqual({
      period: null,
      status: null,
      from: null,
      to: null,
    });
    expect(
      filtersToUrl({ period: "lastMonth", from: "01-12-2026", to: "", status: "pending" }),
    ).toEqual({ period: "lastMonth", status: "pending", from: null, to: null });
  });
});
