import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { SelectionList } from "./selection-list";

const companies = [
  "Acme Traders",
  "Blue Sky Foods",
  "Cedar Works",
  "Delta Motors",
  "Acme Labs",
  "Echo",
].map((name, index) => ({ uniqueName: `c${index}`, name }));

function show(items = companies) {
  const onSelect = vi.fn();
  render(
    <SelectionList label="Companies" items={items} onSelect={onSelect} text={messages.companies} />,
  );
  return { onSelect, user: userEvent.setup() };
}
const names = () => screen.getAllByTestId(TEST_IDS.selectionItem).map((item) => item.textContent);

afterEach(cleanup);
beforeEach(() => window.history.replaceState(null, "", "/companies"));

describe("SelectionList", () => {
  it("narrows the list as you type and keeps the search in the address", async () => {
    const { user } = show();
    await user.type(screen.getByTestId(TEST_IDS.selectionSearch), "acme");
    expect(names()).toEqual(["Acme Traders", "Acme Labs"]);
    expect(window.location.search).toBe("?q=acme");
  });

  it("starts from the search in the address, as after a reload", () => {
    window.history.replaceState(null, "", "/companies?q=blue");
    show();
    expect(screen.getByTestId(TEST_IDS.selectionSearch)).toHaveValue("blue");
    expect(names()).toEqual(["Blue Sky Foods"]);
  });

  it("says so when nothing matches", async () => {
    const { user } = show();
    await user.type(screen.getByTestId(TEST_IDS.selectionSearch), "zzz");
    expect(screen.getByText(messages.companies.noMatchTitle)).toBeInTheDocument();
  });

  it("chooses the first match with Enter", async () => {
    const { user, onSelect } = show();
    await user.type(screen.getByTestId(TEST_IDS.selectionSearch), "delta{Enter}");
    expect(onSelect).toHaveBeenCalledWith("c3");
  });

  it("moves through the rows with the arrow keys, Home and End", async () => {
    const { user, onSelect } = show();
    const search = screen.getByTestId(TEST_IDS.selectionSearch);
    const rows = screen.getAllByTestId(TEST_IDS.selectionItem);
    search.focus();
    await user.keyboard("{ArrowDown}");
    expect(rows[0]).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(rows[2]).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(rows[1]).toHaveFocus();
    await user.keyboard("{End}");
    expect(rows.at(-1)).toHaveFocus();
    await user.keyboard("{Home}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("c0");
  });

  it("shows no search box for a short list", () => {
    show(companies.slice(0, 2));
    expect(screen.queryByTestId(TEST_IDS.selectionSearch)).not.toBeInTheDocument();
  });
});
