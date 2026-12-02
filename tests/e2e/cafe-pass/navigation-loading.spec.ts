import { expect, register, test } from "./fixtures";

test("desktop contribution shows pending only during same-tab navigation", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/vi/contribute" && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    await page.goto("/vi");
    const primary = page.getByRole("navigation", { name: "Primary" });
    const contribute = primary.getByRole("link", { name: "Đóng góp", exact: true });
    await expect(page.locator("header").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    await contribute.evaluate((link: HTMLAnchorElement) => link.target = "_blank");
    const [popup] = await Promise.all([page.waitForEvent("popup"), contribute.click()]);
    await expect(contribute.getByRole("status")).toHaveText("");
    await expect(page).toHaveURL("/vi");
    await popup.close();
    await contribute.evaluate((link: HTMLAnchorElement) => link.removeAttribute("target"));

    await contribute.press("Enter");
    await expect(contribute.getByRole("status")).toHaveText("Đang tải...");
    await expect(contribute).not.toHaveAttribute("aria-current", "page");
    await expect(page).toHaveURL("/vi");
    release();
    await expect(page.getByRole("heading", { name: "Bạn muốn đóng góp theo cách nào?" })).toBeVisible();
    await expect(contribute).toHaveAttribute("aria-current", "page");
    await page.goBack();
    await expect(contribute.getByRole("status")).toHaveText("");
  } finally {
    release();
  }
});

test("profile opens from the account menu or mobile tab without losing pending feedback", { tag: "@iphone" }, async ({ page, isMobile }) => {
  await register(page.request);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/vi/profile" && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    await page.goto("/vi");
    const menu = page.getByRole("button", { name: "Tài khoản" });
    await expect(menu).toBeVisible();
    if (!isMobile) await menu.click();
    const area = isMobile ? page.getByRole("navigation", { name: "Mobile navigation" }) : page.locator("header");
    const profile = area.getByRole("link", { name: "Cá nhân", exact: true });
    if (isMobile) await profile.tap();
    else await profile.click();
    await expect(profile.getByRole("status")).toHaveText("Đang tải...");
    await expect(page).toHaveURL("/vi");
    release();
    await expect(page).toHaveURL("/vi/profile");
    await expect(page.getByRole("button", { name: "Sửa hồ sơ" })).toBeVisible();
    if (!isMobile) await expect(profile).toBeHidden();
    await page.goBack();
    if (!isMobile) await menu.click();
    await expect(profile.getByRole("status")).toHaveText("");
  } finally {
    release();
  }
});

test("the contribution owner link keeps pending until the guest login redirect", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/vi/contribute/owner" && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    await page.goto("/vi/contribute");
    await expect(page.locator("header").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    const owner = page.getByRole("link", { name: /Chủ quán gửi thông tin chi tiết/ });
    await owner.click();
    await expect(owner.getByRole("status")).toHaveText("Đang tải...");
    await expect(page).toHaveURL("/vi/contribute");
    release();
    await expect(page).toHaveURL((url) => url.pathname === "/vi/login" &&
      url.searchParams.get("returnUrl") === "/vi/contribute/owner");
    await page.goBack();
    await expect(owner.getByRole("status")).toHaveText("");
  } finally {
    release();
  }
});
