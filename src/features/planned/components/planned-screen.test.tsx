import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PLANNED, toPlanned } from "@/constants/planned";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { PlannedPreview } from "./planned-screen";

afterEach(cleanup);

describe("PlannedPreview", () => {
  it.each(Object.values(PLANNED))("shows %s as not working, with nothing to fill in", (feature) => {
    render(<PlannedPreview feature={feature} />);
    const page = within(screen.getByTestId(TEST_IDS.plannedScreen));
    expect(page.getByRole("status")).toHaveTextContent(messages.plannedPage.notYet);
    for (const field of page.queryAllByRole("textbox")) expect(field).toBeDisabled();
    expect(page.queryByRole("button")).not.toBeInTheDocument();
    // No amount or number that could be taken for a real one.
    for (const cell of page.queryAllByRole("cell")) expect(cell.textContent).not.toMatch(/\d/);
  });

  it("knows only its own pages", () => {
    expect(toPlanned("bill")).toBe("bill");
    expect(toPlanned("payroll")).toBeNull();
  });
});
