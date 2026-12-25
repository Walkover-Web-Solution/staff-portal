/**
 * The page's query string, read and changed without a navigation. Screens keep
 * their filters in state and mirror them here, so a reload or a shared link
 * shows the same thing and Back still leaves the page.
 */
export function readUrlParam(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

/**
 * Sets the given params; an empty or null value removes one. Other params are kept.
 * Never call it while the app is moving to another page: Next would take the
 * new address as the place to be and cancel the move.
 */
export function writeUrlParams(changes: Record<string, string | null>): void {
  const next = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value) next.set(name, value);
    else next.delete(name);
  }
  const query = next.toString();
  const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  if (url !== window.location.pathname + window.location.search) {
    // Next watches replaceState and keeps its router in step with the new address.
    window.history.replaceState(null, "", url);
  }
}
