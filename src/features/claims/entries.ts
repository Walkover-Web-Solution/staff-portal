import { CLAIM_TYPE, type ClaimType } from "@/constants/claims";
import { registerEntry } from "@/entries/registry";
import type { EntryDefinition, EntryField } from "@/entries/types";

import {
  type CreateClaimInput,
  createClaimSchema,
  type GiddhClaimBody,
  toGiddhClaimBody,
} from "./create-schema";

const FIELDS: readonly EntryField[] = [
  { name: "date", kind: "date", labelKey: "newClaim.date", required: true },
  { name: "receipts", kind: "receipts", labelKey: "newClaim.receipts", required: false },
  { name: "paymentMode", kind: "paymentMode", labelKey: "newClaim.paymentMode", required: true },
  { name: "description", kind: "text", labelKey: "newClaim.description", required: false },
  { name: "items", kind: "lineItems", labelKey: "newClaim.items", required: true },
];

type ClaimEntry = EntryDefinition<CreateClaimInput, GiddhClaimBody>;

const definitions = Object.fromEntries(
  Object.values(CLAIM_TYPE).map((type) => {
    const definition: ClaimEntry = {
      type,
      titleKey: `newClaim.titles.${type}`,
      schema: createClaimSchema,
      fields: FIELDS,
      toApiBody: toGiddhClaimBody,
    };
    registerEntry(definition);
    return [type, definition];
  }),
) as Record<ClaimType, ClaimEntry>;

/** V1's two entry types. V2 adds voucher types to the same registry (src/entries). */
export const claimEntry = (type: ClaimType): ClaimEntry => definitions[type];
