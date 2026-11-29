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
