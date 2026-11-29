import {
  cafePath,
  expect,
  expectDetail,
  prepareOpens,
  quota,
  quotaLabel,
  register,
  test,
} from "./fixtures";

test("guest discovery redirects locked page requests and returns after sign-in", async ({ page, request }) => {
  const cards = page.locator('a[href^="/vi/cafe/"]:visible').filter({
    has: page.getByRole("heading", { level: 3 }),
  });
  const lockedCards = page.getByRole("link", { name: "Đăng nhập để xem thêm quán hợp gu" });
  const nextPage = page.getByRole("button", { name: "Trang sau" });

  await page.goto("/vi?sort=rating");
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
  await expect(cards).toHaveCount(9);
  await nextPage.click();
  await expect(cards).toHaveCount(6);
  await expect(lockedCards).toHaveCount(3);
  await expect(nextPage).toHaveAccessibleDescription("Đăng nhập để xem trang này");
  await expect(page.getByText(/Hiển thị 10–15 trong/)).toBeVisible();

  await page.goto("/vi?sort=rating&page=3");
  await expect(cards).toHaveCount(0);
  await expect(lockedCards).toHaveCount(9);
  await expect(lockedCards.first()).toHaveAttribute("href", /\/login\?returnUrl=.*page%3D3/);
  const response = await page.request.get("/api-proxy/cafes?page=3&limit=9");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ data: [], meta: { discovery: { previewTotal: 15 } } });
  expect(await quota(page.request)).toEqual({ status: "limited", remaining: 10, limit: 10 });

  await page.goto("/vi?sort=rating&page=2");
  const expectLoginForPageThree = () =>
    expect(page).toHaveURL((url) =>
      url.pathname.endsWith("/login") && url.searchParams.get("returnUrl") === "/vi?sort=rating&page=3",
    );
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
  await nextPage.click();
  await expectLoginForPageThree();
  await page.goBack();
  await page.getByRole("button", { name: "3", exact: true }).click();
  await expectLoginForPageThree();
  await page.goBack();
  const jump = page.getByRole("textbox", { name: "Đến trang" });
  await jump.fill("3");
  await jump.press("Enter");
  await expectLoginForPageThree();

  const account = await register(request);
  const clientListings: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/api-proxy/cafes") clientListings.push(req.url());
  });
  await page.locator('input[type="email"]').fill(account.email);
  await page.locator('input[autocomplete="current-password"]').fill(account.password);
  await page.locator("form").getByRole("button", { name: "Vào thôi", exact: true }).click();
  await expect(page).toHaveURL("/vi?sort=rating&page=3");
  await expect(page.getByRole("button", { name: "Tài khoản" })).toBeVisible();
  await expect(cards).toHaveCount(9);
  await expect(lockedCards).toHaveCount(0);
  await expect(nextPage).toBeEnabled();
  expect(clientListings).toEqual([]);
});

test("chain pagination previews fifteen branches and recognizes the signed-in session", async ({ page }) => {
  const path = "/vi/chains/playwright-cafe-chain?page=2";
  const cards = page.locator('a[href^="/vi/cafe/"]:visible').filter({
    has: page.getByRole("heading", { level: 3 }),
  });
  const locked = page.getByRole("link", { name: "Đăng nhập để xem thêm quán hợp gu" });

  await page.goto(path);
  await expect(cards).toHaveCount(3);
  await expect(locked).toHaveCount(3);
  await expect(locked.first()).toHaveAttribute("href", /\/login\?returnUrl=.*page%3D2/);

  await register(page.request);
  await page.reload();
  await expect(cards).toHaveCount(6);
  await expect(locked).toHaveCount(0);
});

test("listing, searching and fetching a preview preserve the guest quota", async ({
  page,
  cafes,
}) => {
  await page.goto("/vi");
  const cards = page.locator('a[href^="/vi/cafe/"]:visible');
  await expect(cards.first()).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();

  const href = (await cards.first().getAttribute("href"))!;
  const cafe = cafes.find((item) => cafePath(item) === href);
  expect(cafe).toBeDefined();
  const search = page.getByPlaceholder("Tìm quán cà phê...");
  await search.fill(cafe!.name);
  await search.press("Enter");
  await expect(page).toHaveURL(/[?&]search=/);
  await expect(page.locator(`a[href="${href}"]:visible`).first()).toBeVisible();

  const response = await page.request.get(href.replace("/vi/cafe/", "/api-proxy/cafes/"));
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ slug: cafe!.slug });
  expect(await quota(page.request)).toEqual({ status: "limited", remaining: 10, limit: 10 });
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
});

test("reopening a cafe shows a detail skeleton while access is checked", async ({ page, cafes }) => {
  const cafe = cafes[0];
  await prepareOpens(page.request, [cafe]);
  let releaseAccess!: () => void;
  const accessGate = new Promise<void>((resolve) => { releaseAccess = resolve; });
  await page.route("**/detail-access?*", async (route) => {
    await accessGate;
    await route.continue();
  });

  try {
    await page.goto(cafePath(cafe));
    await expect(page.getByRole("article").getByRole("status")).toHaveText("Đang tải chi tiết…");
    await expect(page.getByRole("heading", { level: 1, name: cafe.name })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Xem tất cả/ })).toHaveCount(0);
  } finally {
    releaseAccess();
  }

  await expectDetail(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await quota(page.request)).toMatchObject({ remaining: 9 });
});

test("missing cafe pages stay out of search results", async ({ request }) => {
  const url = "/vi/cafe/cafe-pass-e2e-missing-slug";
  const crawler = await request.get(url, { headers: { "user-agent": "Googlebot" } });
  expect(crawler.status()).toBe(404);

  const streamed = await request.get(url);
  expect(await streamed.text()).toContain('<meta name="robots" content="noindex"');
});

test("ten guest opens, revisits and reloads, then sign-in prompt", async ({ page, cafes }) => {
  for (const [index, cafe] of cafes.slice(0, 10).entries()) {
    await page.goto(cafePath(cafe));
    await expectDetail(page);
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(9 - index)) })).toBeVisible();
  }
  await page.goto(cafePath(cafes[0]));
  await expectDetail(page);
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(0)) })).toBeVisible();
  await page.reload();
  await expectDetail(page);
  expect(await quota(page.request)).toEqual({ status: "limited", remaining: 0, limit: 10 });

  await page.goto(cafePath(cafes[10]));
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Đăng nhập để mua Pass" }),
  ).toBeVisible();
});

test("sign-in merges only the two oldest guest opens and logout requires sign-in again", async ({
  browser,
  context,
  page,
  cafes,
  baseURL,
}) => {
  const accountContext = await browser.newContext({ baseURL });
  try {
    const account = await register(accountContext.request);
    await prepareOpens(accountContext.request, cafes.slice(0, 8));
    await prepareOpens(context.request, cafes.slice(8, 13));
    expect(await quota(accountContext.request)).toMatchObject({ remaining: 2 });
    expect(await quota(context.request)).toMatchObject({ remaining: 5 });

    await page.goto("/vi");
    await page
      .locator(".site-header")
      .getByRole("link", { name: "Đăng nhập", exact: true })
      .click();
    await page.locator('input[type="email"]').fill(account.email);
    await page.locator('input[autocomplete="current-password"]').fill(account.password);
    await page.locator("form").getByRole("button", { name: "Vào thôi", exact: true }).click();
    await expect(page.getByRole("button", { name: "Tài khoản" })).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(0)) })).toBeVisible();

    for (const cafe of cafes.slice(0, 10)) {
      await page.goto(cafePath(cafe));
      await expectDetail(page);
    }
    for (const cafe of cafes.slice(10, 13)) {
      await page.goto(cafePath(cafe));
      await expect(page.getByRole("dialog", { name: "Mở thêm quán cùng Pass" })).toBeVisible();
      await page.getByRole("button", { name: "Để sau" }).click();
      await expect(page.getByRole("heading", { level: 1, name: cafe.name })).toBeVisible();
      await expect(page.getByRole("article").getByRole("button", { name: "Chia sẻ" })).toHaveCount(
        0,
      );
    }

    await page.getByRole("button", { name: "Tài khoản" }).click();
    await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
    await expect(page).toHaveURL("/vi");
    await page.goto(cafePath(cafes[13]));
    await expect(
      page.getByRole("link", { name: "Đăng nhập để mở chi tiết", exact: true }),
    ).toBeVisible();
    expect(await quota(context.request)).toEqual({ status: "login-required" });
  } finally {
    await accountContext.close();
  }
});
