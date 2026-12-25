import { toast } from "sonner";

/**
 * A success message that must outlive a page load. Without a connection,
 * moving to another screen loads the whole page again, and a normal toast
 * would be gone before anyone read it.
 */
const KEY = "sp:flash";
/** After this long on the same page the message has been seen; it is not shown again. */
const SEEN_AFTER_MS = 4000;

export function flashSuccess(message: string): void {
  toast.success(message);
  try {
    window.sessionStorage.setItem(KEY, message);
    window.setTimeout(() => window.sessionStorage.removeItem(KEY), SEEN_AFTER_MS);
  } catch {
    // No session storage: the toast above is all there is.
  }
}

/** Shows a message left by the page before this one. Called once when the app starts. */
export function showFlash(): void {
  try {
    const message = window.sessionStorage.getItem(KEY);
    if (!message) return;
    window.sessionStorage.removeItem(KEY);
    toast.success(message);
  } catch {
    // Nothing to show.
  }
}
