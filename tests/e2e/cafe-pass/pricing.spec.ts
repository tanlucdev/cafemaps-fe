import { cafePath, expect, test } from "./fixtures";

test("lists the free and planned features and both Vietnamese prices", async ({ page }) => {
  await page.goto("/vi/pricing");
  const free = page.getByRole("region", { name: "Miễn phí" });
  await expect(free.getByText("Đánh dấu và xem bản đồ quán đã đi")).toBeVisible();
  const pass = page.getByRole("region", { name: "Cafe Maps Plus" });
  await expect(pass.getByText(/Dự kiến thêm bình chọn/)).toBeVisible();
  await expect(pass.getByText(/10\.000\s*₫/)).toBeVisible();
  await expect(pass.getByText(/19\.000\s*₫/)).toBeVisible();
});

test("shows the English USD price and bank transfer amount", async ({ page }) => {
  await page.goto("/en/pricing");
  const pass = page.getByRole("region", { name: "Cafe Maps Plus" });
  await expect(pass.getByText("$1", { exact: true })).toBeVisible();
  await expect(pass.getByText("/ 30 days", { exact: true })).toBeVisible();
  await expect(pass.getByText(/Pay VND\s*26,000 through your banking app/)).toBeVisible();
});

test("opens the pricing checkout only after the guest selects the Plus CTA", async ({ page }) => {
  await page.goto("/vi/pricing");
  const cta = page.getByRole("button", { name: "Đăng nhập để mua gói Plus" });
  const checkout = page.getByRole("dialog");
  await expect(cta).toBeEnabled();
  await expect(checkout).toHaveCount(0);
  await cta.click();
  await expect(checkout.getByRole("link", { name: "Đăng nhập để mua gói Plus" })).toHaveAttribute("href", "/vi/login");
  await page.keyboard.press("Escape");
  await expect(checkout).toHaveCount(0);
  await expect(cta).toBeFocused();
});

test("returns from pricing to the café that showed the offer", async ({ page, buyer, cafes }) => {
  expect(buyer.id).toBeTruthy();
  const path = cafePath(cafes[10]);
  await page.goto(path);
  await page.getByRole("dialog").getByRole("link", { name: "So sánh các gói" }).click();
  await expect(page).toHaveURL(`/vi/pricing?cafe=${encodeURIComponent(cafes[10].slug)}#pass-plan`);
  await page.getByRole("link", { name: "Quay lại quán đang xem" }).click();
  await expect(page).toHaveURL(path);
  await page.getByRole("dialog").getByRole("button", { name: "Để sau" }).click();
  await expect(page.getByRole("heading", { level: 1, name: cafes[10].name })).toBeVisible();
});
