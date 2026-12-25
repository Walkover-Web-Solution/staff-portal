"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GOOGLE_SIGN_IN, GOOGLE_SIGN_IN_FAILURE } from "@/constants/google";
import { ROUTES } from "@/constants/routes";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { TEST_IDS } from "@/constants/test-ids";
import { AppError } from "@/lib/api";
import { googleAccountSchema, type GoogleAccount } from "@/lib/auth/google-account-schema";
import { writeStored } from "@/lib/storage/local-store";
import { useStored } from "@/lib/storage/use-stored";
import { formatMessage, messages } from "@/messages";

import { authApi } from "../api";
import { GoogleSignInError, loadGoogleSignIn, requestGoogleToken } from "../lib/google-sign-in";

const text = messages.auth;

function GoogleMark({ className }: { className?: string }) {
  return (
    // A small fixed mark from our own files; next/image would add nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={GOOGLE_SIGN_IN.markSrc} alt="" aria-hidden className={className} />
  );
}

/** The account's photo, or its first letter when there is no photo or it does not load. */
function AccountPicture({ account }: { account: GoogleAccount }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { photoUrl } = account;
  if (photoUrl && photoUrl !== failedUrl) {
    return (
      // Served by Google, which next/image is not set up to fetch from.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="size-9 shrink-0 rounded-full object-cover"
        onError={() => setFailedUrl(photoUrl)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-muted-foreground uppercase"
    >
      {(account.name || account.email).charAt(0)}
    </span>
  );
}

/**
 * Google sign-in (feature A1). Shows the account that signed in here last, so a
 * returning person signs in with one press, and a way to use another account.
 */
export function GoogleLoginButton({ clientId }: { clientId: string }) {
  const router = useRouter();
  const lastAccount = useStored(STORAGE_KEYS.lastGoogleAccount, googleAccountSchema);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    // Loaded ahead of the click: the pop-up must open straight from the press.
    loadGoogleSignIn().catch(() => undefined);
  }, []);

  const explain = (error: unknown) => {
    const reason = error instanceof GoogleSignInError ? error.reason : null;
    // Closing Google's window is a choice, not a failure.
    if (reason === GOOGLE_SIGN_IN_FAILURE.closed) return;
    if (reason === GOOGLE_SIGN_IN_FAILURE.notLoaded) {
      loadGoogleSignIn().catch(() => undefined);
      toast.error(text.googleLoadFailed);
    } else if (reason === GOOGLE_SIGN_IN_FAILURE.blocked) {
      toast.error(text.googleBlocked);
    } else {
      toast.error(text.googleFailed);
    }
  };

  const signIn = (asLastAccount: boolean) =>
    startTransition(async () => {
      let accessToken: string;
      try {
        accessToken = await requestGoogleToken(
          clientId,
          asLastAccount && lastAccount
            ? { loginHint: lastAccount.email }
            : { selectAccount: Boolean(lastAccount) },
        );
      } catch (error) {
        explain(error);
        return;
      }
      try {
        const result = await authApi.googleLogin(accessToken);
        if (result.account) writeStored(STORAGE_KEYS.lastGoogleAccount, result.account);
        router.replace(result.next === "verify" ? ROUTES.verifyOtp : ROUTES.pettyCash);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof AppError ? error.message : text.loginFailed);
      }
    });

  if (!lastAccount) {
    return (
      <Button
        variant="outline"
        data-testid={TEST_IDS.googleLoginButton}
        className="min-h-touch w-full gap-2"
        disabled={pending}
        onClick={() => signIn(false)}
      >
        <GoogleMark className="size-5" />
        {pending ? text.googleSigningIn : text.loginWithGoogle}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <Button
        variant="outline"
        data-testid={TEST_IDS.googleAccountButton}
        aria-label={formatMessage(text.googleContinueAs, {
          account: [lastAccount.name, lastAccount.email].filter(Boolean).join(", "),
        })}
        className="h-auto min-h-touch w-full justify-start gap-3 px-3 py-2 text-left"
        disabled={pending}
        onClick={() => signIn(true)}
      >
        <AccountPicture account={lastAccount} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {pending ? text.googleSigningIn : lastAccount.name || lastAccount.email}
          </span>
          <span className="block truncate text-sm font-normal text-muted-foreground">
            {lastAccount.email}
          </span>
        </span>
        <GoogleMark className="size-5 shrink-0" />
      </Button>
      <Button
        variant="link"
        data-testid={TEST_IDS.googleUseAnother}
        className="min-h-touch self-center"
        disabled={pending}
        onClick={() => signIn(false)}
      >
        {text.googleUseAnother}
      </Button>
    </div>
  );
}
