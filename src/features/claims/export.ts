import { messages } from "@/messages";

import type { Claim } from "./schema";

/** A cell starting with one of these is run as a formula by spreadsheet apps. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string | number): string {
  if (typeof value === "number") return String(value);
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** The claims as a CSV file, in the order shown. Excel and Google Sheets open it. */
export function claimsToCsv(claims: Claim[]): string {
  const { columns, exportColumns: extra, types, progress } = messages.claims;
  const rows = [
    [
      columns.request,
      columns.type,
      extra.note,
      columns.raisedBy,
      columns.date,
      columns.amount,
      extra.currency,
      columns.status,
      extra.reason,
      extra.receipts,
      extra.id,
    ],
    ...claims.map((claim) => [
      claim.accountName,
      claim.type ? types[claim.type] : "",
      claim.description,
      claim.createdBy,
      claim.date,
      claim.amount,
      claim.currencySymbol,
      claim.status ? progress[claim.status] : "",
      claim.statusMessage,
      claim.receipts.length,
      claim.uniqueName,
    ]),
  ];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
