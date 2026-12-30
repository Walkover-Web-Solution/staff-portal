import { Bell, Copy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { SoonBadge } from "@/components/shared/soon-badge";
import { Button } from "@/components/ui/button";
import { CLAIM_STATUS } from "@/constants/claims";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import type { Claim } from "../schema";

type ClaimActionsProps = {
  claim: Claim;
  onCopyReminder: () => void;
  /** The way back to the list. */
  back: ReactNode;
};

/**
 * What can be done with a request. The bar stays under the app header while the
 * details scroll, so no button has to be looked for. Two columns on a phone;
 * a label too long for its half takes a second line.
 */
export function ClaimActions({ claim, onCopyReminder, back }: ClaimActionsProps) {
  const text = messages.claimDetails;
  const { type, status, uniqueName } = claim;
  const isPending = status === CLAIM_STATUS.pending;
  const isRejected = status === CLAIM_STATUS.rejected;
  return (
    <div
      role="group"
      aria-label={text.actions}
      data-testid={TEST_IDS.claimActions}
      className="sticky top-[calc(3.75rem+env(safe-area-inset-top))] z-20 -mx-4 grid grid-cols-2 gap-2 border-b bg-page px-4 py-3 *:px-2 max-sm:*:h-auto max-sm:*:flex-wrap max-sm:*:gap-y-0.5 max-sm:*:text-center max-sm:*:whitespace-normal sm:mx-0 sm:flex sm:flex-wrap sm:gap-3 sm:px-0 sm:*:px-3"
    >
      {type && isRejected ? (
        <Button asChild className="min-h-touch">
          <Link href={ROUTES.correctClaim(type, uniqueName)} data-testid={TEST_IDS.claimCorrect}>
            {messages.claims.correct}
          </Link>
        </Button>
      ) : null}
      {type && !isRejected ? (
        <Button asChild variant="outline" className="min-h-touch">
          <Link href={ROUTES.copyClaim(type, uniqueName)} data-testid={TEST_IDS.claimCopy}>
            <Copy aria-hidden />
            {text.copy}
          </Link>
        </Button>
      ) : null}
      {isPending ? (
        <Button
          variant="outline"
          className="min-h-touch"
          data-testid={TEST_IDS.claimReminder}
          onClick={onCopyReminder}
        >
          <Bell aria-hidden />
          {text.reminder}
        </Button>
      ) : null}
      {isPending ? (
        <Button
          variant="outline"
          disabled
          title={messages.plannedPage.withdrawHint}
          data-testid={TEST_IDS.plannedWithdraw}
          className="min-h-touch disabled:opacity-100"
        >
          {messages.plannedPage.withdraw}
          <SoonBadge />
        </Button>
      ) : null}
      {back}
    </div>
  );
}
