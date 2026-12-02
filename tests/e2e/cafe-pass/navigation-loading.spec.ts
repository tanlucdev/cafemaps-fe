import { expect, register, test } from "./fixtures";

const mobileNav = "Điều hướng di động";

test("contribution opens from More and shows the prefetched destination skeleton", { tag: "@iphone" }, async ({ page, isMobile }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const prefetched = Promise.withResolvers<void>();
  await page.route((url) => url.pathname === "/vi/contribute" && url.searchParams.has("_rsc"), async (route) => {
    const headers = route.request().headers();
    if (headers["next-router-prefetch"]) {
      const response = await route.fetch();
      await route.fulfill({ response });
      if (response.ok() && headers["next-router-segment-prefetch"] !== "/_tree") prefetched.resolve();
    } else {
      await gate;
      await route.continue();
    }
  });

  try {
    await page.goto("/vi");
    const primary = page.getByRole("navigation", { name: isMobile ? mobileNav : "Primary", exact: true });
    const more = primary.getByRole("button", { name: "Thêm" });
    const contribute = page.getByRole("dialog", { name: "Thêm" }).getByRole("link", { name: "Đóng góp quán", exact: true });
    await expect(page.locator("header").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    await more.click();
    await contribute.evaluate((link: HTMLAnchorElement) => link.target = "_blank");
    const [popup] = await Promise.all([page.waitForEvent("popup"), contribute.click()]);
    await expect(contribute.getByRole("status")).toHaveCount(0);
    await expect(page).toHaveURL("/vi");
    await popup.close();
    await contribute.evaluate((link: HTMLAnchorElement) => link.removeAttribute("target"));

    await prefetched.promise;
    if (isMobile) await contribute.tap();
    else await contribute.press("Enter");
    await expect(page).toHaveURL("/vi/contribute");
    await expect(page.getByRole("status", { name: "Đang tải...", exact: true })).toBeVisible();
    await expect(contribute.getByRole("status")).toHaveCount(0);
    release();
    await expect(page.getByRole("heading", { name: "Bạn muốn đóng góp theo cách nào?" })).toBeVisible();
    await more.click();
    await expect(contribute).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await page.goBack();
    await expect(contribute.getByRole("status")).toHaveCount(0);
  } finally {
    release();
  }
});

test("cold contribution shows a skeleton before URL commit without prefetch", { tag: "@iphone" }, async ({ page, isMobile }) => {
  const gate = Promise.withResolvers<void>();
  await page.route((url) => url.pathname === "/vi/contribute" && url.searchParams.has("_rsc"), async (route) => {
    if (route.request().headers()["next-router-prefetch"]) return route.abort();
    await gate.promise;
    await route.continue().catch(() => {});
  });

  try {
    await page.goto("/vi");
    const nav = page.getByRole("navigation", { name: isMobile ? mobileNav : "Primary", exact: true });
    const contribute = page.getByRole("dialog", { name: "Thêm" }).getByRole("link", { name: "Đóng góp quán", exact: true });
    const skeleton = page.getByRole("status", { name: "Đang tải...", exact: true });
    await expect(page.locator("header").getByRole("link", { name: "Đăng nhập" })).toBeVisible();
    await nav.getByRole("button", { name: "Thêm" }).click();

    await contribute.evaluate((link: HTMLAnchorElement) => link.click());
    await expect(skeleton).toBeVisible();
    await expect(page).toHaveURL("/vi");
    await expect(contribute.getByRole("status")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Tìm quán phù hợp hôm nay" })).toBeHidden();

    await nav.getByRole("link", { name: "Đã lưu", exact: true }).click();
    await expect(page).toHaveURL("/vi/saved");
    await expect(page.locator("[data-contribute-pending]")).toHaveCount(0);
    gate.resolve();
    await page.goBack();
    await expect(page).toHaveURL("/vi");
    await expect(page.locator("[data-contribute-pending]")).toHaveCount(0);
  } finally {
    gate.resolve();
  }
});

test("profile opens from the account menu or mobile More without losing pending feedback", { tag: "@iphone" }, async ({ page, isMobile }) => {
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
    const trigger = isMobile ? page.getByRole("navigation", { name: mobileNav }).getByRole("button", { name: "Thêm" }) : menu;
    await trigger.click();
    const area = isMobile ? page.getByRole("dialog", { name: "Thêm" }) : page.locator("header");
    const profile = area.getByRole("link", { name: "Cá nhân", exact: true });
    if (isMobile) await profile.tap();
    else await profile.click();
    await expect(profile.getByRole("status")).toHaveText("Đang tải...");
    await expect(page).toHaveURL("/vi");
    release();
    await expect(page).toHaveURL("/vi/profile");
    await expect(page.getByRole("button", { name: "Sửa hồ sơ" })).toBeVisible();
    await expect(profile).toBeHidden();
    await page.goBack();
    await trigger.click();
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

test("mobile saved tab distinguishes pending from the current route", { tag: "@iphone" }, async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 390, height: 844 });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/en/saved" && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    await page.goto("/en");
    await expect(page.locator("header").getByRole("link", { name: "Login", exact: true })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Mobile navigation" });
    const saved = nav.getByRole("link", { name: "Saved", exact: true });
    if (isMobile) await saved.tap();
    else await saved.press("Enter");
    await expect(saved.getByRole("status")).toHaveText("Loading...");
    await expect(saved).not.toHaveAttribute("aria-current", "page");
    release();
    await expect(page).toHaveURL("/en/saved");
    await expect(saved).toHaveAttribute("aria-current", "page");
    await expect(saved.getByRole("status")).toHaveText("");
    await saved.evaluate((link: HTMLAnchorElement) => {
      const observer = new MutationObserver(() => {
        if (link.querySelector("[data-route-pending]")) link.dataset.unexpectedPending = "true";
      });
      observer.observe(link, { subtree: true, attributes: true, childList: true });
    });
    await saved.press("Enter");
    await page.waitForTimeout(150);
    await expect(saved).not.toHaveAttribute("data-unexpected-pending");
    await page.goBack();
    await expect(saved).not.toHaveAttribute("aria-current", "page");
    await expect(saved.getByRole("status")).toHaveText("");
  } finally {
    release();
  }
});

test("the language menu shows feedback then switches locale", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/en" && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    await page.goto("/vi");
    const switcher = page.getByRole("button", { name: "Switch language" });
    await switcher.click();
    const english = page.getByRole("link", { name: "English", exact: true });
    await english.press("Enter");
    await expect(english.getByRole("status")).toHaveText("Đang tải...");
    await expect(page).toHaveURL("/vi");
    release();
    await expect(page).toHaveURL("/en");
    await expect(switcher).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("header").getByRole("link", { name: "Login", exact: true })).toBeVisible();
  } finally {
    release();
  }
});
