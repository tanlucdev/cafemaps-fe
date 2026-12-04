import { expect, test } from "@playwright/test";

const cafe = "/vi/cafe/hem-nang-demo";
const title = "Bạn ơi, đăng ký chỉ mất khoảng 30 giây thôi!";

for (const kind of ["register", "login"] as const) {
  test(`${kind} returns to the same café`, async ({ page }) => {
    await page.goto(cafe);
    const invite = page.getByRole("dialog", { name: title });
    await expect(invite).toBeVisible();
    await invite.getByRole("link", { name: kind === "register" ? "Tạo tài khoản miễn phí" : "Đăng nhập" }).click();
    await expect(page).toHaveURL(new RegExp(`/${kind}\\?`));
    expect(new URL(page.url()).searchParams.get("returnUrl")).toBe(`${cafe}?signupAction=entry`);
    await page.getByLabel("Email của bạn").fill("guest@example.test");
    await page.locator(`#${kind}-password`).fill("coffee-demo");
    if (kind === "register") await page.locator("#register-confirmPassword").fill("coffee-demo");
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(new RegExp(`${cafe}\\?signupAction=entry$`));
    await expect(page.locator("article.cafe-detail-page h1")).toHaveText("Hẻm Nắng");
    await expect(invite).toBeHidden();
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  });
}

test("guest dismisses the invitation and can use detail media", async ({ page }) => {
  await page.goto(cafe);
  const invite = page.getByRole("dialog", { name: title });
  await expect(invite).toBeVisible();
  await expect(page.locator("article.cafe-detail-page h1")).toHaveText("Hẻm Nắng");
  const before = await page.locator("article.cafe-detail-page h1").boundingBox();
  await invite.getByRole("button", { name: "Để sau" }).click();
  const after = await page.locator("article.cafe-detail-page h1").boundingBox();
  expect(after?.y).toBe(before?.y);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
});

for (const width of [320, 390]) {
  test(`invitation fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto(cafe);
    const invite = page.getByRole("dialog", { name: title });
    await expect(invite).toBeVisible();
    await expect(invite.getByRole("link", { name: "Tạo tài khoản miễn phí" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: `/tmp/cafe-invitation-${test.info().project.name}-${width}.png` });
  });
}

test("registration awaiting email verification retains the return URL for login", async ({ page }) => {
  await page.route("**/api-proxy/auth/register", (route) => route.fulfill({ json: { message: "Verify email" } }));
  await page.goto(cafe);
  await page.getByRole("dialog", { name: title }).getByRole("link", { name: "Tạo tài khoản miễn phí" }).click();
  await page.getByLabel("Email của bạn").fill("guest@example.test");
  await page.locator("#register-password").fill("coffee-demo");
  await page.locator("#register-confirmPassword").fill("coffee-demo");
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator('[role="alert"]')).toBeVisible();
  await page.getByRole("link", { name: "Đăng nhập", exact: true }).first().click();
  expect(new URL(page.url()).searchParams.get("returnUrl")).toBe(`${cafe}?signupAction=entry`);
  await page.getByLabel("Email của bạn").fill("guest@example.test");
  await page.locator("#login-password").fill("coffee-demo");
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(new RegExp(`${cafe}\\?signupAction=entry$`));
});
