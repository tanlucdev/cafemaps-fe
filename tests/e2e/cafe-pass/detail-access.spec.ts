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
  expect(await quota(page.request)).toMatchObject({ status: "limited", remaining: 10, limit: 10 });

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
  const search = page.getByRole("textbox", { name: "Tìm quán cà phê" });
  await search.fill(cafe!.name);
  await search.press("Enter");
  await expect(page).toHaveURL(/[?&]search=/);
  await expect(page.locator(`a[href="${href}"]:visible`).first()).toBeVisible();

  const response = await page.request.get(href.replace("/vi/cafe/", "/api-proxy/cafes/"));
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ slug: cafe!.slug });
  expect(await quota(page.request)).toMatchObject({ status: "limited", remaining: 10, limit: 10 });
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
});

test("mobile preview and detail render before the write returns, then reopen from memory", { tag: "@iphone" }, async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 390, height: 844 });
  let quotaReads = 0;
  let detailReads = 0;
  let writes = 0;
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.endsWith("/detail-quota")) quotaReads++;
    if (path.endsWith("/detail")) detailReads++;
    if (path.endsWith("/detail-open")) writes++;
  });
  await page.goto("/vi");
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
  expect(quotaReads).toBe(1);
  const card = page.locator('a[href^="/vi/cafe/"]:visible').filter({ has: page.getByRole("heading") }).first();
  const name = await card.getByRole("heading").innerText();
  const path = (await card.getAttribute("href"))!;

  let showDetail!: () => void;
  let finishWrite!: () => void;
  const detailGate = new Promise<void>((resolve) => { showDetail = resolve; });
  const writeGate = new Promise<void>((resolve) => { finishWrite = resolve; });
  await page.route("**/detail?*", async (route) => { await detailGate; await route.continue(); });
  await page.route("**/detail-open", async (route) => {
    const response = await route.fetch();
    await writeGate;
    await route.fulfill({ response });
  });

  try {
    await card.click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
    expect(writes).toBe(0);
    showDetail();
    await expectDetail(page);
    await expect.poll(() => writes).toBe(1);
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(9)) })).toBeVisible();
    const committed = page.waitForResponse((response) => response.url().endsWith("/detail-open"));
    finishWrite();
    expect((await (await committed).json()).status).toBe("granted");
    await page.goBack();
    await card.click();
    await expectDetail(page);
    expect(detailReads).toBe(1);
    expect(writes).toBe(1);
    expect(quotaReads).toBe(1);
  } finally {
    showDetail();
    finishWrite();
  }
});

test("two tabs share the last open and a network retry counts only once", async ({ page, context, cafes }) => {
  await prepareOpens(context.request, cafes.slice(0, 9));
  const other = await context.newPage();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let lostResponse = false;
  await context.route("**/detail-open", async (route) => {
    await gate;
    const response = await route.fetch();
    if ((await response.json()).status === "granted" && !lostResponse) {
      lostResponse = true;
      await route.abort("failed");
    } else {
      await route.fulfill({ response });
    }
  });
  try {
    await Promise.all([page.goto(cafePath(cafes[9])), other.goto(cafePath(cafes[10]))]);
    await Promise.all([expectDetail(page), expectDetail(other)]);
    const answers = [page, other].map((tab) => tab.waitForResponse((response) =>
      response.ok() && response.url().endsWith("/detail-open"),
    ));
    release();
    const statuses = await Promise.all(answers.map(async (answer) => (await (await answer).json()).status));
    expect([...statuses].sort()).toEqual(["granted", "guest-quota-exhausted"]);
    const rejected = [page, other][statuses.indexOf("guest-quota-exhausted")];
    await expect(rejected.getByRole("dialog")).toBeVisible();
    await rejected.getByRole("button", { name: "Để sau" }).click();
    await expect.poll(async () => (await Promise.all([page, other].map((tab) =>
      tab.getByRole("button", { name: "Chia sẻ", exact: true }).count(),
    ))).reduce((total, count) => total + count, 0)).toBe(1);
    expect(await quota(context.request)).toMatchObject({ remaining: 0 });
    for (const tab of [page, other]) {
      await expect(tab.getByRole("link", { name: new RegExp(quotaLabel(0)) })).toBeVisible();
    }
    expect(lostResponse).toBe(true);
  } finally {
    release();
    await other.close();
  }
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
    const recorded = page.waitForResponse((response) => response.url().endsWith("/detail-open"));
    await page.goto(cafePath(cafe));
    await expectDetail(page);
    expect((await (await recorded).json()).status).toBe("granted");
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(9 - index)) })).toBeVisible();
  }
  await page.goto(cafePath(cafes[0]));
  await expectDetail(page);
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(0)) })).toBeVisible();
  await page.reload();
  await expectDetail(page);
  expect(await quota(page.request)).toMatchObject({ status: "limited", remaining: 0, limit: 10 });

  const searchPath = `/vi?search=${encodeURIComponent(cafes[10].name)}`;
  await page.goto(searchPath);
  const locked = page.locator(`a[href="${cafePath(cafes[10])}"][aria-haspopup="dialog"]:visible`).first();
  await locked.click();
  await expect(page).toHaveURL(searchPath);
  const notice = page.getByRole("dialog", { name: "Mở thêm quán cùng gói Plus" });
  await expect(notice.getByRole("link", { name: "Đăng nhập để mua gói Plus" })).toHaveAttribute("href", /checkout%3Dpass/);
  await expect(notice.getByRole("link", { name: "Xem gói Plus" })).toHaveAttribute("href", /pricing.*#pass-plan/);
  await page.keyboard.press("Escape");
  await expect(notice).toBeHidden();
  await page.goto(`/vi?search=${encodeURIComponent(cafes[0].name)}`);
  await expect(page.locator(`a[href="${cafePath(cafes[0])}"]:visible`).first()).toBeVisible();
  await page.goto(cafePath(cafes[10]));
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Đăng nhập để mua gói Plus" }),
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
      await expect(page.getByRole("dialog", { name: "Mở thêm quán cùng gói Plus" })).toBeVisible();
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
      page.getByRole("article").first().locator(":scope > a").filter({ hasText: "Đăng nhập để mở chi tiết" }),
    ).toBeVisible();
    expect(await quota(context.request)).toMatchObject({ status: "login-required" });
  } finally {
    await accountContext.close();
  }
});
