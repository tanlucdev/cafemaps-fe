import { expect, test } from "@playwright/test";

const slug = "hem-nang-demo";
const path = `/vi/cafe/${slug}`;

test("continuing as guest opens confirmed detail without signing in", async ({ page }) => {
  const expiresAt = new Date(Date.now() + 86_400_000).toISOString();
  const quota = { status: "limited", resetAt: expiresAt, openedCafeIds: [slug], remaining: 9, limit: 10 };
  let detailRequests = 0;
  let openRequests = 0;

  await page.route(`**/api-proxy/cafes/${slug}/detail?*`, async (route) => {
    detailRequests++;
    await route.fulfill({
      json: {
        cafe: {
          id: slug, slug, name: "Hẻm Nắng", address: "12 Hẻm Nắng",
          coverImage: "/image/home-polaroid-2.jpg",
          images: ["/image/home-polaroid-2.jpg", "/image/home-polaroid-1.jpg"],
          menuImages: ["/image/home-polaroid-3.jpg"],
          image_orientations: ["landscape", "landscape"],
        },
        recordOpen: true,
        expiresAt,
      },
    });
  });
  await page.route(`**/api-proxy/cafes/${slug}/detail-open`, async (route) => {
    openRequests++;
    await route.fulfill({ json: { status: "granted", quota } });
  });

  await page.goto(path);
  const invitation = page.getByRole("dialog", { name: "Bạn ơi, đăng ký chỉ mất khoảng 30 giây thôi!" });
  await expect(invitation).toBeVisible();
  await expect.poll(() => detailRequests).toBeGreaterThanOrEqual(1);
  await expect.poll(() => openRequests).toBe(1);
  await expect(page.locator("article.cafe-detail-page").getByRole("button", { name: "Menu", exact: true, includeHidden: true })).toBeAttached();
  await invitation.getByRole("button", { name: "Để sau" }).click();
  const article = page.locator("article.cafe-detail-page");
  await expect(article.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
  await expect(article.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  await expect.poll(() => openRequests).toBe(1);
  await expect.poll(() => detailRequests).toBeGreaterThanOrEqual(1);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(invitation).toBeHidden();
  await article.getByRole("button", { name: /Xem ảnh 1 của Hẻm Nắng/ }).first().click();
  await expect(page.getByRole("dialog", { name: /Ảnh .* của Hẻm Nắng/ })).toBeVisible();
});

test("continuing as guest respects an exhausted quota", async ({ page }) => {
  await page.route(`**/api-proxy/cafes/${slug}/detail?*`, (route) =>
    route.fulfill({ status: 401, json: { message: "DETAIL_GUEST_QUOTA_EXHAUSTED" } }),
  );
  await page.goto(path);
  await expect(page.getByRole("dialog", { name: "Bạn ơi, đăng ký chỉ mất khoảng 30 giây thôi!" })).toBeHidden();
  const limitDialog = page.getByRole("dialog", { name: "Mở thêm quán cùng gói Plus" });
  await expect(limitDialog).toBeVisible();
  await limitDialog.getByRole("button", { name: "Để sau" }).click();
  await expect(page.getByText("Bạn đã dùng hết lượt xem miễn phí tháng này.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
});
