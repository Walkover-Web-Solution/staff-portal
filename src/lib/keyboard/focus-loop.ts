/**
 * Keeps Tab and Shift+Tab inside the app: after the last control comes the
 * first one, not the browser's own buttons. While a dialog is open the loop is
 * the dialog. The browser's shortcuts for its own bar keep working, so nobody
 * is locked in.
 */

/** Everything Tab can land on, before the checks in `canTab`. */
const TAB_STOPS = [
  "a[href]",
  "button",
  "input",
  "select",
  "textarea",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]",
  "[tabindex]",
].join(",");

/** Not for people: hidden from assistive tech, switched off, or a dialog's own marker. */
const NOT_A_STOP = '[inert], [aria-hidden="true"], [hidden], [data-radix-focus-guard]';
const OPEN_DIALOGS = '[role="dialog"], [role="alertdialog"]';

function isShown(element: HTMLElement) {
  // Also false for a page that Next keeps mounted but hidden.
  if (typeof element.checkVisibility === "function") {
    return element.checkVisibility({ visibilityProperty: true });
  }
  return element.getClientRects().length > 0;
}

function canTab(element: HTMLElement) {
  if (element.tabIndex < 0) return false;
  if (element.matches(":disabled") || element.closest(NOT_A_STOP)) return false;
  if (element instanceof HTMLInputElement && element.type === "hidden") return false;
  if (element.getAttribute("contenteditable") === "false") return false;
  return isShown(element);
}

/** The controls Tab stops at inside `scope`, in page order. */
export function tabStops(scope: HTMLElement): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>(TAB_STOPS)].filter(canTab);
}

/** The dialog on top, or the whole page when none is open. */
export function focusScope(doc: Document): HTMLElement {
  const dialogs = [...doc.querySelectorAll<HTMLElement>(OPEN_DIALOGS)].filter(
    (dialog) => !dialog.closest(NOT_A_STOP) && isShown(dialog),
  );
  return dialogs.at(-1) ?? doc.body;
}

/** Where the browser would start from: the focused control, else where the person last clicked. */
function startingPoint(doc: Document, scope: HTMLElement): Node | null {
  const active = doc.activeElement;
  if (active && active !== doc.body && scope.contains(active)) return active;
  const clicked = doc.getSelection()?.anchorNode ?? null;
  return clicked && clicked !== doc.body && scope.contains(clicked) ? clicked : null;
}

/**
 * The control to focus when Tab would leave `scope`, or null when the browser's
 * own step stays inside it.
 */
export function loopTarget(doc: Document, backwards: boolean): HTMLElement | null {
  const active = doc.activeElement;
  // A widget that draws its own fields (shadow DOM) moves between them itself.
  if (active?.shadowRoot) return null;

  const scope = focusScope(doc);
  const stops = tabStops(scope);
  const edge = backwards ? stops.at(-1) : stops[0];
  if (!edge) return null;

  const from = startingPoint(doc, scope);
  if (!from) {
    // Nothing to start from. Going forward the browser begins at the top of the
    // page by itself; it only needs help to get into a dialog or to go backwards.
    return backwards || scope !== doc.body ? edge : null;
  }
  const wanted = backwards ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const staysInside = stops.some(
    (stop) => stop !== from && (from.compareDocumentPosition(stop) & wanted) !== 0,
  );
  return staysInside ? null : edge;
}

const TAB_KEY = "Tab";

/** Starts the loop for a document. Returns the function that stops it. */
export function startFocusLoop(doc: Document): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== TAB_KEY || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = loopTarget(doc, event.shiftKey);
    if (!target) return;
    event.preventDefault();
    target.focus();
  };
  doc.addEventListener("keydown", onKeyDown);
  return () => doc.removeEventListener("keydown", onKeyDown);
}
