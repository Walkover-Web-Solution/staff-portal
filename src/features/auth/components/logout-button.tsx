"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { formatMessage, messages } from "@/messages";

import { authApi } from "../api";
import { forgetUser } from "../forget-user";

/** `unsent` is how many claims on this device were never uploaded; logging out deletes them. */
export function LogoutButton({ unsent = 0 }: { unsent?: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  const logout = () =>
    startTransition(async () => {
      // The BFF clears cookies even if Giddh fails, so we always leave.
      await authApi.logout().catch(() => undefined);
      // The next person on this device must not see these claims.
      await forgetUser(queryClient);
      router.replace(ROUTES.login);
      router.refresh();
    });

  const warning =
    unsent > 0 ? `${formatMessage(messages.outbox.logoutWarning, { count: unsent })} ` : "";
  return (
    <ConfirmDialog
      title={messages.auth.logoutConfirmTitle}
      description={warning + messages.auth.logoutConfirmBody}
      confirmLabel={messages.auth.logout}
      destructive={unsent > 0}
      onConfirm={logout}
      trigger={
        <Button
          data-testid={TEST_IDS.logoutButton}
          variant="ghost"
          className="min-h-touch"
          disabled={pending}
        >
          {messages.auth.logout}
        </Button>
      }
    />
  );
}
