---
covers:
  - "*"
verified_at: adac69e
verified_on: 2026-12-25
---

# 01 Product Vision

Sources, in order of weight: the product owner's brief and answers in the working
sessions of 2026-12-19 to 2026-12-25 (recorded in [discovery.md](discovery.md) and
[decisions.md](decisions.md)), then `README.md`. Each line below says which kind of
statement it is. Nothing here was inferred from the code alone.

## Vision Statement

**Approved direction** (`README.md`, owner's brief): staff submit accounting entries for
approval from any browser. V1 brings the Petty Cash mobile app to the web. V2 adds every
voucher type as an approval request.

## Problem

**Approved direction:** petty cash claims could be filed only from the mobile app. The
web app gives the same person the same job in a browser, on a phone or a computer, with
the easiest possible screens.

- **Who it serves:** an employee of a company that uses Giddh, who files expense and
  income claims. The backend shows each person only their own claims
  ([discovery.md](discovery.md), section 4).
- **Who it does not serve:** the approver. Approval happens in the Giddh panel.

> [!TODO]
> Success measures (for example claims filed on the web, install rate) are not written
> anywhere in the repo or the brief. The only stated bar is the definition of done in
> [22-definition-of-done.md](22-definition-of-done.md). Needs the product owner.

## Why Now

> [!TODO]
> Not stated in the brief, `README.md` or the two older docs. Needs the product owner.

## Principles

**Approved direction** (owner's brief; enforced by [docs/AGENTS.md](AGENTS.md)):

1. **Parity first.** V1 holds only what the mobile app already does. V2 is designed for, not built.
2. **Never guess.** No invented API, field, validation, permission or flow. A gap becomes an open question.
3. **The easiest possible screen.** Phone first, one main action per screen, a title and a one-line hint on each.
4. **Usable by everyone.** Keyboard, screen reader, light and dark, WCAG AA.
5. **Nothing is lost.** Filters, drafts and offline work survive a reload and a lost connection.
6. **Safe by default.** Tokens stay in an httpOnly cookie; only the Giddh test API until told otherwise.

## Non-Goals

**Approved direction** ([discovery.md](discovery.md), section 1, "Out of scope"):

- Approving or rejecting a claim.
- Editing or deleting a claim after it is submitted.
- Email and password sign-in, biometrics, Apple sign-in.
- White-label tenants in V1. The app is built ready for them ([D6](decisions.md)) and they come later.
- Calling the Giddh production API ([D1](decisions.md)).

**Changed direction, on record:** taking a photo with the camera was out of scope in the
first brief. The owner asked for it on 2026-12-25, with offline use, themes, the install
button and remembered state ([D15](decisions.md)), and for Tab to stay inside the app
([D17](decisions.md)). These go beyond the mobile app on purpose.

On 2026-12-29 the owner put a wider version live, and on 2026-12-30 asked for it to be the
code in git ([D21](decisions.md)): a side menu, search, sorting and download of the list,
correcting or repeating a claim, and **previews** of later request types (invoice, bill,
proforma, inventory, cash advance and others), each marked "Coming soon".

## Future Direction

**Proposal, not built:** V2 turns the claim into one of many entry types. The shape is
sketched in `src/entries/` and `src/lib/api/entry-requests.ts`. The Giddh endpoints it
needs do not exist yet (Q15 in [discovery.md](discovery.md)). The previews under
`/coming-soon` show how some of it will look, with every field switched off ([D21](decisions.md)).
Do not make them work, or fake those endpoints, before Giddh has the calls.

## How to judge a request

1. Is it in V1 scope or an approved change above? If not, say so and ask before building.
2. Does it need something Giddh does not offer? Describe the needed API in
   [12-api-guidelines.md](12-api-guidelines.md) and add an open question. Do not fake it.
3. Does it break a principle (for example a second main action on a screen, or a token in
   storage)? Explain the conflict and suggest the version that fits.
4. If the owner changes direction, record it here and in [decisions.md](decisions.md) in
   the same change.
