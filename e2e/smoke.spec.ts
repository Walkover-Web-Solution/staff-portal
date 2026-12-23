import { expect, test } from "@playwright/test";

import { API_ROUTES, ROUTES } from "../src/constants/routes";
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

test("the code page needs a sign-in in progress", async ({ page }) => {
  await page.goto(ROUTES.verifyOtp);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
});

test("the BFF rejects a sign-in without a widget token", async ({ request }) => {
  const response = await request.post("/api/auth/otp-login", { data: {} });
  expect(response.status()).toBe(400);
  expect(
    (await request.post("/api/auth/verify-otp", { data: { oneTimePassword: "1234" } })).status(),
  ).toBe(401);
});

test("the app is installable", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  const sw = await request.get(SERVICE_WORKER_URL);
  expect(sw.status()).toBe(200);
  expect(sw.headers()["content-type"]).toContain("javascript");
});

test("the BFF refuses calls without a session", async ({ request }) => {
  const paths = [
    API_ROUTES.session,
    API_ROUTES.companies,
    API_ROUTES.branches,
    API_ROUTES.claims,
    API_ROUTES.financialYears,
  ];
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(401);
});
