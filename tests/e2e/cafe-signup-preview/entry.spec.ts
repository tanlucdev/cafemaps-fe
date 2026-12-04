import { expect, test } from "@playwright/test";

const cafe = "/vi/cafe/hem-nang-demo";
const title = "Đăng nhập để xem thêm về quán";

test("entry invitation opens after the cover and respects dismissal", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/image/home-polaroid-2.jpg", async (route) => {
    await gate;
    await route.continue();
  });

  await page.goto(cafe, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
  const invitation = page.getByRole("dialog", { name: title });
  await expect(invitation).toBeHidden();
  release();
  await expect(invitation).toBeVisible();

  const register = invitation.getByRole("link", { name: "Tạo tài khoản miễn phí" });
  await register.focus();
  await page.keyboard.press("Tab");
  await expect(invitation.locator(":focus")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(invitation).toBeHidden();
  await expect(page.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
});

test("cover timeout still displays the invitation", async ({ page }) => {
  await page.route("**/image/home-polaroid-2.jpg", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 7000));
    await route.abort().catch(() => undefined);
  });
  await page.goto(cafe, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: title })).toBeVisible({ timeout: 6500 });
});

test("signed-in visitor enters without the invitation", async ({ page }) => {
  const response = await page.request.post("/api-proxy/auth/login", {
    data: { email: "guest@example.test", password: "coffee-demo" },
  });
  expect(response.ok()).toBeTruthy();

  await page.goto(cafe);
  await expect(page.getByRole("article").getByRole("button", { name: /Chia sẻ/ })).toBeVisible();
  await expect(page.getByRole("dialog", { name: title })).toBeHidden();
});
