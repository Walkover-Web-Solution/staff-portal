"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";

import { QUERY_KEYS } from "@/constants/query-keys";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { forgetUser } from "@/features/auth/forget-user";
import { OutboxAutoSync } from "@/features/claims/use-outbox-sync";
import { useSession } from "@/features/companies/hooks";
import { persistQueries } from "@/lib/api/persist-queries";
import { showFlash } from "@/lib/flash";
import { savePagesForOffline } from "@/lib/pwa/save-pages";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { readStored, writeStored } from "@/lib/storage/local-store";

const isSessionKey = (key: readonly unknown[]) => key[0] === QUERY_KEYS.session[0];

/**
 * Everything that makes the app usable without a connection (D15): lists are
 * saved on the device and read back, page shells are kept by the service
 * worker, and claims written offline are sent when the connection returns.
 */
export function OfflineProvider() {
  const queryClient = useQueryClient();
  const online = useOnlineStatus();
  const { data: session } = useSession({ enabled: false });
  const user = session?.user.uniqueName;

  useEffect(() => persistQueries(queryClient), [queryClient]);
  useEffect(showFlash, []);

  // What is saved belongs to one person. If someone else signs in, it goes first.
  useEffect(() => {
    if (!user) return;
    const owner = readStored(STORAGE_KEYS.owner, z.string());
    if (owner === user) return;
    const claim = () => writeStored(STORAGE_KEYS.owner, user);
    if (owner === null) claim();
    else void forgetUser(queryClient, isSessionKey).then(claim);
  }, [user, queryClient]);

  useEffect(() => {
    if (user && online) void savePagesForOffline();
  }, [user, online]);

  return <OutboxAutoSync />;
}
