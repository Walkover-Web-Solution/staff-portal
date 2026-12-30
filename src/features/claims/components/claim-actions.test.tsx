import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";

import type { Claim } from "../schema";
import { ClaimActions } from "./claim-actions";

const claim: Claim = {
  uniqueName: "c1",
  status: "pending",
  type: "expense",
  amount: 1250,
  currencySymbol: "₹",
  date: "19-12-2026",
  accountName: "Travel",
  description: "",
  statusMessage: "",
  receipts: [],
  createdBy: "Asha",
};

function show(changes: Partial<Claim> = {}) {
  const onCopyReminder = vi.fn();
  render(
    <ClaimActions
      claim={{ ...claim, ...changes }}
      onCopyReminder={onCopyReminder}
      back={<a href={ROUTES.pettyCash}>Back</a>}
    />,
  );
  return { onCopyReminder, bar: within(screen.getByTestId(TEST_IDS.claimActions)) };
}

afterEach(cleanup);

describe("ClaimActions", () => {
  it("offers to raise again and copy a reminder while a request waits", async () => {
    const { bar, onCopyReminder } = show();
    expect(bar.getByTestId(TEST_IDS.claimCopy)).toHaveAttribute(
      "href",
      ROUTES.copyClaim("expense", "c1"),
    );
    await userEvent.click(bar.getByTestId(TEST_IDS.claimReminder));
    expect(onCopyReminder).toHaveBeenCalledOnce();
    expect(bar.getByTestId(TEST_IDS.plannedWithdraw)).toBeDisabled();
    expect(bar.queryByTestId(TEST_IDS.claimCorrect)).not.toBeInTheDocument();
  });

  it("offers to correct a rejected request, in the same place", () => {
    const { bar } = show({ status: "rejected" });
    expect(bar.getByTestId(TEST_IDS.claimCorrect)).toHaveAttribute(
      "href",
      ROUTES.correctClaim("expense", "c1"),
    );
    expect(bar.queryByTestId(TEST_IDS.claimCopy)).not.toBeInTheDocument();
    expect(bar.queryByTestId(TEST_IDS.claimReminder)).not.toBeInTheDocument();
  });

  it("always has the way back, even for a request of an unknown kind", () => {
    const { bar } = show({ status: null, type: null });
    expect(bar.getAllByRole("link")).toHaveLength(1);
    expect(bar.getByText("Back")).toBeInTheDocument();
  });
});
