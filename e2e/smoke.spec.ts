import { expect, test } from "@playwright/test";

import { ROUTES } from "../src/constants/routes";
import { STORAGE_KEY } from "../src/constants/storage";
import { TEST_IDS } from "../src/constants/test-ids";
import { SERVICE_WORKER_URL } from "../src/lib/pwa/config";

test("signed-out visitors land on sign-in", async ({ page }) => {
  await page.goto(ROUTES.pettyCash);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
  await expect(page.getByTestId(TEST_IDS.pageTitle)).toBeVisible();
  await expect(page.getByTestId(TEST_IDS.pageHint)).toBeVisible();
});

test("sign-in offers email and mobile OTP", async ({ page }) => {
  await page.goto(ROUTES.login);
  await expect(page.getByTestId(TEST_IDS.otpLoginButton)).toBeVisible();
});

test("a stored session opens the app without a server round trip", async ({ page }) => {
  const session = {
    sessionId: "e2e-session",
    expiresAt: "2099-01-01T00:00:00.000Z",
    region: "IN",
    user: { uniqueName: "e2e@example.com", name: "E2E", email: "e2e@example.com" },
  };
  await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
    STORAGE_KEY.session,
    JSON.stringify(session),
  ] as const);
  await page.goto(ROUTES.pettyCash);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.pettyCash}$`));
  await expect(page.getByTestId(TEST_IDS.appHeader)).toBeVisible();
});

test("the code page needs a sign-in in progress", async ({ page }) => {
  await page.goto(ROUTES.verifyOtp);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
});

test("the app is installable", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  const sw = await request.get(SERVICE_WORKER_URL);
  expect(sw.status()).toBe(200);
  expect(sw.headers()["content-type"]).toContain("javascript");
});
