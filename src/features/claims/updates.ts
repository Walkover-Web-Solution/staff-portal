"use client";

import { useEffect } from "react";
import { z } from "zod";

import { CLAIM_STATUS } from "@/constants/claims";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { readStored, writeStored } from "@/lib/storage/local-store";
import { useStored } from "@/lib/storage/use-stored";

import type { Claim, Workspace } from "./schema";

/** The status each claim had when it was last seen on this device. */
const seenSchema = z.record(z.string(), z.enum(CLAIM_STATUS));
type Seen = z.infer<typeof seenSchema>;

const statusesOf = (claims: Claim[]): Seen =>
  Object.fromEntries(
    claims.flatMap(({ uniqueName, status }) => (status ? [[uniqueName, status]] : [])),
  );

/** Claims seen before with another status: approved, rejected or opened again since. */
export function changedSince(seen: Seen | null, claims: Claim[]): Claim[] {
  return claims.filter(({ uniqueName, status }) => {
    const before = seen?.[uniqueName];
    return before !== undefined && status !== null && before !== status;
  });
}

/**
 * What the approver did since this person last looked. Giddh sends no
 * notifications for claims, so the app compares with what it showed before.
 * A claim seen for the first time is only noted.
 */
export function useUpdates(scope: Workspace, claims: Claim[] | undefined) {
  const key = STORAGE_KEYS.seenStatuses(scope);
  const seen = useStored(key, seenSchema);
  useEffect(() => {
    if (!claims) return;
    const known = readStored(key, seenSchema) ?? {};
    const all = statusesOf(claims);
    if (Object.keys(all).some((name) => !(name in known))) writeStored(key, { ...all, ...known });
  }, [key, claims]);
  return {
    updates: changedSince(seen, claims ?? []),
    markSeen: () =>
      writeStored(key, { ...readStored(key, seenSchema), ...statusesOf(claims ?? []) }),
  };
}
