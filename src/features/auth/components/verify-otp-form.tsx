"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { APP_CONFIG } from "@/config/app";
import { ROUTES } from "@/constants/routes";
import { TEST_IDS } from "@/constants/test-ids";
import { AppError } from "@/lib/api";
import { formatMessage, messages } from "@/messages";

import { authApi } from "../api";

const { minLength, maxLength } = APP_CONFIG.otp;
const OTP_PATTERN = new RegExp(`^\\d{${minLength},${maxLength}}$`);

/** Two-factor code entry with resend (features A4 and A5). */
export function VerifyOtpForm() {
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, startVerify] = useTransition();
  const [resending, startResend] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!OTP_PATTERN.test(otp)) {
      setError(formatMessage(messages.auth.otpInvalid, { min: minLength, max: maxLength }));
      return;
    }
    setError(null);
    startVerify(async () => {
      try {
        await authApi.verifyOtp(otp);
        router.replace(ROUTES.pettyCash);
        router.refresh();
      } catch (err) {
        setError(err instanceof AppError ? err.message : messages.auth.loginFailed);
      }
    });
  };

  const resend = () =>
    startResend(async () => {
      try {
        await authApi.resendOtp();
        toast.success(messages.auth.resent);
      } catch (err) {
        toast.error(err instanceof AppError ? err.message : messages.common.genericError);
      }
    });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="otp">{messages.auth.otpLabel}</Label>
        <Input
          id="otp"
          data-testid={TEST_IDS.otpInput}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder={messages.auth.otpPlaceholder}
          maxLength={maxLength}
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "otp-error" : undefined}
          className="min-h-touch text-lg tracking-widest placeholder:text-base placeholder:tracking-normal"
          autoFocus
        />
        {error ? (
          <p id="otp-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        data-testid={TEST_IDS.otpSubmit}
        className="min-h-touch"
        disabled={verifying}
      >
        {messages.auth.verifySubmit}
      </Button>
      <Button
        type="button"
        variant="ghost"
        data-testid={TEST_IDS.otpResend}
        className="min-h-touch"
        disabled={resending}
        onClick={resend}
      >
        {messages.auth.resend}
      </Button>
    </form>
  );
}
