---
covers:
  - "src/app/globals.css"
  - "src/app/layout.tsx"
  - "src/components/**"
  - "src/lib/keyboard/**"
  - "src/features/preferences/**"
  - "src/constants/theme.ts"
  - "src/constants/test-ids.ts"
  - "src/config/brand.ts"
  - "src/messages/**"
verified_at: adac69e
verified_on: 2026-12-25
---

# 10 Design System

How the app looks and behaves, as built. The rules every change must follow are in
[docs/AGENTS.md](AGENTS.md) (sections 7, 8 and 10). This doc explains the parts those rules
point at. How-to steps are in [09-coding-guidelines.md](09-coding-guidelines.md).

## Tokens

All colours, the radius and the touch size are CSS custom properties in
`src/app/globals.css`. There is no Tailwind config file. Tailwind v4 reads the
`@theme inline` block in that file, which maps each property to a utility name, so
`--background` gives `bg-background` and `--status-pending` gives `text-status-pending`.
The light values sit in `:root`, the dark values in `.dark`.

| Token                                                     | Light                              | Dark                                   | Classes                                         | Used for                                          |
| --------------------------------------------------------- | ---------------------------------- | -------------------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| `--background`, `--foreground`                            | `oklch(1 0 0)`, `oklch(0.145 0 0)` | `oklch(0.145 0 0)`, `oklch(0.985 0 0)` | `bg-background`, `text-foreground`              | Page and body text                                |
| `--card`, `--popover`                                     | `oklch(1 0 0)`                     | `oklch(0.205 0 0)`                     | `bg-card`, `bg-popover`                         | Dialog surface (`bg-popover`)                     |
| `--primary`                                               | `var(--brand-primary)`             | brand mixed 60% with white             | `bg-primary`, `text-primary`                    | Main action, chosen filter                        |
| `--primary-foreground`                                    | `var(--brand-primary-foreground)`  | `oklch(0.145 0 0)`                     | `text-primary-foreground`                       | Text on the brand colour                          |
| `--secondary`, `--muted`, `--accent`                      | `oklch(0.97 0 0)`                  | `oklch(0.269 0 0)`                     | `bg-muted`, `hover:bg-accent`                   | Quiet blocks, row hover                           |
| `--muted-foreground`                                      | `oklch(0.556 0 0)`                 | `oklch(0.708 0 0)`                     | `text-muted-foreground`                         | Hints and secondary text                          |
| `--destructive`                                           | `oklch(0.577 0.245 27.325)`        | `oklch(0.704 0.191 22.216)`            | `text-destructive`                              | Destructive buttons, error lines                  |
| `--border`, `--input`                                     | `oklch(0.922 0 0)`                 | white at 10% and 15%                   | `border`, `border-input`                        | Lines and field borders                           |
| `--ring`                                                  | `var(--brand-primary)`             | same mix as `--primary`                | `outline-ring`                                  | Focus ring                                        |
| `--status-pending`, `--status-pending-bg`                 | `#92400e` on `#fef3c7`             | `#fcd34d` on `#451a03`                 | `text-status-pending`, `bg-status-pending-bg`   | Pending badge, offline banner                     |
| `--status-approved`, `--status-approved-bg`               | `#166534` on `#dcfce7`             | `#86efac` on `#052e16`                 | `text-status-approved`, `bg-status-approved-bg` | Approved badge                                    |
| `--status-rejected`, `--status-rejected-bg`               | `#991b1b` on `#fee2e2`             | `#fca5a5` on `#450a0a`                 | `text-status-rejected`, `bg-status-rejected-bg` | Rejected badge, field errors                      |
| `--chart-approved`, `--chart-pending`, `--chart-rejected` | `#16a34a`, `#d97706`, `#dc2626`    | `#22c55e`, `#f59e0b`, `#ef4444`        | `stroke-chart-approved`, `bg-chart-approved`    | Spending ring and its legend                      |
| `--touch-target`                                          | `2.75rem`                          | same                                   | `min-h-touch`, `size-touch`                     | Smallest size of anything tappable                |
| `--radius`                                                | `0.625rem`                         | same                                   | `rounded-md`, `rounded-lg`, `rounded-xl`        | All corners; the other sizes are computed from it |

- **Brand colour.** `src/config/brand.ts:GIDDH_BRAND` holds `theme.primary` (`#005cbb`) and
  `theme.primaryForeground` (`#ffffff`). `src/app/layout.tsx` writes them onto `<html>` as
  `--brand-primary` and `--brand-primary-foreground`, so a white-label tenant changes the
  colour without a code change ([D6](decisions.md)). The same two values in `:root` are
  only the fallback.
- **Contrast is part of the token.** Status text meets 4.5:1 on its own background and
  chart colours meet 3:1 on the page (comments in `src/app/globals.css`). A new token
  needs a light and a dark value that keep those ratios.
- **Leftovers.** `--chart-1` to `--chart-5` and the `--sidebar-*` tokens came with the
  shadcn preset. No file under `src/` uses them. Do not build on them.
- **Class order** is sorted by `prettier-plugin-tailwindcss` (`.prettierrc.json`), also
  inside `cn(...)` and `cva(...)`. Join classes with `src/lib/utils.ts:cn`.

Use token classes, never a colour value. A fixed colour is right in one theme and wrong
in the other.

```tsx
// Good: follows the theme and the tenant's brand
<p className="rounded-lg bg-muted px-4 py-2 text-sm text-muted-foreground">{text.hint}</p>
<span className="bg-status-approved-bg text-status-approved">{label}</span>

// Bad: fixed colours, and a second way to say "dark"
<p className="bg-gray-100 text-[#555] dark:bg-zinc-800">{text.hint}</p>
```

Feature code never needs the `dark:` prefix: the token already has both values. At HEAD
`dark:` appears only in the shadcn files under `src/components/ui/`.

> [!WARNING]
> Three places use a fixed colour today. `src/features/claims/components/camera-dialog.tsx`
> uses `bg-black` and `text-white` around the live camera picture, the dialog overlays in
> `src/components/ui/dialog.tsx` and `src/components/ui/alert-dialog.tsx` use a black
> tint, and `src/app/manifest.ts` has a white `background_color`. They are exceptions, not
> a pattern to copy.

## App Icon and Logo

One picture is used everywhere: the Giddh app icon, a navy square (`#1a237e`) with the white
mark. The source is `public/icons/icon.svg`, taken from Walkover's logo library
(stuff.walkover.in, "giddh-app-icon"). Every other file is that picture at another size.

| Where it shows                                       | File                                                             | Wired in                                         |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| Browser tab                                          | `src/app/favicon.ico` (16, 32 and 48 px) and the SVG             | Next's file convention; `src/app/layout.tsx`     |
| Install prompt, home screen, Android splash screen   | `public/icons/icon-192.png`, `public/icons/icon-512.png`         | `src/app/manifest.ts`                            |
| Android adaptive icon (the phone cuts it to a shape) | `public/icons/maskable-192.png`, `public/icons/maskable-512.png` | `src/app/manifest.ts`                            |
| iPhone and iPad home screen                          | `public/icons/apple-touch-icon.png` (180 px)                     | `src/app/layout.tsx`                             |
| Sign-in pages, offline page                          | `public/icons/icon.svg`                                          | `src/components/shared/brand-logo.tsx:BrandLogo` |

- **In the app, use `BrandLogo`.** It reads `logoSrc` from `src/config/brand.ts:GIDDH_BRAND`, so a white-label tenant shows its own mark ([D6](decisions.md)). It is decorative: it always sits beside the app name or a page title, so it has no text of its own.
- **Maskable icons are the same picture.** The mark stays inside the middle 80% that every phone shape keeps, and the square has no see-through corners. `src/app/manifest.test.ts` checks the sizes and the corners.
- **To change the icon**, replace the SVG and make the PNG files and the favicon again from it, at the sizes in the table. The PNG entries inside `favicon.ico` must be RGBA, or `next build` fails with "The PNG is not in RGBA format".
- **Signed-out visitors can load all of them**: `src/proxy.ts` leaves the files under `public/icons/` and the favicon alone.

> [!NOTE]
> The icon's navy is not the brand colour used for buttons (`theme.primary`). The browser's
> toolbar colour and the manifest's `theme_color` still follow `theme.primary`.
>
> iPhone start-up images (the picture iOS shows while the installed app opens) are not
> made. iOS shows a plain screen for that moment.

## Typography

| Part                                        | Classes                                                                                    | Where                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Font                                        | Geist (`--font-sans`) and Geist Mono (`--font-geist-mono`), loaded with `next/font/google` | `src/app/layout.tsx`                               |
| Page title (`h1`, one per screen)           | `text-2xl font-semibold tracking-tight`                                                    | `src/components/shared/page-header.tsx:PageHeader` |
| Page hint                                   | `text-sm text-muted-foreground`                                                            | `PageHeader`                                       |
| Section title (`h2`)                        | `text-base font-medium`                                                                    | `EmptyState`, `SpendingChart`                      |
| Group title in a dialog (`h3`), field label | `text-sm font-medium`                                                                      | `ThemePicker`, `src/components/ui/label.tsx:Label` |
| Body and buttons                            | `text-sm`                                                                                  | everywhere                                         |
| Text typed into a field                     | `text-base`, then `md:text-sm`                                                             | `src/components/ui/input.tsx:Input`                |
| Amounts                                     | `tabular-nums`, so digits line up                                                          | `src/components/shared/amount-text.tsx:AmountText` |

Long names must wrap, not push the layout: rows use `min-w-0` with `break-words`.

## Theming

Three choices: system (the default), light and dark ([D15](decisions.md); this replaces
the "light theme only" line in [D9](decisions.md)). The choice is a device setting, so it
stays after log-out. Where it is stored is in
[11-state-management.md](11-state-management.md).

```mermaid
flowchart LR
  S[(Stored theme)] --> I[Inline script in head]
  I -->|before first paint| H["html class dark"]
  P[ThemePicker in the menu] -->|setTheme| S
  M[Device colour scheme] --> U[useTheme]
  S --> U
  U --> T[ThemeSync]
  T --> H
  T --> B[Browser bar colour]
```

| Piece              | File                                                                                                                         | Job                                                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Names and defaults | `src/constants/theme.ts`                                                                                                     | `THEME`, `DEFAULT_THEME`, `DARK_CLASS`, `DARK_MEDIA_QUERY`, `DARK_THEME_COLOR`                                                                                                                                       |
| No-flash script    | `src/features/preferences/theme-script.ts:THEME_INIT_SCRIPT`                                                                 | A string placed in `<head>` by `src/app/layout.tsx`. It reads the stored theme and sets the `dark` class and `color-scheme` on `<html>` before React starts. `<html>` has `suppressHydrationWarning` for this reason |
| State              | `src/features/preferences/theme.ts:useTheme`                                                                                 | Returns `theme`, `isDark` and `setTheme`. Follows the stored value (also from another tab) and the device setting                                                                                                    |
| Apply              | `src/features/preferences/theme.ts:useApplyTheme`, mounted by `src/features/preferences/components/theme-sync.tsx:ThemeSync` | Keeps the `dark` class, `color-scheme` and the `theme-color` meta tag in step. Light uses the brand colour, dark uses `DARK_THEME_COLOR`                                                                             |
| Picker             | `src/features/preferences/components/theme-picker.tsx:ThemePicker`                                                           | Three radio buttons in the menu (`src/features/companies/components/app-menu.tsx`)                                                                                                                                   |
| Toasts             | `src/components/providers/app-providers.tsx:AppProviders`                                                                    | Passes `isDark` to the `Toaster`                                                                                                                                                                                     |

- The `dark:` variant and every `.dark` token value depend on one thing: the `dark`
  class on `<html>`. Nothing else switches the theme.
- In dark mode the brand colour is mixed 60% with white and carries dark text, so it
  still reads on a dark page.
- `THEME_INIT_SCRIPT` is sent as text. It cannot import anything at run time, and it
  must stay in step with `useApplyTheme`.

**Check a new screen in both themes:**

1. Signed in: open the menu, pick Light, then Dark. The page changes at once.
2. Signed out (the sign-in pages have no menu): leave the theme on System and switch the
   device or the browser's dev tools between light and dark.
3. Reload in dark. The page must not flash white. `e2e/smoke.spec.ts` checks this with a
   dark browser context.
4. Look at: text on `bg-muted` blocks, borders, the focus ring, status badges, disabled
   buttons and anything inside a dialog.

## Component Primitives

Look here before writing a component. `src/components/ui/` holds shadcn primitives
(style `radix-nova`, see `components.json`) on `radix-ui`. `src/components/shared/` holds
the app's own building blocks.

### `src/components/ui/`

| Name                                         | What it is                                                                                                        | When to use it                                                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Button` (`button.tsx`)                      | Variants `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`. `asChild` styles a `Link` as a button | Every action. Its own height is 2rem, so add `min-h-touch` (or `size-touch` for an icon-only button), as every screen does |
| `Input` (`input.tsx`)                        | Text, number, date and search field                                                                               | Any typed field. Pair it with `Label`                                                                                      |
| `Textarea` (`textarea.tsx`)                  | Grows with its content                                                                                            | Free text, such as the claim description                                                                                   |
| `Label` (`label.tsx`)                        | Field label                                                                                                       | Above every field, tied with `htmlFor`                                                                                     |
| `NativeSelect` (`native-select.tsx`)         | The browser's own `select`, styled. Not from shadcn                                                               | Picking one of a short list. Chosen because it is the easiest picker on a phone                                            |
| `Dialog` and parts (`dialog.tsx`)            | Modal with title, description and a close button whose label comes from `messages`                                | Menus, pickers, viewers: anything that is not a yes/no question                                                            |
| `AlertDialog` and parts (`alert-dialog.tsx`) | Modal that needs an answer                                                                                        | Use it through `ConfirmDialog`, not directly                                                                               |
| `Skeleton` (`skeleton.tsx`)                  | Pulsing grey block                                                                                                | Use it through `LoadingState`                                                                                              |
| `Toaster` (`sonner.tsx`)                     | Toast host, mounted once in `AppProviders`                                                                        | Call `toast` from `sonner`. Never mount a second host                                                                      |
| `Badge`, `Card` (`badge.tsx`, `card.tsx`)    | shadcn defaults                                                                                                   | `Badge` is used by `SoonBadge`; nothing imports `Card`                                                                     |

### `src/components/shared/`

| Name                                     | What it is                                                                                                                                                                        | When to use it                                                                    |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `PageHeader` (`page-header.tsx`)         | Title, one hint line, and at most one main action. On a phone the action is a full-width bar fixed at the bottom; from `sm` up it sits beside the title                           | First thing on every page                                                         |
| `SelectionList` (`selection-list.tsx`)   | Tap-one-row list, with an optional icon before every name and a search box (shown from `APP_CONFIG.searchFromItems` rows), arrow keys, and the search kept in the `q` query param | Choosing one thing from a list: companies, branches                               |
| `QueryGate` (`query-gate.tsx`)           | Renders its children when the query has data; otherwise the loading, error or "offline with nothing saved" state                                                                  | Around every TanStack Query result                                                |
| `isWaitingForNetwork` (`query-gate.tsx`) | True when nothing was ever loaded and there is no connection                                                                                                                      | When a screen needs its own layout for the states (`ClaimsList`, `AccountPicker`) |
| `EmptyState` (`empty-state.tsx`)         | Title, hint, optional action                                                                                                                                                      | No rows, no match, nothing saved                                                  |
| `ErrorState` (`error-state.tsx`)         | Message with an optional "Try again"                                                                                                                                              | A load that failed                                                                |
| `LoadingState` (`loading-state.tsx`)     | Skeleton rows with a spoken "Loading…"                                                                                                                                            | While data loads, and before hydration                                            |
| `ConfirmDialog` (`confirm-dialog.tsx`)   | Trigger, title, description, confirm label, `destructive` flag                                                                                                                    | Before anything that loses work: log out, discard, remove                         |
| `FieldError` (`field-error.tsx`)         | A field's error line; renders nothing without a message                                                                                                                           | Under a field, linked with `aria-describedby`                                     |
| `SoonBadge` (`soon-badge.tsx`)           | "Coming soon"                                                                                                                                                                     | Beside anything shown that does not work yet                                      |
| `NarrowPage` (`narrow-page.tsx`)         | Keeps content at a reading width (`max-w-2xl`)                                                                                                                                    | Lists to choose from, claim details                                               |
| `BrandWordmark` (`brand-wordmark.tsx`)   | The brand's name as drawn in its logo, in the text colour around it                                                                                                               | The signed-in header                                                              |
| `AmountText` (`amount-text.tsx`)         | Formatted amount with lined-up digits                                                                                                                                             | Every money value                                                                 |
| `BrandLogo` (`brand-logo.tsx`)           | The brand's mark from `BrandConfig`, beside the app name or a page title                                                                                                          | Sign-in pages, offline page                                                       |
| `InstallButton` (`install-button.tsx`)   | "Install app", or the Add to Home Screen steps in a dialog on iPhone and iPad; hidden once installed                                                                              | Already placed in both layouts                                                    |
| `OfflineBanner` (`offline-banner.tsx`)   | Line across the top while offline                                                                                                                                                 | Already mounted in `AppProviders`                                                 |

Dialogs built from these: Account (`AppMenu`), the side menu in a narrow window (`SideMenuButton`), the account picker
(`src/features/claims/components/account-picker.tsx`), the camera
(`src/features/claims/components/camera-dialog.tsx`), the receipt viewer
(`src/features/claims/components/receipt-gallery.tsx`) and the install steps.

A page is always the same shape: `PageHeader`, then one screen component from
`src/features/`. The signed-in shell (`src/app/(app)/layout.tsx`) is a sticky header, the
side menu beside the page from `lg` up, and a column of at most `max-w-6xl` (`NarrowPage` narrows it); the sign-in and offline pages use a `max-w-md` column.

## Keyboard

Everything works without a mouse ([D15](decisions.md), [D17](decisions.md)).

| Key                               | What it does                                                                                                                                  | Who does it                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Tab, Shift+Tab                    | Move through the controls in page order. After the last comes the first, and the other way round. With a dialog open, the loop is that dialog | Browser, plus `src/lib/keyboard/focus-loop.ts`         |
| Arrow keys, Home, End             | Move between the items of a list or choice group. They stop at the ends                                                                       | `src/lib/keyboard/roving.ts:rovingKeyDown`             |
| Enter, Space                      | Press the focused button, link or checkbox. Space also opens a link that is a list item                                                       | Browser; `rovingKeyDown` for Space on links            |
| Enter in a list's search box      | Takes the first match                                                                                                                         | `SelectionList`                                        |
| Arrow down in a search box        | Moves into the list below                                                                                                                     | `SelectionList`, `AccountPicker`                       |
| Left, Right in the receipt viewer | Previous and next receipt                                                                                                                     | `ReceiptGallery`                                       |
| Esc                               | Closes the open dialog                                                                                                                        | Radix                                                  |
| First Tab on a page               | The skip link "Skip to main content", which jumps to `#main`                                                                                  | `src/app/layout.tsx`; each layout gives `main` that id |

**The focus loop.** `src/components/providers/focus-loop.tsx:FocusLoop` is mounted once in
`AppProviders` and calls `startFocusLoop`. One `keydown` listener serves every screen.

- The scope is the top-most visible element with `role="dialog"` or `role="alertdialog"`,
  else the whole page (`focusScope`).
- A control counts when a person can see and use it (`tabStops`): `tabIndex` not
  negative, not disabled, not inside `inert`, `hidden` or `aria-hidden="true"`, and
  visible. A page that Next keeps mounted but hidden does not count.
- It acts only when Tab would leave the scope (`loopTarget`). Inside the scope the
  browser moves the focus itself.
- It steps back when the key was already handled (Radix does this inside its dialogs) or
  when Alt, Ctrl or Cmd is held, so the browser's own shortcuts still work.
- Not covered: fields inside another company's frame, such as the MSG91 sign-in window.

**Arrow keys.** `rovingKeyDown("vertical" | "horizontal" | "both")` goes on the
container. Each item spreads `ROVING_ITEM` (the `data-roving` attribute). Disabled items
are skipped. Typing fields inside the container keep their own arrow keys. It does not
change the Tab order: every item stays a Tab stop unless the component sets `tabIndex`
itself. Only `ThemePicker` does, as a radio group.

| Direction    | Used by                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `vertical`   | `SelectionList`, `ClaimsList`, `AccountPicker`, the side menu and its company and branch lists |
| `horizontal` | `StatusFilter`                                                                                 |
| `both`       | `ThemePicker`, receipt thumbnails                                                              |

What a new piece must do:

- **A new list.** Rows are real `button`, `Link` or checkbox elements inside `ul` and
  `li`. Put `onKeyDown={rovingKeyDown("vertical")}` on the `ul` and `{...ROVING_ITEM}` on
  each row. Give rows `min-h-touch` and the focus classes
  `focus-visible:outline-2 focus-visible:outline-ring`. If it has a search box, Enter
  takes the first match and Arrow down moves into the list.
- **A new choice group.** For a filter that can be pressed on and off, copy
  `src/features/claims/components/status-filter.tsx`: `role="group"`, an `aria-label`,
  and `aria-pressed` on each button. For one-of-many settings, copy `ThemePicker`:
  `role="radiogroup"`, `role="radio"`, `aria-checked`, `tabIndex` 0 on the checked one
  and -1 on the rest, and choose on focus.
- **A new dialog.** Build it from `Dialog` or `ConfirmDialog`, with a `DialogTitle` and a
  `DialogDescription`, and a test id on `DialogContent`. That is all the focus loop
  needs, because Radix sets the role. Do not add your own trap. Tall content gets a
  `dvh` max height and its own scroll, as the menu does. Mount a body that holds a device
  (camera) or fresh state only while the dialog is open, as `CameraDialog` and
  `AccountPicker` do.

## Accessibility and Responsive

| Rule followed                      | How                                                                                                                                                                 | Example                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Phone first                        | Classes without a prefix are the phone layout; `sm:` adjusts for wider screens, and `lg:` adds the side menu and the second column of the form                      | `PageHeader`, `src/features/claims/components/new-claim-form.tsx` |
| Touch size                         | `min-h-touch` on buttons, fields and rows; `size-touch` on icon-only buttons                                                                                        | 2.75rem from `--touch-target`                                     |
| Safe areas                         | The viewport is `viewportFit: "cover"`. The header pads by the top inset, bottom bars by the bottom inset, and `main` leaves room for the bar on phones             | `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `PageHeader`    |
| Nothing scrolls sideways           | Status choices scroll inside their own row; long text wraps                                                                                                         | `StatusFilter`                                                    |
| Focus is visible                   | A global `:focus-visible` outline in `src/app/globals.css`; shadcn fields add a ring                                                                                | Never remove either                                               |
| Every field has a label            | `Label` with `htmlFor` and an id from `useId`; a search box may hide its label with `sr-only`                                                                       | `PeriodFilter`, `SelectionList`                                   |
| Icon-only buttons have a name      | `aria-label` from `messages`; the icon is `aria-hidden`                                                                                                             | Refresh, copy email, remove item                                  |
| Errors are announced               | `FieldError` with `aria-invalid` and `aria-describedby`; `role="alert"` for errors, `role="status"` for loading and offline notes                                   | `LineItemsField`, `ErrorState`, `LoadingState`                    |
| Colour is never the only signal    | Badges and the chart legend say the status in words                                                                                                                 | `ClaimProgress`, `SpendingChart`                                  |
| Real elements                      | `ul` and `li` for lists, `dl` for details, `fieldset` and `legend` for field groups, the browser's own select and date field                                        | `ClaimDetails`, `ReceiptsField`                                   |
| A link that leaves the app says so | Hidden text "(opens in a new tab)"                                                                                                                                  | Menu, "Schedule a meeting"                                        |
| Test ids                           | Every control and every shared block has a `data-testid` from `src/constants/test-ids.ts:TEST_IDS`. Families are functions, such as `TEST_IDS.claimsFilter(filter)` | Tests and agents find elements by these, not by text              |

> [!WARNING]
> A few small buttons are below the touch size today: the clear-search button in
> `SelectionList` (`size-9`), the remove button on a receipt preview (`size-8`) and the
> close button of `Dialog` (`icon-sm`). New controls should not follow them.

Not checked yet: a real iPhone and Lighthouse ([D15](decisions.md)).

## Voice & Copy

All text a person reads lives in `src/messages/en.ts:en`, grouped by screen. Components
import `messages` from `src/messages/index.ts` and never hold a string of their own.

```tsx
import { formatMessage, messages } from "@/messages";

const text = messages.newClaim;
<Label htmlFor={id}>{text.paymentMode}</Label>
<p>{formatMessage(text.receiptsHint, { maxFiles, maxSize })}</p>
```

- **Values** go in `{name}` placeholders and are filled by
  `src/messages/index.ts:formatMessage`. A placeholder with no value becomes empty, so a
  missing brand value never shows braces.
- **Text per constant** is a map keyed by the constant, such as `messages.claims.filters`
  or `messages.newClaim.titles`. A new status or type then fails the type check until
  its text exists.
- **One and many** are two keys, chosen in code (`oneReceipt` and `receiptCount`).
- **The brand name** comes from `getBrandConfig()` through `{brandName}`.

> [!WARNING]
> Four messages name "Giddh admin" in plain text (`companies.emptyHint`,
> `branches.emptyHint`, `newClaim.paymentModesEmpty`, `accountPicker.emptyHint`). The
> header of `src/messages/en.ts` says brand values are never typed there. A white-label
> tenant would see the wrong name.

Tone of the existing messages. New text should sound the same:

| Rule                                                                    | Example from `src/messages/en.ts`                                                                                                    |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Sentence case, short, everyday words. Speak to "you"                    | "Pick the company your claims belong to."                                                                                            |
| Every screen has a one-line hint under its title                        | "Pick the company your claims belong to."                                                                                            |
| An error says what happened and what to do next. No codes, no blame     | "Can't reach the server. Check your connection and try again."                                                                       |
| An empty state: the title states the fact, the hint gives the next step | "No company matches" / "Check the spelling or search for another name."                                                              |
| A confirm title is a short question; the body says what will be lost    | "Discard this claim?" / "What you entered will be lost."                                                                             |
| Buttons are verbs, with no full stop                                    | "Send for approval", "Try again", "Upload now"                                                                                       |
| Work in progress ends with an ellipsis character                        | "Sending…", "Loading…"                                                                                                               |
| Fixed words                                                             | "request" for what a person raises (some form messages still say "claim"), "Sign in" to enter, "Log out" to leave, "Mode of payment" |

An error from Giddh is shown in Giddh's own words; see
[18-error-handling.md](18-error-handling.md).
