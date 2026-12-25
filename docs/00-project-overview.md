---
covers:
  - "README.md"
  - "package.json"
  - "src/app/**"
verified_at: adac69e
verified_on: 2026-12-25
---

# 00 Project Overview

## Name

Staff Portal (package name `staff-portal`). People see it as "Giddh Petty Cash": the
brand name from `src/config/brand.ts:GIDDH_BRAND` put into the app-name text in
`src/messages/en.ts`.

## Summary

A web app, installable as a PWA, where staff of a company that uses Giddh file petty
cash claims (an expense or an income, with receipt photos) for approval. It is the web
version of the Giddh Petty Cash mobile app. Approvers do not use this app; they approve
or reject in the Giddh panel ([discovery.md](discovery.md), sections 4 and 11).

## Current Phase

V1, built against the mobile app's feature list ([discovery.md](discovery.md),
section 1) except Google sign-in and the chat item of the menu, which are not built
([D13](decisions.md)), and live at one environment that uses the Giddh **test** API
([20-deployment.md](20-deployment.md)). Production use of the Giddh production API has
not started ([D1](decisions.md)). V2 (every voucher type as an approval request) is
designed for and not built: see `src/entries/` and `src/lib/api/entry-requests.ts`.

## Key Features

1. **Sign in with a one-time code:** email or mobile OTP through the MSG91 widget, with a two-factor step when Giddh asks for it.
2. **Company and branch:** choose the company, and the branch when there is more than one, with search.
3. **Claims list:** period and status filters kept in the address, a spending chart, load more, claim details with receipts.
4. **New claim:** expense or income, date, mode of payment, accounts with amounts, up to 5 receipt photos from files or the camera.
5. **Works offline:** saved lists and details open without a connection; a claim written offline waits on the device and uploads later.
6. **Feels like an app:** install button, light, dark and system theme, full keyboard use, remembered filters and half-written claims.

The reasons behind each of these are in [decisions.md](decisions.md) (D12 to D17).
