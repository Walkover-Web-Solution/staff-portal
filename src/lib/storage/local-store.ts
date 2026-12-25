import type { ZodType } from "zod";

import { STORAGE_PREFIX, USER_KEY_PREFIX } from "@/constants/storage-keys";

/**
 * The only code that touches localStorage. Everything read is checked against a
 * schema, so a value left by an older version can never break a screen. Storage
 * may be missing or full (private windows); then nothing is remembered.
 */
const CHANGE_EVENT = "sp:storage";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** The stored text as it is, for change detection. */
export function readStoredRaw(key: string): string | null {
  try {
    return storage()?.getItem(STORAGE_PREFIX + key) ?? null;
  } catch {
    return null;
  }
}

export function readStored<T>(key: string, schema: ZodType<T>): T | null {
  const raw = storage()?.getItem(STORAGE_PREFIX + key);
  if (raw == null) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Returns false when the value could not be kept (storage full or blocked). */
export function writeStored(key: string, value: unknown): boolean {
  try {
    storage()?.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
    return true;
  } catch {
    return false;
  }
}

export function removeStored(key: string): void {
  try {
    storage()?.removeItem(STORAGE_PREFIX + key);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
  } catch {
    // Nothing to remove.
  }
}

/** Removes everything that belongs to a person, keeping device settings such as the theme. */
export function clearUserStorage(): void {
  const store = storage();
  if (!store) return;
  const prefix = STORAGE_PREFIX + USER_KEY_PREFIX;
  const keys = Array.from({ length: store.length }, (_, index) => store.key(index));
  for (const key of keys) if (key?.startsWith(prefix)) store.removeItem(key);
}

/** Calls back when a stored value changes, in this tab or another one. */
export function subscribeStored(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
