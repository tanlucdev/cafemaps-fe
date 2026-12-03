import { test, expect } from "@playwright/test";

const limited = { status: "limited", remaining: 7, limit: 10, openedCafeIds: [], resetAt: "2099-01-01T00:00:00Z" };
const unlimited = { status: "unlimited", expiresAt: "2099-01-01T00:00:00Z" };
const user = { id: "one", email: "one@example.com", displayName: "One", role: "user", detailPassExpiresAt: "2099-01-01T00:00:00Z" };

for (const width of [320, 390, 1280]) for (const locale of ["vi", "en"]) {
  test(`${width} ${locale}: stable slot through loading, limited, unlimited and account change`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const theme = width === 390 ? "dark" : "light";
    await page.addInitScript((value) => localStorage.setItem("cafe-maps-theme", value), theme);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let quota: typeof limited | typeof unlimited = { ...limited, remaining: 10 };
    await page.route("**/api-proxy/auth/me", async (route) => { await gate; await route.fulfill({ json: user }); });
    await page.route("**/api-proxy/cafes/detail-quota", (route) => route.fulfill({ json: quota }));
    await page.addInitScript((value) => {
      localStorage.setItem("cafe-access-token", "token-one");
      localStorage.setItem("cafe-auth-user", JSON.stringify(value));
    }, user);
    await page.goto(`/${locale}/pricing`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const slot = page.locator('.site-header a[href*="/pricing#pass-plan"]');
    await expect(slot).toHaveAttribute("title", /loading|Đang tải/i);
    const before = (await slot.boundingBox())!.width;
    expect(before).toBe(56);
    release();
    await expect(slot).toContainText("10/10");
    expect(await slot.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await slot.boundingBox())!.width).toBe(before);
    quota = unlimited;
    await page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", { key: "cafe-detail-quota-change", newValue: "paid:1" })));
    await expect(slot).toHaveAttribute("title", /Unlimited|Không giới hạn/);
    expect((await slot.boundingBox())!.width).toBe(before);
    quota = limited;
    await page.evaluate(() => {
      localStorage.setItem("cafe-access-token", "token-two");
      localStorage.setItem("cafe-auth-user", JSON.stringify({ id: "two", email: "two@example.com", role: "user" }));
      window.dispatchEvent(new Event("cafe-auth-change"));
    });
    await expect(slot).toContainText("7/10");
    expect((await slot.boundingBox())!.width).toBe(before);
    console.log(`${width} ${locale}: ${before}px`);
  });
}

test("guest quota failure has a deliberate error state", async ({ page }) => {
  await page.route("**/api-proxy/auth/me", (route) => route.fulfill({ json: null }));
  await page.route("**/api-proxy/cafes/detail-quota", (route) => route.abort());
  await page.goto("/en/pricing", { waitUntil: "domcontentloaded" });
  const slot = page.locator('.site-header a[href*="/pricing#pass-plan"]');
  await expect(slot).toHaveAttribute("title", /Could not load/);
  await expect(slot.locator("svg")).toBeVisible();
  await expect(slot).not.toContainText("—");
});

test("keeps valid quota during failed refetch and ignores a late previous account response", async ({ page }) => {
  await page.route("**/api-proxy/auth/me", (route) => route.fulfill({ json: user }));
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api-proxy/cafes/detail-quota", async (route) => {
    calls++;
    if (calls === 1) return route.fulfill({ json: limited });
    if (calls === 2) return route.abort();
    if (calls === 3) { await gate; return route.fulfill({ json: unlimited }).catch(() => {}); }
    return route.fulfill({ json: { ...limited, remaining: 3 } });
  });
  await page.goto("/en/pricing", { waitUntil: "domcontentloaded" });
  const slot = page.locator('.site-header a[href*="/pricing#pass-plan"]');
  await expect(slot).toContainText("7/10");
  const refresh = () => page.evaluate(() => window.dispatchEvent(new StorageEvent("storage", { key: "cafe-detail-quota-change", newValue: `open:${Date.now()}` })));
  await refresh();
  await expect.poll(() => calls).toBe(2);
  await expect(slot).toContainText("7/10");
  await refresh();
  await expect.poll(() => calls).toBe(3);
  await page.evaluate(() => {
    localStorage.setItem("cafe-access-token", "new-token");
    localStorage.setItem("cafe-auth-user", JSON.stringify({ id: "new", email: "new@example.com", role: "user" }));
    window.dispatchEvent(new Event("cafe-auth-change"));
  });
  await expect(slot).toContainText("3/10");
  release();
  await expect(slot).toContainText("3/10");
});

test("cookie-only session survives navigation and reload", async ({ page, context }) => {
  await context.addCookies([{ name: "cafe-auth-token", value: "mock", url: process.env.CAFE_E2E_BASE_URL ?? "http://localhost:3207" }]);
  await page.route("**/api-proxy/auth/me", (route) => route.fulfill({ json: user }));
  let quotaReads = 0;
  await page.route("**/api-proxy/cafes/detail-quota", (route) => {
    quotaReads++;
    return route.fulfill({ json: unlimited });
  });
  await page.goto("/en/pricing", { waitUntil: "domcontentloaded" });
  const slot = page.locator('.site-header a[href*="/pricing#pass-plan"]');
  await expect(slot).toHaveAttribute("title", "Unlimited");
  await page.locator('.site-header a[aria-label="Cafe Maps"]').click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(slot).toHaveAttribute("title", "Unlimited");
  expect(quotaReads).toBe(1);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(slot).toHaveAttribute("title", "Unlimited");
});
