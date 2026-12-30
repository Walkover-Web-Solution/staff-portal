"use client";

import { type InfiniteData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";

import { APP_CONFIG } from "@/config/app";
import type { ClaimType } from "@/constants/claims";
import { QUERY_KEYS } from "@/constants/query-keys";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { AppError } from "@/lib/api/errors";
import { shrinkImage } from "@/lib/files/shrink-image";
import { formatMessage, messages } from "@/messages";
import { APP_ERROR_CODE } from "@/types/api";

import { claimsApi } from "./api";
import type { DraftReceipt } from "./draft";
import type { Claim, ClaimsPage, Workspace } from "./schema";
import { similarRange } from "./similar";

const BYTES_PER_MB = 1024 * 1024;

export function usePaymentModes(scope: Workspace) {
  return useQuery({
    queryKey: QUERY_KEYS.paymentModes(scope),
    queryFn: ({ signal }) => claimsApi.paymentModes(scope, signal),
  });
}

export function useLineItemAccounts(scope: Workspace, type: ClaimType) {
  return useQuery({
    queryKey: QUERY_KEYS.accounts(scope, type),
    queryFn: ({ signal }) => claimsApi.accounts(scope, type, signal),
  });
}

/**
 * Saves the claim, then shows the list again with the new claim in it. The
 * form decides what a failure means (it may keep the claim on the device).
 */
export function useCreateClaim(onSaved: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    // A claim written offline is kept on the device instead; never held back here.
    networkMode: "always",
    mutationFn: claimsApi.create,
    onSuccess: () => {
      onSaved();
      toast.success(messages.newClaim.saved);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.claimsAll });
      router.push(ROUTES.pettyCash);
    },
  });
}

export const RECEIPT_STATE = {
  uploading: "uploading",
  uploaded: "uploaded",
  waiting: "waiting",
} as const;
export type ReceiptState = (typeof RECEIPT_STATE)[keyof typeof RECEIPT_STATE];

export type ReceiptItem = {
  id: number;
  name: string;
  /** Local preview of the picked photo, or our own image route for one uploaded earlier. */
  previewUrl: string;
  /** Giddh's file id, once the photo is on the server. */
  uniqueName: string | null;
  /** The photo itself, kept until it is on the server. */
  file: File | null;
  state: ReceiptState;
};

const isOffline = (error: unknown) =>
  error instanceof AppError && error.code === APP_ERROR_CODE.network;

/**
 * Receipt photos of the claim being written. Each uploads as soon as it is
 * picked. Without a connection it waits on the device and uploads when the
 * connection returns, or goes with the claim into the waiting list.
 * `restored` are photos of a draft that were uploaded before.
 */
export function useReceipts(scope: Workspace, restored: DraftReceipt[] = []) {
  const nextId = useRef(restored.length);
  const [items, setItems] = useState<ReceiptItem[]>(() =>
    restored.map(({ name, uniqueName }, index) => ({
      id: index + 1,
      name,
      uniqueName,
      previewUrl: API_ROUTES.receiptImage(scope.company, uniqueName),
      file: null,
      state: RECEIPT_STATE.uploaded,
    })),
  );
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const patch = (id: number, changes: Partial<ReceiptItem>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  const upload = async (id: number, file: File) => {
    if (!navigator.onLine) {
      patch(id, { state: RECEIPT_STATE.waiting });
      return;
    }
    patch(id, { state: RECEIPT_STATE.uploading });
    try {
      const { uniqueName } = await claimsApi.uploadReceipt(scope, file);
      patch(id, { uniqueName, file: null, state: RECEIPT_STATE.uploaded });
    } catch (error) {
      if (isOffline(error)) {
        patch(id, { state: RECEIPT_STATE.waiting });
        return;
      }
      setItems((current) => current.filter((item) => item.id !== id));
      toast.error(error instanceof Error ? error.message : messages.common.genericError);
    }
  };

  const add = async (original: File) => {
    const { maxBytes, acceptedMimeTypes } = APP_CONFIG.receipts;
    const names = { name: original.name, maxSize: maxBytes / BYTES_PER_MB };
    if (!(acceptedMimeTypes as readonly string[]).includes(original.type)) {
      toast.error(formatMessage(messages.newClaim.receiptWrongType, names));
      return;
    }
    const file = await shrinkImage(original);
    if (file.size > maxBytes) {
      toast.error(formatMessage(messages.newClaim.receiptTooLarge, names));
      return;
    }
    const id = (nextId.current += 1);
    const previewUrl = URL.createObjectURL(file);
    previews.current.add(previewUrl);
    const item = { id, name: original.name, previewUrl, uniqueName: null, file };
    setItems((current) => [...current, { ...item, state: RECEIPT_STATE.uploading }]);
    await upload(id, file);
  };

  // Photos picked while offline go up as soon as the connection is back.
  const waiting = items.filter((item) => item.state === RECEIPT_STATE.waiting && item.file);
  const retry = useEffectEvent(() => {
    for (const item of waiting) if (item.file) void upload(item.id, item.file);
  });
  useEffect(() => {
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  return {
    items,
    isUploading: items.some((item) => item.state === RECEIPT_STATE.uploading),
    hasWaiting: waiting.length > 0,
    uploaded: items.flatMap((item) => (item.uniqueName ? [item.uniqueName] : [])),
    isFull: items.length >= APP_CONFIG.receipts.maxFiles,
    add: (files: File[]) => {
      const { maxFiles } = APP_CONFIG.receipts;
      const room = Math.max(maxFiles - items.length, 0);
      if (files.length > room) {
        toast.error(formatMessage(messages.newClaim.receiptTooMany, { maxFiles }));
      }
      return Promise.all(files.slice(0, room).map(add));
    },
    remove: (id: number) => setItems((current) => current.filter((item) => item.id !== id)),
  };
}

/** Claims dated around a day (DD-MM-YYYY), to spot one that was already sent. */
export function useClaimsNear(scope: Workspace, date: string) {
  const range = similarRange(date);
  return useQuery({
    queryKey: QUERY_KEYS.claimsNear(scope, date),
    queryFn: async ({ signal }) => {
      const claims: Claim[] = [];
      for (let page = 1; range && page <= APP_CONFIG.similarClaimMaxPages; page += 1) {
        const answer = await claimsApi.list({ ...scope, ...range, page }, signal);
        claims.push(...answer.claims);
        if (page >= answer.totalPages) break;
      }
      return claims;
    },
    enabled: range !== null,
  });
}

/** One claim in full. Null when Giddh does not give it; screens then use what the list says. */
export function useClaimRecord(scope: Workspace, claimId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.claimRecord(scope, claimId),
    queryFn: ({ signal }) => claimsApi.record(scope, claimId, signal),
    enabled: claimId !== "",
    // An approver may have acted since, so the names and dates are asked for again.
    staleTime: APP_CONFIG.claimsStaleMs,
  });
}

/**
 * A claim from the lists already loaded for this company and branch. The mobile
 * app also shows details from list data; there is no verified call for one
 * claim that a claim submitter may use (Q8), so null means "open it from the list".
 */
export function useCachedClaim(scope: Workspace, claimId: string): Claim | null {
  const queryClient = useQueryClient();
  const cache = queryClient.getQueryCache();
  const find = () => {
    const lists = queryClient.getQueriesData<InfiniteData<ClaimsPage>>({
      queryKey: QUERY_KEYS.claimsAll,
    });
    for (const [key, data] of lists) {
      const shown = key[1] as Partial<Workspace> | undefined;
      if (shown?.company !== scope.company || shown?.branch !== scope.branch) continue;
      const claim = data?.pages
        .flatMap((page) => page.claims)
        .find((item) => item.uniqueName === claimId);
      if (claim) return claim;
    }
    return null;
  };
  // Follows the lists, so a claim that was refreshed there is never shown stale here.
  return useSyncExternalStore(
    useCallback((notify: () => void) => cache.subscribe(notify), [cache]),
    find,
    () => null,
  );
}
