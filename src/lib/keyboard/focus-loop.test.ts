import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { focusScope, loopTarget, startFocusLoop, tabStops } from "./focus-loop";

/** jsdom has no layout, so "shown" here means: not inside something marked data-gone. */
const original = Element.prototype.checkVisibility;
beforeEach(() => {
  Element.prototype.checkVisibility = function checkVisibility(this: Element) {
    return !this.closest("[data-gone]");
  };
});
afterEach(() => {
  Element.prototype.checkVisibility = original;
  document.body.innerHTML = "";
  document.getSelection()?.removeAllRanges();
});

const PAGE = `
  <a href="#main" id="skip">Skip</a>
  <header><button id="menu">Menu</button></header>
  <main id="main" tabindex="-1">
    <p id="text">Some text</p>
    <input id="search" />
    <button id="off" disabled>Off</button>
    <button id="arrow-only" tabindex="-1">Arrow keys only</button>
    <div data-gone><button id="hidden-page">On a page kept hidden</button></div>
    <div aria-hidden="true"><button id="decor">Decoration</button></div>
    <div inert><button id="inert">Inert</button></div>
    <input type="hidden" id="secret" />
    <a id="no-link">Not a link</a>
    <button id="save">Save</button>
  </main>
  <span data-radix-focus-guard tabindex="0" id="guard"></span>
`;
const DIALOG = `
  <div role="dialog" id="dialog" tabindex="-1">
    <h2 id="dialog-title">Menu</h2>
    <a href="/companies" id="switch">Switch company</a>
    <button id="logout">Log out</button>
    <button id="close">Close</button>
  </div>
`;
const show = (html: string) => (document.body.innerHTML = html);
const el = (id: string) => document.getElementById(id) as HTMLElement;
const ids = (elements: HTMLElement[]) => elements.map((element) => element.id);
const press = (shiftKey = false) => {
  const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true }); // prettier-ignore
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};

describe("tabStops", () => {
  it("lists only what a person can tab to, in page order", () => {
    show(PAGE);
    expect(ids(tabStops(document.body))).toEqual(["skip", "menu", "search", "save"]);
  });
});

describe("loopTarget on a page", () => {
  beforeEach(() => show(PAGE));

  it("goes from the last control to the first", () => {
    el("save").focus();
    expect(loopTarget(document, false)?.id).toBe("skip");
  });

  it("goes from the first control back to the last", () => {
    el("skip").focus();
    expect(loopTarget(document, true)?.id).toBe("save");
  });

  it("leaves a step in the middle to the browser", () => {
    el("search").focus();
    expect(loopTarget(document, false)).toBeNull();
    expect(loopTarget(document, true)).toBeNull();
    el("save").focus();
    expect(loopTarget(document, true)).toBeNull();
  });

  it("treats a focused control that Tab skips by its place on the page", () => {
    el("arrow-only").focus();
    expect(loopTarget(document, false)).toBeNull(); // Save still follows it
    el("main").focus();
    expect(loopTarget(document, false)).toBeNull(); // the search box is inside it
  });

  it("with nothing focused, Shift+Tab goes to the last control and Tab is the browser's", () => {
    expect(loopTarget(document, true)?.id).toBe("save");
    expect(loopTarget(document, false)).toBeNull();
  });

  it("starts from where the person clicked when nothing is focused", () => {
    document.getSelection()?.collapse(el("text").firstChild, 2);
    expect(loopTarget(document, true)).toBeNull(); // Menu comes before the text
    expect(loopTarget(document, false)).toBeNull(); // the search box comes after it
  });

  it("does nothing on a page with no controls", () => {
    show("<p>Nothing to press</p>");
    expect(loopTarget(document, false)).toBeNull();
    expect(loopTarget(document, true)).toBeNull();
  });
});

describe("loopTarget with a dialog open", () => {
  beforeEach(() => show(PAGE + DIALOG));

  it("makes the dialog the loop", () => {
    expect(focusScope(document).id).toBe("dialog");
    el("close").focus();
    expect(loopTarget(document, false)?.id).toBe("switch");
    el("switch").focus();
    expect(loopTarget(document, true)?.id).toBe("close");
    el("logout").focus();
    expect(loopTarget(document, false)).toBeNull();
  });

  it("brings focus into the dialog when it is on the page behind", () => {
    el("save").focus();
    expect(loopTarget(document, false)?.id).toBe("switch");
    expect(loopTarget(document, true)?.id).toBe("close");
    (document.activeElement as HTMLElement).blur();
    expect(loopTarget(document, false)?.id).toBe("switch");
  });

  it("starts at the first control when the dialog itself has the focus", () => {
    el("dialog").focus();
    expect(loopTarget(document, false)).toBeNull(); // the browser steps to Switch company
    expect(loopTarget(document, true)?.id).toBe("close");
  });

  it("uses the dialog on top when one opens over another", () => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="alertdialog" id="confirm"><button id="cancel">Cancel</button><button id="yes">Log out</button></div>',
    );
    el("yes").focus();
    expect(loopTarget(document, false)?.id).toBe("cancel");
  });

  it("ignores a dialog on a page that is kept hidden", () => {
    el("dialog").setAttribute("data-gone", "");
    expect(focusScope(document)).toBe(document.body);
  });
});

describe("startFocusLoop", () => {
  let stop: () => void;
  beforeEach(() => {
    show(PAGE);
    stop = startFocusLoop(document);
  });
  afterEach(() => stop());

  it("moves the focus itself at the ends and stops the browser's step", () => {
    el("save").focus();
    expect(press().defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe("skip");
    expect(press(true).defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe("save");
  });

  it("leaves other keys, shortcuts and steps in the middle alone", () => {
    el("search").focus();
    expect(press().defaultPrevented).toBe(false);
    el("save").focus();
    const shortcut = new KeyboardEvent("keydown", { key: "Tab", ctrlKey: true, bubbles: true, cancelable: true }); // prettier-ignore
    el("save").dispatchEvent(shortcut);
    expect(shortcut.defaultPrevented).toBe(false);
    expect(document.activeElement?.id).toBe("save");
  });

  it("does not act twice when a dialog already handled the key", () => {
    el("save").focus();
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    el("save").addEventListener("keydown", (e) => e.preventDefault(), { once: true });
    el("save").dispatchEvent(event);
    expect(document.activeElement?.id).toBe("save");
  });

  it("stops when asked", () => {
    stop();
    el("save").focus();
    expect(press().defaultPrevented).toBe(false);
  });
});
