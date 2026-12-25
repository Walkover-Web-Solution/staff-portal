"use client";

import { useEffect } from "react";

import { startFocusLoop } from "@/lib/keyboard/focus-loop";

/** Tab and Shift+Tab go round inside the app, or inside the open dialog (D17). */
export function FocusLoop() {
  useEffect(() => startFocusLoop(document), []);
  return null;
}
