"use client";

import { useSyncExternalStore } from "react";
import type { ZodType } from "zod";

import { readStoredRaw, subscribeStored } from "./local-store";

/** One parsed value per key, replaced only when the stored text changes. */
const snapshots = new Map<string, { raw: string | null; value: unknown }>();

function snapshot<T>(key: string, schema: ZodType<T>): T | null {
  const raw = readStoredRaw(key);
  const known = snapshots.get(key);
  if (known && known.raw === raw) return known.value as T | null;
  let value: T | null = null;
  try {
    const parsed = raw === null ? null : schema.safeParse(JSON.parse(raw));
    value = parsed?.success ? parsed.data : null;
  } catch {
    value = null;
  }
  snapshots.set(key, { raw, value });
  return value;
}

/** A remembered value that follows changes. Null on the server and until one is stored. */
export function useStored<T>(key: string, schema: ZodType<T>): T | null {
  return useSyncExternalStore(
    subscribeStored,
    () => snapshot(key, schema),
    () => null,
  );
}
