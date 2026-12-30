import { CLAIM_SORT, type ClaimSort, SORT_DIRECTION, type SortColumn } from "@/constants/claims";
import { formatDisplayDate, fromApiDate } from "@/lib/formatters/date";
import { messages } from "@/messages";

import type { Claim } from "./schema";

/** Everything a row shows, as one lower-case text to look in. */
function searchText(claim: Claim): string {
  const date = fromApiDate(claim.date);
  return [
    claim.accountName,
    claim.type && messages.claims.types[claim.type],
    claim.description,
    claim.createdBy,
    claim.date,
    date && formatDisplayDate(date),
    String(claim.amount),
    claim.amount.toFixed(2),
    claim.status && messages.claims.progress[claim.status],
    claim.statusMessage,
  ]
    .filter(Boolean)
    .join("\n")
    .toLocaleLowerCase();
}

/** Claims that hold every word typed, in any column. "1,250" finds 1250. */
export function searchClaims(claims: Claim[], search: string): Claim[] {
  const words = search.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return claims;
  return claims.filter((claim) => {
    const text = searchText(claim);
    return words.every(
      (word) =>
        text.includes(word) || (/^[\d,.]+$/.test(word) && text.includes(word.replaceAll(",", ""))),
    );
  });
}

const VALUE: Record<SortColumn, (claim: Claim) => string | number> = {
  request: (claim) => claim.accountName,
  type: (claim) => (claim.type ? messages.claims.types[claim.type] : ""),
  raisedBy: (claim) => claim.createdBy,
  date: (claim) => fromApiDate(claim.date)?.getTime() ?? 0,
  amount: (claim) => claim.amount,
  status: (claim) => (claim.status ? messages.claims.progress[claim.status] : ""),
};

/** The same claims in the chosen order. Equal ones stay in the order Giddh sent them. */
export function sortClaims(claims: Claim[], sort: ClaimSort | null): Claim[] {
  if (!sort) return claims;
  const { column, direction } = CLAIM_SORT[sort];
  const value = VALUE[column];
  const sign = direction === SORT_DIRECTION.ascending ? 1 : -1;
  return [...claims].sort((a, b) => {
    const [left, right] = [value(a), value(b)];
    const order =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), undefined, {
            sensitivity: "base",
            numeric: true,
          });
    return sign * order;
  });
}
