import "server-only";

import { APP_CONFIG } from "@/config/app";
import {
  CLAIM_TYPE_API,
  type ClaimType,
  LINE_ITEM_ACCOUNT_GROUPS,
  PAYMENT_MODE_GROUPS,
  RECEIPT_UPLOAD_FIELD,
} from "@/constants/claims";
import { GIDDH_API } from "@/constants/giddh-api";
import { HTTP_STATUS } from "@/constants/http";
import { assertWorkspace } from "@/features/companies/server";
import { appError } from "@/lib/api/errors";
import { giddhRequest } from "@/lib/api/giddh-client";
import type { HandlerContext } from "@/lib/api/route-handler";
import { IMAGE_SIGNATURE_BYTES, sniffImageType } from "@/lib/files/image-type";
import { formatMessage, messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import {
  type Account,
  type CreateClaimInput,
  parseLineItemAccounts,
  parsePaymentModes,
  parseUploadedReceipt,
} from "./create-schema";
import { claimEntry } from "./entries";
import { type Workspace, workspaceSchema } from "./schema";

type Context = Pick<HandlerContext<unknown>, "request" | "session" | "timezoneOffset">;

/** Reads `company` and `branch` from the query and checks them against the session. */
export function workspaceFromQuery({ request, session }: Context): Workspace {
  const shown = workspaceSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!shown.success) throw appError(APP_ERROR_CODE.validation, undefined, HTTP_STATUS.badRequest);
  assertWorkspace(session, shown.data);
  return shown.data;
}

/** Cash, bank and loan accounts a claim can be paid from (API guide #14). */
export async function fetchPaymentModes(context: Context): Promise<Account[]> {
  const { company } = workspaceFromQuery(context);
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.paymentModes(company),
    // count=0 asks for every account, as the mobile app does.
    query: { count: 0, group: PAYMENT_MODE_GROUPS.join(",") },
    session: context.session,
    timezoneOffset: context.timezoneOffset,
  });
  return parsePaymentModes(body);
}

/**
 * Accounts a line item can use (API guide #12). Giddh answers one page at a
 * time and gives no page total, so read until a page comes back short.
 */
export async function fetchLineItemAccounts(context: Context, type: ClaimType): Promise<Account[]> {
  const { company } = workspaceFromQuery(context);
  const { accountsPageSize: count, accountsMaxPages } = APP_CONFIG;
  const accounts = new Map<string, Account>();
  for (let page = 1; page <= accountsMaxPages; page += 1) {
    const body = await giddhRequest<{ results?: unknown[] | null }>({
      path: GIDDH_API.accountSearch(company),
      query: { group: LINE_ITEM_ACCOUNT_GROUPS[type].join(", "), page, count },
      session: context.session,
      timezoneOffset: context.timezoneOffset,
    });
    const before = accounts.size;
    for (const account of parseLineItemAccounts(body)) accounts.set(account.uniqueName, account);
    const rows = body?.results?.length ?? 0;
    // A short page is the last one. No new account means the API ignored `page`.
    if (rows < count || accounts.size === before) break;
  }
  return [...accounts.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Checks a receipt is a photo we accept and within the size limit, then stores it in Giddh. */
export async function uploadReceipt(context: Context): Promise<{ uniqueName: string }> {
  const { company } = workspaceFromQuery(context);
  const form = await context.request.formData().catch(() => null);
  const file = form?.get(RECEIPT_UPLOAD_FIELD);
  if (!(file instanceof File) || file.size === 0) {
    throw appError(
      APP_ERROR_CODE.validation,
      messages.errors.receiptMissing,
      HTTP_STATUS.badRequest,
    );
  }
  const { maxBytes, acceptedMimeTypes } = APP_CONFIG.receipts;
  const names = { name: file.name, maxSize: maxBytes / (1024 * 1024) };
  if (file.size > maxBytes) {
    throw appError(
      APP_ERROR_CODE.validation,
      formatMessage(messages.newClaim.receiptTooLarge, names),
      HTTP_STATUS.payloadTooLarge,
    );
  }
  const head = new Uint8Array(await file.slice(0, IMAGE_SIGNATURE_BYTES).arrayBuffer());
  const type = sniffImageType(head);
  if (!type || !(acceptedMimeTypes as readonly string[]).includes(type)) {
    throw appError(
      APP_ERROR_CODE.validation,
      formatMessage(messages.newClaim.receiptWrongType, names),
      HTTP_STATUS.unsupportedMediaType,
    );
  }
  const upload = new FormData();
  upload.append(RECEIPT_UPLOAD_FIELD, file, file.name);
  const body = await giddhRequest<unknown>({
    path: GIDDH_API.uploadReceipt(company),
    method: "POST",
    body: upload,
    session: context.session,
    timezoneOffset: context.timezoneOffset,
  });
  return parseUploadedReceipt(body);
}

/** Sends the claim for approval (API guide #11). Never retried: a retry could create it twice. */
export async function createClaim(context: Context, input: CreateClaimInput): Promise<void> {
  const company = assertWorkspace(context.session, input);
  await giddhRequest<unknown>({
    path: GIDDH_API.createClaim(company.uniqueName),
    method: "POST",
    query: { entryType: CLAIM_TYPE_API[input.type].query },
    body: claimEntry(input.type).toApiBody(input),
    session: context.session,
    timezoneOffset: context.timezoneOffset,
  });
}
