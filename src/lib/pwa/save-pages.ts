import { OFFLINE_PAGES } from "@/constants/routes";

/**
 * Asks for each page once while the service worker is in charge; the worker
 * keeps the answers, and that is what opens when there is no connection.
 */
export async function savePagesForOffline(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  await navigator.serviceWorker.ready;
  // A worker that has just been installed takes charge a moment after it is ready.
  await new Promise<void>((resolve) => {
    if (navigator.serviceWorker.controller) resolve();
    else
      navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true });
  });
  await Promise.all(
    OFFLINE_PAGES.map((page) => fetch(page, { credentials: "same-origin" }).catch(() => null)),
  );
}
