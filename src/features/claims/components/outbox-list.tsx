"use client";

import { CloudOff, Trash2, Upload } from "lucide-react";
import { useId } from "react";

import { AmountText } from "@/components/shared/amount-text";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { OUTBOX_STATE } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { useSession } from "@/features/companies/hooks";
import { formatDisplayDate, fromApiDate, fromInputDate } from "@/lib/formatters/date";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { formatMessage, messages } from "@/messages";

import { outbox, type OutboxClaim, useOutbox } from "../outbox";
import type { Workspace } from "../schema";
import { useOutboxSync } from "../use-outbox-sync";

/**
 * Claims written on this device that the server does not have yet. They are
 * shown apart from the real list, so nobody takes one for a submitted claim.
 */
export function OutboxList({ scope }: { scope: Workspace }) {
  const titleId = useId();
  const text = messages.outbox;
  const { data: session } = useSession();
  const online = useOnlineStatus();
  const sync = useOutboxSync();
  const claims = useOutbox(session?.user.uniqueName).filter(
    (claim) => claim.company === scope.company && claim.branch === scope.branch,
  );
  if (claims.length === 0) return null;

  const busy = claims.some((claim) => claim.state === OUTBOX_STATE.sending);
  const canUpload = claims.some((claim) => claim.state === OUTBOX_STATE.waiting);
  return (
    <section
      aria-labelledby={titleId}
      data-testid={TEST_IDS.outbox}
      className="rounded-lg border border-status-pending/40 bg-status-pending-bg/40"
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-3">
        <div className="min-w-0">
          <h2 id={titleId} className="flex items-center gap-2 font-medium">
            <CloudOff aria-hidden className="size-4 shrink-0" />
            {text.title} ({claims.length})
          </h2>
          <p className="mt-1 text-sm text-foreground/70">{text.hint}</p>
        </div>
        {canUpload ? (
          <Button
            variant="outline"
            data-testid={TEST_IDS.outboxUpload}
            className="min-h-touch shrink-0 bg-background"
            disabled={!online || busy}
            onClick={() => void sync()}
          >
            <Upload aria-hidden />
            {text.uploadNow}
          </Button>
        ) : null}
      </div>
      <ul className="mt-2 divide-y border-t">
        {claims.map((claim) => (
          <OutboxRow key={claim.id} claim={claim} onResend={sync} canSend={online && !busy} />
        ))}
      </ul>
    </section>
  );
}

type OutboxRowProps = { claim: OutboxClaim; canSend: boolean; onResend: () => Promise<void> };

function OutboxRow({ claim, canSend, onResend }: OutboxRowProps) {
  const text = messages.outbox;
  const date = fromApiDate(fromInputDate(claim.date));
  const total = claim.items.reduce((sum, item) => sum + item.amount, 0);
  const photos = claim.receipts.length;
  const details = [
    date ? formatDisplayDate(date) : claim.date,
    messages.claims.types[claim.type],
    photos === 1 ? text.onePhoto : photos > 1 ? formatMessage(text.photos, { count: photos }) : "",
  ].filter(Boolean);
  const stuck = claim.state === OUTBOX_STATE.failed || claim.state === OUTBOX_STATE.unconfirmed;

  return (
    <li data-testid={TEST_IDS.outboxItem} className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium break-words">
            {claim.items.map((item) => item.name).join(", ")}
          </p>
          <p className="text-sm text-foreground/70">{details.join(" · ")}</p>
          {claim.description ? (
            <p className="mt-1 text-sm break-words">{claim.description}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <AmountText amount={total} className="font-medium" />
          <span
            data-testid={TEST_IDS.outboxState}
            data-state={claim.state}
            className="rounded-full bg-status-pending-bg px-2 py-0.5 text-xs font-medium text-status-pending"
          >
            {text.states[claim.state]}
          </span>
        </div>
      </div>
      {stuck ? (
        <p role="alert" className="text-sm text-status-rejected">
          {claim.state === OUTBOX_STATE.unconfirmed ? text.unconfirmedHint : claim.error}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        {stuck ? (
          <Button
            variant="outline"
            className="min-h-touch bg-background"
            disabled={!canSend}
            onClick={() => void outbox.requeue(claim.id).then(onResend)}
          >
            <Upload aria-hidden />
            {text.sendAgain}
          </Button>
        ) : null}
        <ConfirmDialog
          title={text.removeTitle}
          description={text.removeBody}
          confirmLabel={text.remove}
          destructive
          onConfirm={() => void outbox.remove(claim.id)}
          trigger={
            <Button
              variant="ghost"
              data-testid={TEST_IDS.outboxRemove}
              className="min-h-touch"
              disabled={claim.state === OUTBOX_STATE.sending}
            >
              <Trash2 aria-hidden />
              {text.remove}
            </Button>
          }
        />
      </div>
    </li>
  );
}
