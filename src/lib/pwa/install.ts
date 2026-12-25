"use client";

import { useSyncExternalStore } from "react";

/** Chrome's "this site can be installed" event; not in the standard typings. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export const INSTALL_STATE = {
  /** Already installed, or this browser cannot install: show nothing. */
  hidden: "hidden",
  /** The browser can install on request. */
  ready: "ready",
  /** iPhone and iPad: no install prompt exists, only Share > Add to Home Screen. */
  manual: "manual",
} as const;
export type InstallState = (typeof INSTALL_STATE)[keyof typeof INSTALL_STATE];

const STANDALONE_QUERY = "(display-mode: standalone)";
let prompt: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// The browser may offer installation before any screen has loaded, so listen from the start.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep the browser's own mini-bar away; our button opens the prompt.
    event.preventDefault();
    prompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    prompt = null;
    notify();
  });
  window.matchMedia(STANDALONE_QUERY).addEventListener("change", notify);
}

const isStandalone = () =>
  window.matchMedia(STANDALONE_QUERY).matches ||
  // Safari's own flag for a home-screen app.
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isAppleTouchDevice = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  // iPadOS says it is a Mac, but only an iPad has a touch screen.
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function state(): InstallState {
  if (installed || isStandalone()) return INSTALL_STATE.hidden;
  if (prompt) return INSTALL_STATE.ready;
  return isAppleTouchDevice() ? INSTALL_STATE.manual : INSTALL_STATE.hidden;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Whether to offer installing, and how. Opening the app as an installed app hides the offer. */
export function useInstall() {
  const current = useSyncExternalStore(subscribe, state, () => INSTALL_STATE.hidden);
  return {
    state: current,
    /** Opens the browser's install prompt. True when the person accepted. */
    install: async () => {
      if (!prompt) return false;
      const asked = prompt;
      await asked.prompt();
      const { outcome } = await asked.userChoice;
      // A prompt can be used once.
      prompt = null;
      installed = outcome === "accepted";
      notify();
      return installed;
    },
  };
}
