import { CLAIM_STATUS, type ClaimStatus } from "@/constants/claims";
import { TEST_IDS } from "@/constants/test-ids";
import { cn } from "@/lib/utils";
import { messages } from "@/messages";

/** Text colour of the state; the dots and lines take it with `current`. */
const TONE: Record<ClaimStatus, string> = {
  pending: "text-status-pending",
  approved: "text-status-approved",
  rejected: "text-status-rejected",
};

const DOT = "size-2.5 shrink-0 rounded-full";
const LINE = "h-0.5 flex-1";
const NOT_REACHED = "bg-border";

/**
 * Where a claim is: raised, with the approver, in the books. The line is only
 * a picture of the words under it, which say the same (WCAG 1.4.1).
 */
export function ClaimProgress({ status }: { status: ClaimStatus }) {
  const finished = status === CLAIM_STATUS.approved ? "bg-current" : NOT_REACHED;
  return (
    <div data-testid={TEST_IDS.claimProgress} data-state={status} className={TONE[status]}>
      <div aria-hidden className="hidden h-5 w-full max-w-36 items-center lg:flex">
        <span className={cn(DOT, "bg-current")} />
        <span className={cn(LINE, "bg-current")} />
        <span
          className={cn(
            DOT,
            status === CLAIM_STATUS.pending ? "border-2 border-current" : "bg-current",
          )}
        />
        <span className={cn(LINE, finished)} />
        <span className={cn(DOT, finished)} />
      </div>
      <p className="text-sm font-medium">{messages.claims.progress[status]}</p>
    </div>
  );
}

/** The same three stops, large and with a line of text each, for the details page. */
export function ClaimStops({ status, raisedBy }: { status: ClaimStatus; raisedBy: string }) {
  const text = messages.claimDetails.stops;
  const approved = status === CLAIM_STATUS.approved;
  const stops = [
    {
      name: raisedBy || messages.claims.columns.raisedBy,
      text: text.raised,
      tone: approved ? TONE.approved : "text-primary",
      reached: true,
    },
    {
      name: text.approver,
      text: text.approverText[status],
      tone: TONE[status],
      reached: status !== CLAIM_STATUS.pending,
    },
    {
      name: text.books,
      text: text.booksText[status],
      tone: approved ? TONE.approved : "text-muted-foreground",
      reached: approved,
    },
  ];
  return (
    <ol data-testid={TEST_IDS.claimProgress} data-state={status} className="grid grid-cols-3">
      {stops.map((stop, index) => (
        <li key={stop.name} className="min-w-0">
          <span aria-hidden className={cn("flex items-center", stop.tone)}>
            <span
              className={cn(
                "size-4 shrink-0 rounded-full border-2 border-current",
                stop.reached && "bg-current",
              )}
            />
            {index < stops.length - 1 ? (
              <span className={cn(LINE, index === 0 || approved ? "bg-current" : NOT_REACHED)} />
            ) : null}
          </span>
          <span className="mt-2 block pr-2 text-sm font-medium break-words">{stop.name}</span>
          <span className="block pr-2 text-sm text-muted-foreground">{stop.text}</span>
        </li>
      ))}
    </ol>
  );
}
