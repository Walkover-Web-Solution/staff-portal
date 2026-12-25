"use client";

import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";

import { STORAGE_KEYS } from "@/constants/storage-keys";
import { DARK_CLASS, DARK_MEDIA_QUERY, DEFAULT_THEME, THEME, type Theme } from "@/constants/theme";
import { readStored, subscribeStored, writeStored } from "@/lib/storage/local-store";

const themeSchema = z.enum(THEME);

const readTheme = (): Theme => readStored(STORAGE_KEYS.theme, themeSchema) ?? DEFAULT_THEME;
const systemIsDark = () => window.matchMedia(DARK_MEDIA_QUERY).matches;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_MEDIA_QUERY);
  media.addEventListener("change", onChange);
  const unsubscribe = subscribeStored(onChange);
  return () => {
    media.removeEventListener("change", onChange);
    unsubscribe();
  };
}

/** The chosen theme, and whether the screen is dark right now. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME);
  const isDark = useSyncExternalStore(
    subscribe,
    () => (theme === THEME.system ? systemIsDark() : theme === THEME.dark),
    () => false,
  );
  return { theme, isDark, setTheme: (next: Theme) => writeStored(STORAGE_KEYS.theme, next) };
}

/** Keeps <html> and the browser's own chrome in step with the theme. */
export function useApplyTheme(colors: { light: string; dark: string }) {
  const { isDark } = useTheme();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle(DARK_CLASS, isDark);
    root.style.colorScheme = isDark ? "dark" : "light";
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", isDark ? colors.dark : colors.light));
  }, [isDark, colors.dark, colors.light]);
}
