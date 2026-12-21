"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { messages } from "@/messages";

import { useAuthApi } from "../api";

export function LogoutButton() {
  const router = useRouter();
  const authApi = useAuthApi();
  const [pending, startTransition] = useTransition();

  const logout = () =>
    startTransition(async () => {
      // logout() signs out on this device even if Giddh fails, so we always leave.
      await authApi.logout();
      router.replace(ROUTES.login);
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
