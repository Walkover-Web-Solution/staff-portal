/** Colour theme. "system" follows the device setting and is the default. */
export const THEME = { system: "system", light: "light", dark: "dark" } as const;
export type Theme = (typeof THEME)[keyof typeof THEME];
export const DEFAULT_THEME: Theme = THEME.system;

/** Class on <html> that switches the colours (see globals.css). */
export const DARK_CLASS = "dark";
export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";
/** Colour of the browser bar in dark mode (the page background). */
export const DARK_THEME_COLOR = "#171717";
