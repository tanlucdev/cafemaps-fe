import { expect, test } from "@playwright/test";

const cafe = "/vi/cafe/hem-nang-demo";
const title = "Bạn ơi, đăng ký chỉ mất khoảng 30 giây thôi!";

test("signed-in visitor enters without an invitation", async ({ page }) => {
  const response = await page.request.post("/api-proxy/auth/login", {
    data: { email: "guest@example.test", password: "coffee-demo" },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto(cafe);
  await expect(page.locator("article.cafe-detail-page h1")).toHaveText("Hẻm Nắng");
  await expect(page.getByRole("dialog", { name: title })).toBeHidden();
});
