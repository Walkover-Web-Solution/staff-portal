"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { authApi } from "../api";

export function LogoutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  const logout = () =>
    startTransition(async () => {
      // The BFF clears cookies even if Giddh fails, so we always leave.
      await authApi.logout().catch(() => undefined);
      // The next person on this device must not see these claims.
      queryClient.clear();
      router.replace(ROUTES.login);
      router.refresh();
    });

  return (
    <ConfirmDialog
      title={messages.auth.logoutConfirmTitle}
      description={messages.auth.logoutConfirmBody}
      confirmLabel={messages.auth.logout}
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
