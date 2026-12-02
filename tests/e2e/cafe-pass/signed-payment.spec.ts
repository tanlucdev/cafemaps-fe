import type { APIRequestContext, Page } from "@playwright/test";
import { cafePath, dismissPaymentSuccess, expect, paymentPath, quota, quotaLabel, register, test } from "./fixtures";

const fixture = process.env.CAFE_E2E_PAYOS_FIXTURE;
test.skip(!fixture, "Run with CAFE_E2E_SIGNED_PAYOS=1.");
const popup = (page: Page) => page.getByRole("dialog", { name: "Thank you for choosing Cafe Maps!" });
const plus = (page: Page) => page.locator('.site-header a[title="Unlimited"]');
const statusPath = (orderCode: number) => `${paymentPath}/${orderCode}`;

async function checkout(page: Page, path: string) {
  await page.goto(path);
  const [response] = await Promise.all([
    page.waitForResponse((result) => new URL(result.url()).pathname === paymentPath && result.request().method() === "POST"),
    page.getByRole("dialog").getByRole("button", { name: /Pay VND\s*26,000/ }).click(),
  ]);
  const order = await response.json();
  expect(response.status(), JSON.stringify(order)).toBe(201);
  expect(order).toMatchObject({ status: "pending", mock: false, amount: 26_000 });
  await expect(page.getByRole("img", { name: /PayOS QR code/ })).toBeVisible();
  return order.orderCode as number;
}

async function deliver(request: APIRequestContext, orderCode: number, valid = true) {
  const response = await request.post(`${fixture}/deliver/${orderCode}`, {
    headers: valid ? undefined : { "x-fixture-invalid-signature": "1" },
  });
  expect(response.status(), await response.text()).toBe(valid ? 200 : 400);
}

test("shows one confirmation from the signed PayOS webhook and refreshes the header", async ({ buyer, cafes, page, request }) => {
  expect(buyer.id).toBeTruthy();
  const order = await checkout(page, cafePath(cafes[10], "en"));
  await deliver(request, order, false);
  expect(await (await page.request.get(statusPath(order))).json()).toEqual({ status: "pending" });
  expect(await quota(page.request)).toMatchObject({ status: "limited", remaining: 0 });
  await expect(popup(page)).toHaveCount(0);

  const release = Promise.withResolvers<void>();
  await page.route("**/api-proxy/cafes/detail-quota", async (route) => {
    await release.promise;
    await route.continue();
  });
  try {
    await deliver(request, order);
    expect(await (await page.request.get(statusPath(order))).json()).toEqual({ status: "paid" });
    await expect(popup(page)).toHaveAccessibleDescription("Payment successful");
    await expect(popup(page).getByText("You can now view café details without limits.")).toHaveCount(0);
    await expect(page.getByRole("img", { name: /PayOS QR code/ })).toHaveCount(0);
    await expect(plus(page)).toHaveCount(0);
  } finally {
    release.resolve();
  }
  await expect(plus(page)).toBeVisible();
  await expect(popup(page).getByRole("status")).toHaveText("You can now view café details without limits.");
  await dismissPaymentSuccess(page);

  const entitlement = await quota(page.request);
  await deliver(request, order);
  expect(await quota(page.request)).toEqual(entitlement);
  await expect(popup(page)).toHaveCount(0);
  await page.reload();
  await expect(plus(page)).toBeVisible();
  await expect(popup(page)).toHaveCount(0);
});

test("shows the popup on another page after closing the QR", async ({ buyer, cafes, page, request }) => {
  expect(buyer.id).toBeTruthy();
  const order = await checkout(page, cafePath(cafes[10], "en"));
  await page.getByRole("dialog").getByRole("button", { name: "Maybe later" }).click();
  await page.locator(".site-header").getByRole("link", { name: /^0\/10 opens/ }).click();
  await expect(page).toHaveURL(/\/pricing#pass-plan$/);
  await deliver(request, order);
  await expect(popup(page)).toBeVisible();
  await expect(plus(page)).toBeVisible();
  await expect(page).toHaveURL(/\/pricing#pass-plan$/);
  await dismissPaymentSuccess(page);
});

test("does not surface a paid order from a previous account", async ({ buyer, cafes, page, request }) => {
  expect(buyer.id).toBeTruthy();
  const next = await register(request);
  const order = await checkout(page, cafePath(cafes[10], "en"));
  await page.getByRole("dialog").getByRole("button", { name: "Maybe later" }).click();
  const header = page.locator(".site-header");
  await header.getByRole("button", { name: "Tài khoản" }).click();
  await header.getByRole("button", { name: "Log out", exact: true }).click();
  await header.getByRole("link", { name: "Login", exact: true }).click();
  await page.locator('input[type="email"]').fill(next.email);
  await page.locator('input[autocomplete="current-password"]').fill(next.password);
  await page.locator("form").getByRole("button", { name: "Let’s go", exact: true }).click();
  const nextQuota = header.getByRole("link", { name: new RegExp(quotaLabel(10)) });
  await expect(nextQuota).toBeVisible();
  await deliver(request, order);
  expect((await page.request.get(statusPath(order))).status()).toBe(404);
  await page.reload();
  await expect(nextQuota).toBeVisible();
  await expect(page.getByRole("dialog", { name: /Thank you for choosing Cafe Maps!|Cảm ơn bạn đã chọn Cafe Maps!/ })).toHaveCount(0);
});

test("a normal reload reads existing Plus access without showing payment success", async ({ buyer, cafes, page, request }) => {
  expect(buyer.id).toBeTruthy();
  const order = await checkout(page, cafePath(cafes[10], "en"));
  const status = `**${statusPath(order)}`;
  await page.route(status, (route) => route.abort());
  await deliver(request, order);
  expect(await quota(page.request)).toMatchObject({ status: "unlimited" });
  await page.reload();
  await expect(plus(page)).toBeVisible();
  await expect(popup(page)).toHaveCount(0);
  await page.unroute(status);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(popup(page)).toHaveCount(0);
});
