"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { toast } from "sonner";

import { QUERY_KEYS } from "@/constants/query-keys";
import { useSession } from "@/features/companies/hooks";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { formatMessage, messages } from "@/messages";

import { syncOutbox } from "./outbox";

/** Sends the claims waiting on this device for the selected company. Safe to call at any time. */
export function useOutboxSync() {
  const queryClient = useQueryClient();
  // Reads what is known without asking: the screens load the session themselves.
  const { data: session } = useSession({ enabled: false });
  const owner = session?.user.uniqueName;
  const company = session?.company?.uniqueName;
  const branch = session?.branch?.uniqueName ?? "";

  return useCallback(async () => {
    if (!owner || !company || !navigator.onLine) return;
    const sent = await syncOutbox(owner, { company, branch });
    if (sent === 0) return;
    const text = messages.outbox;
    toast.success(sent === 1 ? text.uploadedOne : formatMessage(text.uploaded, { count: sent }));
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.claimsAll });
  }, [owner, company, branch, queryClient]);
}

/** Sends waiting claims when the app opens, when the connection returns and when the company changes. */
export function OutboxAutoSync() {
  const sync = useOutboxSync();
  const online = useOnlineStatus();
  useEffect(() => {
    if (online) void sync();
  }, [online, sync]);
  return null;
}
