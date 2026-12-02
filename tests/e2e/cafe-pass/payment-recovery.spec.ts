import type { Page } from "@playwright/test";
import { cafePath, dismissPaymentSuccess, expect, paymentPath, quota, quotaLabel, register, setMockOrderExpiry, test } from "./fixtures";

const statusPath = (orderCode: number) => `${paymentPath}/${orderCode}`;
const plusBadge = (page: Page) => page.locator(".site-header").getByRole("link", { name: /Unlimited café detail access/i });

async function startQr(page: Page, path: string) {
  await page.goto(path);
  const dialog = page.getByRole("dialog");
  const response = page.waitForResponse((response) =>
    new URL(response.url()).pathname === paymentPath && response.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: /Pay VND\s*26,000/ }).click();
  const order = await (await response).json();
  expect(order).toMatchObject({ status: "pending", mock: true, amount: 26_000 });
  await expect(dialog.getByRole("img", { name: "Demo QR code" })).toBeVisible();
  return order as { orderCode: number; expiresAt: string; qrImage: string };
}

async function settle(page: Page, orderCode: number) {
  const response = await page.request.post(`${statusPath(orderCode)}/mock-complete`);
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "paid" });
}

test("resumes the same QR and tracks settlement after a reload during payment", async ({ buyer, cafes, page }) => {
  expect(buyer.id).toBeTruthy();
  const order = await startQr(page, cafePath(cafes[10], "en"));
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Maybe later" }).click();
  await page.getByRole("button", { name: /Pay VND\s*26,000/ }).click();
  await expect(dialog.getByRole("img", { name: "Demo QR code" })).toHaveAttribute("src", order.qrImage);
  const [first, second] = await Promise.all([1, 2].map(() => page.request.post(`${paymentPath}?locale=en`)));
  for (const response of [first, second]) {
    expect(await response.json()).toMatchObject(order);
  }

  await dialog.getByRole("button", { name: "Maybe later" }).click();
  const limited = page.locator(".site-header").getByRole("link", { name: /^0\/10 opens/ });
  await limited.click();
  await expect(page).toHaveURL(/\/pricing#pass-plan$/);
  const checked = page.waitForResponse((response) => new URL(response.url()).pathname === statusPath(order.orderCode));
  await page.reload();
  await expect(limited).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Thank you for choosing Cafe Maps!" })).toHaveCount(0);
  expect(await (await checked).json()).toEqual({ status: "pending" });
  await settle(page, order.orderCode);
  const firstQuota = await quota(page.request);
  await settle(page, order.orderCode);
  expect(await quota(page.request)).toEqual(firstQuota);
  expect(firstQuota.status).toBe("unlimited");
  await dismissPaymentSuccess(page);
  await expect(plusBadge(page)).toBeVisible({ timeout: 6000 });
});

test("refreshes Plus on reconnect after verified status and failed quota reads", async ({ buyer, cafes, page }) => {
  expect(buyer.id).toBeTruthy();
  const order = await startQr(page, cafePath(cafes[10], "en"));
  const dialog = page.getByRole("dialog");
  await page.route("**/api-proxy/cafes/detail-quota", (route) => route.abort("failed"));
  await settle(page, order.orderCode);
  await dismissPaymentSuccess(page);
  await expect(dialog).toHaveAccessibleName("Payment confirmed");
  await expect(dialog.getByRole("img", { name: "Demo QR code" })).toHaveCount(0);
  await expect(dialog).toHaveAccessibleDescription(/Could not update your Plus access/);

  await dialog.getByRole("button", { name: "Maybe later" }).click();
  await page.unroute("**/api-proxy/cafes/detail-quota");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("offline"));
    window.dispatchEvent(new Event("online"));
  });
  await expect(plusBadge(page)).toBeVisible({ timeout: 6000 });
});

test("checks payment promptly when the hidden tab becomes visible", async ({ buyer, cafes, page }) => {
  expect(buyer.id).toBeTruthy();
  const order = await startQr(page, cafePath(cafes[10], "en"));
  const dialog = page.getByRole("dialog");
  await page.route("**/api-proxy/auth/me", (route) => route.abort("failed"));
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await settle(page, order.orderCode);
  await expect(dialog.getByRole("img", { name: "Demo QR code" })).toBeVisible();
  const checked = page.waitForResponse((response) => new URL(response.url()).pathname === statusPath(order.orderCode));
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "visibilityState");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(await (await checked).json()).toEqual({ status: "paid" });
  await dismissPaymentSuccess(page);
  await expect(dialog).toBeHidden();
  await expect(plusBadge(page)).toBeVisible();
});

test("recognizes a late settlement after replacing the expired QR", async ({ buyer, cafes, page }) => {
  await page.clock.install();
  const first = await startQr(page, cafePath(cafes[10], "en"));
  setMockOrderExpiry(first.orderCode, buyer.id, -60);
  const elapsed = Date.parse(first.expiresAt) - (await page.evaluate(() => Date.now()));
  await page.clock.fastForward(elapsed + 1000);
  await page.clock.setSystemTime(Date.now());
  const dialog = page.getByRole("dialog");
  const replacement = page.waitForResponse((response) =>
    new URL(response.url()).pathname === paymentPath && response.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Create a new QR code" }).click();
  const next = await (await replacement).json();
  expect(next.orderCode).not.toBe(first.orderCode);
  await expect(dialog.getByRole("img", { name: "Demo QR code" })).toHaveAttribute("src", next.qrImage);

  // The mock completion route requires an unexpired order. PayOS settlement can arrive after expiry.
  setMockOrderExpiry(first.orderCode, buyer.id, 60);
  await settle(page, first.orderCode);
  expect(await (await page.request.get(statusPath(next.orderCode))).json()).toEqual({ status: "pending" });
  await dismissPaymentSuccess(page);
  await expect(dialog).toBeHidden({ timeout: 6000 });
  await expect(plusBadge(page)).toBeVisible();
});

test("keeps a pending order out of the next account after logout", async ({ buyer, cafes, page, request }) => {
  const next = await register(request);
  const order = await startQr(page, cafePath(cafes[10], "en"));
  await page.getByRole("dialog").getByRole("button", { name: "Maybe later" }).click();
  const header = page.locator(".site-header");
  await header.getByRole("button", { name: "Tài khoản" }).click();
  await header.getByRole("button", { name: "Log out", exact: true }).click();
  await header.getByRole("link", { name: "Login", exact: true }).click();
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  await page.locator('input[type="email"]').fill(next.email);
  await page.locator('input[autocomplete="current-password"]').fill(next.password);
  await page.locator("form").getByRole("button", { name: "Let’s go", exact: true }).click();
  const nextQuota = header.getByRole("link", { name: new RegExp(quotaLabel(10)) });
  await expect(nextQuota).toBeVisible();

  const login = await request.post("/api-proxy/auth/login", { data: { email: buyer.email, password: buyer.password } });
  expect(login.ok()).toBeTruthy();
  const completion = await request.post(`${statusPath(order.orderCode)}/mock-complete`);
  expect(await completion.json()).toEqual({ status: "paid" });
  expect((await page.request.get(statusPath(order.orderCode))).status()).toBe(404);
  await page.reload();
  await expect(nextQuota).toBeVisible();
  expect(requests).not.toContain(statusPath(order.orderCode));
});
