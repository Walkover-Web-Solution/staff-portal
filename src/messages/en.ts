/**
 * All user-facing text. Placeholders use {name} and are filled by formatMessage.
 * Brand-specific values come from BrandConfig, never typed here (decision D6).
 */
export const en = {
  app: {
    name: "{brandName} Petty Cash",
    description: "Submit and track your petty cash claims.",
    skipToContent: "Skip to main content",
  },
  common: {
    loading: "Loading…",
    retry: "Try again",
    cancel: "Cancel",
    confirm: "Confirm",
    close: "Close",
    back: "Back",
    genericError: "Something went wrong. Please try again.",
  },
  auth: {
    loginTitle: "Sign in",
    loginHint: "Sign in to submit and track your petty cash claims.",
    loginWithOtp: "Sign in with email or mobile",
    loginWidgetLoading: "Loading sign-in…",
    loginWidgetFailed: "Sign-in could not load. Check your connection and reload the page.",
    loginFailed: "Could not sign in. Please try again.",
    loginNotConfigured: "Sign-in is not set up yet. Please contact support.",
    verifyTitle: "Enter the code",
    verifyHint: "We sent a code to {contact}. Enter it to finish signing in.",
    otpLabel: "Code",
    otpInvalid: "Enter the {min} to {max} digit code.",
    verifySubmit: "Verify",
    resend: "Send a new code",
    resent: "A new code is on its way.",
    verifyExpired: "That took too long. Please sign in again.",
    sessionExpired: "Your session ended. Please sign in again.",
    logout: "Log out",
    logoutConfirmTitle: "Log out?",
    logoutConfirmBody: "You will need to sign in again to see your claims.",
  },
  home: {
    title: "Petty cash",
    hint: "Your claims will appear here.",
  },
  offline: {
    title: "You are offline",
    hint: "Check your internet connection, then try again.",
    banner: "You are offline. Some actions will not work until you reconnect.",
  },
  pwa: {
    updateAvailable: "A new version is ready.",
    updateReload: "Update now",
  },
  errors: {
    network: "Can't reach the server. Check your connection and try again.",
    server: "The server had a problem. Please try again in a moment.",
    unauthorized: "Your session ended. Please sign in again.",
    notFound: "We couldn't find that.",
  },
} as const;

export type Messages = typeof en;
