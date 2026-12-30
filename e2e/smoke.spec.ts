import { expect, test } from "@playwright/test";

import { COOKIE } from "../src/constants/cookies";
import { GOOGLE_SIGN_IN } from "../src/constants/google";
import { API_ROUTES, LOGIN_REASON, ROUTES } from "../src/constants/routes";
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

test("sign-in offers Google when a client id is set", async ({ page }) => {
  // The button needs GOOGLE_CLIENT_ID on the server; CI sets a placeholder.
  test.skip(!test.info().config.metadata.googleSignIn, "GOOGLE_CLIENT_ID is not set");
  await page.goto(ROUTES.login);
  await expect(page.getByTestId(TEST_IDS.googleLoginButton)).toBeVisible();
  await expect(page.getByTestId(TEST_IDS.otpLoginButton)).toBeVisible();
});

test.describe("after a Google sign-in", () => {
  // Requests must reach the stand-ins below, not the service worker.
  test.use({ serviceWorkers: "block" });

  test("sign-in shows the account that was used last, after a reload too", async ({ page }) => {
    test.skip(!test.info().config.metadata.googleSignIn, "GOOGLE_CLIENT_ID is not set");
    const account = { name: "Asha Verma", email: "asha@example.com" };
    // Stand-ins for Google's script and our route: no real account is used.
    await page.route(GOOGLE_SIGN_IN.scriptUrl, (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `window.google = { accounts: { oauth2: { initTokenClient: (options) => ({
          requestAccessToken: () => options.callback({ access_token: "stand-in" }),
        }) } } };`,
      }),
    );
    await page.route(`**${API_ROUTES.googleLogin}`, (route) =>
      route.fulfill({ json: { next: "home", account } }),
    );
    await page.goto(ROUTES.login);
    await page.getByTestId(TEST_IDS.googleLoginButton).click();

    // No session came with the stand-in answer, so the app is back at sign-in.
    const lastAccount = page.getByTestId(TEST_IDS.googleAccountButton);
    await expect(lastAccount).toContainText(account.name);
    await page.reload();
    await expect(lastAccount).toContainText(account.email);
    await expect(page.getByTestId(TEST_IDS.googleUseAnother)).toBeVisible();
    await expect(page.getByTestId(TEST_IDS.googleLoginButton)).toHaveCount(0);
  });
});

test("the code page needs a sign-in in progress", async ({ page }) => {
  await page.goto(ROUTES.verifyOtp);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
});

test("the BFF rejects a sign-in without a widget token", async ({ request }) => {
  const response = await request.post("/api/auth/otp-login", { data: {} });
  expect(response.status()).toBe(400);
  expect((await request.post(API_ROUTES.googleLogin, { data: {} })).status()).toBe(400);
  expect(
    (await request.post("/api/auth/verify-otp", { data: { oneTimePassword: "1234" } })).status(),
  ).toBe(401);
});

test("the app is installable", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  // Signed out, a browser can still fetch every icon: the install prompt and the tab need them.
  const iconPaths = [...manifest.icons.map((icon: { src: string }) => icon.src), "/favicon.ico"];
  for (const iconPath of iconPaths) {
    const icon = await request.get(iconPath, { maxRedirects: 0 });
    expect(icon.status(), iconPath).toBe(200);
    expect(icon.headers()["content-type"], iconPath).toContain("image/");
  }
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
    API_ROUTES.claim("any-claim"),
    API_ROUTES.financialYears,
    API_ROUTES.paymentModes,
    API_ROUTES.accounts,
    API_ROUTES.receiptImage("any-company", "any-file"),
  ];
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(401);
  for (const path of [API_ROUTES.claims, API_ROUTES.receipts]) {
    expect((await request.post(path, { data: {} })).status(), path).toBe(401);
  }
});

test("new claim and claim pages need a sign-in", async ({ page }) => {
  const paths = [
    ROUTES.chooseClaimType,
    ROUTES.newClaim("expense"),
    ROUTES.claim("abc"),
    ROUTES.planned("invoice"),
  ];
  for (const path of paths) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
  }
});

test("a session cookie that is not valid shows no data and goes to sign-in", async ({
  page,
  context,
  baseURL,
}) => {
  // Pages are plain shells now (D15): the check that matters is on the data, in the browser.
  await context.addCookies([{ name: COOKIE.session, value: "not-a-real-session", url: baseURL }]);
  await page.goto(ROUTES.pettyCash);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}\\?reason=${LOGIN_REASON.expired}$`));
  await expect(page.getByTestId(TEST_IDS.claimRow)).toHaveCount(0);
});

test("the theme follows the device, with no flash of the wrong one", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark" });
  const page = await context.newPage();
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as Window & { darkAtLoad?: boolean }).darkAtLoad =
        document.documentElement.classList.contains("dark");
    });
  });
  await page.goto(ROUTES.login);
  expect(await page.evaluate(() => (window as Window & { darkAtLoad?: boolean }).darkAtLoad)).toBe(
    true,
  );
  await context.close();
});

test("Tab goes round inside the app instead of leaving for the browser's buttons", async ({
  page,
}) => {
  await page.goto(ROUTES.login);
  await expect(page.getByTestId(TEST_IDS.otpLoginButton)).toBeVisible();
  const skipLink = page.getByTestId(TEST_IDS.skipLink);
  // Retried until the page has hydrated and the loop is listening.
  await expect(async () => {
    await skipLink.focus();
    await page.keyboard.press("Shift+Tab");
    const landedOn = await page.evaluate(() => document.activeElement?.tagName);
    expect(landedOn).not.toBe("BODY");
    await expect(skipLink).not.toBeFocused({ timeout: 500 });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
});
