import { expect, test } from "@playwright/test";

import { ROUTES } from "../src/constants/routes";
import { TEST_IDS } from "../src/constants/test-ids";
import { SERVICE_WORKER_URL } from "../src/lib/pwa/config";

test("signed-out visitors land on sign-in", async ({ page }) => {
  await page.goto(ROUTES.pettyCash);
  await expect(page).toHaveURL(new RegExp(`${ROUTES.login}$`));
  await expect(page.getByTestId(TEST_IDS.pageTitle)).toBeVisible();
  await expect(page.getByTestId(TEST_IDS.pageHint)).toBeVisible();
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
  const response = await request.get("/api/auth/session");
  expect(response.status()).toBe(401);
});
