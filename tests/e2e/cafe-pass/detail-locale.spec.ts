import { cafePath, expect, expectDetail, prepareOpens, quota, test } from "./fixtures";

const menuCafe = "allinb-coffee-roasters-pvc";

const labels = {
  en: {
    loading: "Loading...",
    quota: "10/10 opens for new cafés left this month",
    blocked: "You’ve used your free opens for this month.",
    signIn: "Sign in to get Plus",
    later: "Maybe later",
    invite: "Sign up in about 30 seconds!",
    closePhoto: "Close photo",
    photoFailure: "This photo could not be loaded.",
    reviews: "Reviews",
    reviewLoading: "Loading reviews...",
    similar: "Similar vibe",
    nextMenuPage: "Next menu page",
    closeMenu: "Close",
    region: "Ho Chi Minh City",
    ogLocale: "en_US",
  },
  vi: {
    loading: "Đang tải...",
    quota: "Còn 10/10 lượt mở quán mới tháng này",
    blocked: "Bạn đã dùng hết lượt xem miễn phí tháng này.",
    signIn: "Đăng nhập để mua gói Plus",
    later: "Để sau",
    invite: "Bạn ơi, đăng ký chỉ mất khoảng 30 giây thôi!",
    closePhoto: "Đóng ảnh",
    photoFailure: "Không tải được ảnh này.",
    reviews: "Đánh giá",
    reviewLoading: "Đang tải đánh giá...",
    similar: "Gợi ý cùng vibe",
    nextMenuPage: "Trang menu sau",
    closeMenu: "Đóng",
    region: "TP.HCM",
    ogLocale: "vi_VN",
  },
};

for (const locale of ["en", "vi"] as const) {
  test(`Home and café detail retain ${locale} through a slow open and exhausted quota`, async ({
    cafes, page,
  }) => {
    const copy = labels[locale];
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${locale}$`));
    await expect(page.getByRole("link", { name: new RegExp(copy.quota) })).toBeVisible();

    const card = page.locator(`main a[href^="/${locale}/cafe/"]:visible`)
      .filter({ has: page.getByRole("heading") }).first();
    const path = (await card.getAttribute("href"))!;
    const name = await card.getByRole("heading").innerText();
    const heading = page.getByRole("heading", { level: 1, name, exact: true });
    const warm = page.waitForResponse(`**/api/cafe-preview${path.replace("/cafe/", "/")}`);
    await card.dispatchEvent("touchstart");
    expect(await (await warm).json()).toMatchObject({ name });

    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const apiPath = path.replace(`/${locale}/cafe/`, "/api-proxy/cafes/");
    const detailUrl = (url: URL) => url.pathname === `${apiPath}/detail`;
    const similar = page.waitForResponse((response) => new URL(response.url()).pathname === `${apiPath}/similar`);
    await page.route(detailUrl, async (route) => {
      await gate;
      await route.continue();
    });
    try {
      const read = page.waitForRequest((request) => detailUrl(new URL(request.url())));
      await card.click();
      expect(new URL((await read).url()).searchParams.get("locale")).toBe(locale);
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("status", { name: copy.loading, exact: true })).toBeVisible();
      await expect(heading).toBeHidden();
    } finally {
      release();
    }
    await expectDetail(page);
    await expect(heading).toBeVisible();
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", copy.ogLocale);
    await page.getByRole("dialog", { name: copy.invite }).getByRole("button", { name: copy.later }).click();
    const photo = page.getByRole("button", { name: locale === "en" ? /^View photo \d+ of / : /^Xem ảnh \d+ của / }).first();
    await photo.click();
    const lightbox = page.getByRole("dialog");
    await expect(lightbox.getByRole("status")).toHaveText(copy.photoFailure);
    await lightbox.getByRole("button", { name: copy.closePhoto }).click();
    let loadReviews!: () => void;
    const reviewsGate = new Promise<void>((resolve) => { loadReviews = resolve; });
    await page.route("**/reviews?page=*", async (route) => {
      await reviewsGate;
      await route.continue();
    });
    try {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const response = await similar;
      expect(new URL(response.url()).searchParams.get("locale")).toBe(locale);
      const { data: [{ cafe: related }] } = await response.json();
      const relatedLink = page.locator(`.similar-marquee-group:not([inert]) a[href="${cafePath(related, locale)}"]`);
      await expect(relatedLink.getByRole("heading", { level: 3 })).toHaveText(related.name);
      await expect(page.getByRole("heading", { name: copy.similar, exact: true })).toBeVisible();
      if (locale === "en") {
        await expect(page.getByText("Same vibe: Romantic", { exact: true }).first()).toBeVisible();
      }
      await expect(page.getByRole("heading", { name: copy.reviews, exact: true })).toBeVisible();
      await expect(page.getByText(copy.reviewLoading, { exact: true }).first()).toBeVisible();
    } finally {
      loadReviews();
    }

    const menuPath = `/${locale}/cafe/${menuCafe}`;
    const detailDocument = await page.goto(menuPath);
    expect(await detailDocument!.text()).toContain(`"addressRegion":"${copy.region}"`);
    await expectDetail(page);
    if (locale === "en") {
      await expect(page.locator('meta[name="description"]'))
        .toHaveAttribute("content", "A modern chill corner in the new Japan-town area.");
    }
    await page.getByRole("dialog", { name: copy.invite }).getByRole("button", { name: copy.later }).click();
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await menu.getByRole("button", { name: copy.nextMenuPage }).click();
    await expect(menu.getByRole("img")).toHaveAttribute("alt", locale === "en" ? /, page 2$/ : /, trang 2$/);
    await menu.getByRole("button", { name: copy.closeMenu }).click();

    const unopened = cafes.filter((cafe) => cafePath(cafe, locale) !== path && cafe.slug !== menuCafe);
    const remaining = path === menuPath ? 9 : 8;
    await prepareOpens(page.request, unopened.slice(0, remaining));
    expect(await quota(page.request)).toMatchObject({ remaining: 0 });
    const blocked = unopened[remaining];
    const blockedPath = cafePath(blocked, locale);
    const denied = page.waitForResponse((response) => response.url().includes(`/${blocked.slug}/detail?`));
    await page.goto(blockedPath);
    expect(await (await denied).json()).toMatchObject({ message: "DETAIL_GUEST_QUOTA_EXHAUSTED" });
    const signIn = page.getByRole("dialog").getByRole("link", { name: copy.signIn });
    const login = new URL((await signIn.getAttribute("href"))!, page.url());
    expect(login.pathname).toBe(`/${locale}/login`);
    expect(login.searchParams.get("returnUrl")).toBe(`${blockedPath}?checkout=pass`);
    await page.getByRole("dialog").getByRole("button", { name: copy.later }).click();
    await expect(page.getByText(copy.blocked, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}
