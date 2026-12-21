"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { AppError } from "@/lib/api";
import { messages } from "@/messages";

import { useAuthApi } from "../api";
import { loadMsg91Widget, openMsg91Widget } from "../lib/msg91-widget";

type OtpLoginButtonProps = { widgetId: string; tokenAuth: string };

type WidgetState = "loading" | "ready" | "failed";

/** Email or mobile OTP sign-in through the MSG91 widget (feature A2, decision D2). */
export function OtpLoginButton({ widgetId, tokenAuth }: OtpLoginButtonProps) {
  const router = useRouter();
  const authApi = useAuthApi();
  const [widget, setWidget] = useState<WidgetState>("loading");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    loadMsg91Widget().then(
      () => active && setWidget("ready"),
      () => active && setWidget("failed"),
    );
    return () => {
      active = false;
    };
  }, []);

  const signIn = () =>
    startTransition(async () => {
      let accessToken: string;
      try {
        accessToken = await openMsg91Widget(widgetId, tokenAuth);
      } catch {
        // The person closed the widget or MSG91 refused; the widget shows its own reason.
        return;
      }
      try {
        const result = await authApi.otpLogin(accessToken);
        router.replace(result.next === "verify" ? ROUTES.verifyOtp : ROUTES.pettyCash);
      } catch (error) {
        toast.error(error instanceof AppError ? error.message : messages.auth.loginFailed);
      }
    });

  if (widget === "failed") {
    return (
      <p role="alert" className="text-sm text-destructive">
        {messages.auth.loginWidgetFailed}
      </p>
    );
  }

  return (
    <Button
      data-testid={TEST_IDS.otpLoginButton}
      className="min-h-touch w-full"
      disabled={widget !== "ready" || pending}
      onClick={signIn}
    >
      {widget === "loading" ? messages.auth.loginWidgetLoading : messages.auth.loginWithOtp}
    </Button>
  );
}
