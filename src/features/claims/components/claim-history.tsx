import { useId } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { CLAIM_STATUS } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { formatDisplayDate, fromApiDateTime } from "@/lib/formatters/date";
import { formatMessage, messages } from "@/messages";

import type { ClaimRecord } from "../record";
import type { Claim } from "../schema";

type ClaimHistoryProps = {
  claim: Claim;
  /** Undefined while it loads, null when Giddh does not give it. */
  record: ClaimRecord | null | undefined;
};

/** Who did what, and when. Giddh keeps only the last change, so nothing more is claimed. */
export function ClaimHistory({ claim, record }: ClaimHistoryProps) {
  const id = useId();
  const text = messages.history;
  const change = record?.lastChange;
  const at = change ? fromApiDateTime(change.at) : null;
  const when = at ? formatDisplayDate(at) : "";
  const decided = claim.status === CLAIM_STATUS.pending ? null : claim.status;
  // A list and a record read at different moments may disagree; then only the list is used.
  const fits = change?.status === claim.status;
  const events = [
    {
      key: "raised",
      what: claim.createdBy
        ? formatMessage(text.raisedBy, { name: claim.createdBy })
        : messages.claimDetails.stops.raised,
      when: fits && !decided ? when : "",
      note: claim.description,
    },
    ...(decided
      ? [
          {
            key: decided,
            what:
              fits && change?.by
                ? formatMessage(text.decidedBy[decided], { name: change.by })
                : messages.claims.progress[decided],
            when: fits ? when : "",
            note: claim.statusMessage,
          },
        ]
      : []),
  ];
  return (
    <section aria-labelledby={id} data-testid={TEST_IDS.claimHistory}>
      <h2 id={id} className="mb-2 text-base font-medium">
        {text.title}
      </h2>
      <div className="rounded-lg border bg-card px-5 py-4">
        {record === undefined ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <ol className="flex flex-col gap-4">
            {events.map((event) => (
              <li key={event.key} className="border-l-2 border-primary pl-4">
                <p className="font-medium break-words">{event.what}</p>
                {event.when ? <p className="text-sm text-muted-foreground">{event.when}</p> : null}
                {event.note ? <p className="mt-1 text-sm break-words">{event.note}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
