"use client";

import { useEffect, useSyncExternalStore } from "react";

import { type ClaimType, OUTBOX_STATE, type OutboxState } from "@/constants/claims";
import { HTTP_STATUS } from "@/constants/http";
import { OFFLINE_DB } from "@/constants/storage-keys";
import { AppError } from "@/lib/api/errors";
import { idb } from "@/lib/storage/idb";
import { messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import { claimsApi } from "./api";
import type { ClaimForm } from "./create-schema";
import type { Workspace } from "./schema";

/** A photo of a waiting claim: already on the server (`uniqueName`) or still only here (`file`). */
export type OutboxReceipt = { name: string; uniqueName: string | null; file: Blob | null };

/** A claim saved on this device that the server does not have yet. */
export type OutboxClaim = Workspace &
  Pick<ClaimForm, "date" | "description" | "items"> & {
    id: string;
    /** The person who wrote it; nobody else on this device sees or sends it. */
    owner: string;
    type: ClaimType;
    paymentMode: { uniqueName: string; name: string };
    receipts: OutboxReceipt[];
    createdAt: number;
    state: OutboxState;
    /** Why the server refused it, when it did. */
    error: string;
  };

let claims: OutboxClaim[] = [];
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function publish(next: OutboxClaim[]) {
  claims = next;
  listeners.forEach((listener) => listener());
}

/** A claim found "sending" was cut off: with every photo up, the claim itself may have gone too. */
function recover(claim: OutboxClaim): OutboxClaim {
  if (claim.state !== OUTBOX_STATE.sending) return claim;
  const photosDone = claim.receipts.every((receipt) => receipt.uniqueName);
  return { ...claim, state: photosDone ? OUTBOX_STATE.unconfirmed : OUTBOX_STATE.waiting };
}

function load(): Promise<void> {
  loading ??= idb
    .all<OutboxClaim>(OFFLINE_DB.outbox)
    .then((stored) => publish(stored.map(recover).sort((a, b) => a.createdAt - b.createdAt)))
    .catch(() => undefined);
  return loading;
}

async function save(claim: OutboxClaim) {
  publish(
    claims.some((item) => item.id === claim.id)
      ? claims.map((item) => (item.id === claim.id ? claim : item))
      : [...claims, claim],
  );
  await idb.put(OFFLINE_DB.outbox, claim);
}

export const outbox = {
  load,
  list: () => claims,
  /** Keeps a claim on the device. Rejects when the device cannot store it. */
  add: (claim: Omit<OutboxClaim, "id" | "createdAt" | "state" | "error">) =>
    save({
      ...claim,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      state: OUTBOX_STATE.waiting,
      error: "",
    }),
  /** Puts a refused or unconfirmed claim back in line. */
  requeue: async (id: string) => {
    const claim = claims.find((item) => item.id === id);
    if (claim) await save({ ...claim, state: OUTBOX_STATE.waiting, error: "" });
  },
  remove: async (id: string) => {
    publish(claims.filter((item) => item.id !== id));
    await idb.delete(OFFLINE_DB.outbox, id).catch(() => undefined);
  },
  /** At log-out, or when someone else signs in on this device. */
  clear: async () => {
    publish([]);
    await idb.clear(OFFLINE_DB.outbox).catch(() => undefined);
  },
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const NONE: OutboxClaim[] = [];

/** Every waiting claim of this person, oldest first. */
export function useOutbox(owner: string | undefined): OutboxClaim[] {
  useEffect(() => void load(), []);
  const all = useSyncExternalStore(
    subscribe,
    () => claims,
    () => NONE,
  );
  return owner ? all.filter((claim) => claim.owner === owner) : NONE;
}

const isNetworkError = (error: unknown) =>
  error instanceof AppError && error.code === APP_ERROR_CODE.network;
/** Not about this claim: the session ended, or another company is selected now. */
const isNotNow = (error: unknown) =>
  error instanceof AppError &&
  (error.code === APP_ERROR_CODE.unauthorized || error.status === HTTP_STATUS.conflict);
const reason = (error: unknown) =>
  error instanceof Error ? error.message : messages.common.genericError;

/** Uploads the photos that are still only on the device, remembering each one that is done. */
async function uploadPhotos(claim: OutboxClaim): Promise<OutboxClaim> {
  let current = claim;
  for (const [index, receipt] of claim.receipts.entries()) {
    if (receipt.uniqueName || !receipt.file) continue;
    const file = new File([receipt.file], receipt.name, { type: receipt.file.type });
    const scope = { company: claim.company, branch: claim.branch };
    const { uniqueName } = await claimsApi.uploadReceipt(scope, file);
    const receipts = current.receipts.map((item, position) =>
      position === index ? { ...item, uniqueName, file: null } : item,
    );
    current = { ...current, receipts };
    await save(current);
  }
  return current;
}

/** Sends one claim. Returns true when the server has it, false when the line should stop. */
async function send(waiting: OutboxClaim): Promise<boolean> {
  let claim: OutboxClaim = { ...waiting, state: OUTBOX_STATE.sending, error: "" };
  await save(claim);
  try {
    claim = await uploadPhotos(claim);
  } catch (error) {
    // A photo is safe to send again, so a dropped connection just waits.
    const state = isNetworkError(error) || isNotNow(error) ? "waiting" : "failed";
    await save({
      ...claim,
      state: OUTBOX_STATE[state],
      error: state === "failed" ? reason(error) : "",
    });
    return state === "failed";
  }
  try {
    await claimsApi.create({
      company: claim.company,
      branch: claim.branch,
      type: claim.type,
      date: claim.date,
      description: claim.description,
      items: claim.items,
      paymentMode: claim.paymentMode,
      receipts: claim.receipts.flatMap((receipt) => receipt.uniqueName ?? []),
    });
  } catch (error) {
    if (isNotNow(error)) {
      await save({ ...claim, state: OUTBOX_STATE.waiting });
      return false;
    }
    if (isNetworkError(error)) {
      // Offline: it never left. Online: it may have arrived, and sending it
      // again by itself could make the claim twice, so the person decides.
      const state = navigator.onLine ? OUTBOX_STATE.unconfirmed : OUTBOX_STATE.waiting;
      await save({ ...claim, state });
      return false;
    }
    await save({ ...claim, state: OUTBOX_STATE.failed, error: reason(error) });
    return true;
  }
  await outbox.remove(claim.id);
  return true;
}

let running: Promise<number> | null = null;

/**
 * Sends this person's waiting claims for the selected company and branch, one
 * at a time, oldest first. Returns how many the server took. Claims of another
 * company wait until that company is selected, because the server only accepts
 * claims for the selected one.
 */
export function syncOutbox(owner: string, scope: Workspace): Promise<number> {
  running ??= (async () => {
    await load();
    let sent = 0;
    const mine = (claim: OutboxClaim) =>
      claim.owner === owner &&
      claim.company === scope.company &&
      claim.branch === scope.branch &&
      claim.state === OUTBOX_STATE.waiting;
    for (const claim of claims.filter(mine)) {
      if (!navigator.onLine) break;
      const before = claims.length;
      const goOn = await send(claim);
      if (claims.length < before) sent += 1;
      if (!goOn) break;
    }
    return sent;
  })().finally(() => {
    running = null;
  });
  return running;
}
