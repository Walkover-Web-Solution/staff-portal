"use client";

import { DARK_THEME_COLOR } from "@/constants/theme";

import { useApplyTheme } from "../theme";

/** Keeps the page in the chosen theme. `lightColor` is the brand colour of the browser bar. */
export function ThemeSync({ lightColor }: { lightColor: string }) {
  useApplyTheme({ light: lightColor, dark: DARK_THEME_COLOR });
  return null;
}
