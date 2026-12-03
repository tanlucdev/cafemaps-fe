import { expect, expectDetail, quotaLabel, register, test } from "./fixtures";

test("signed-in history updates on Back and appears before chains", async ({ page }) => {
  await register(page.request);
  await page.goto("/vi");
  const history = page.getByRole("region", { name: "Bạn vừa xem" });
  const chains = page.getByRole("region", { name: "Chuỗi cà phê", exact: true });
  await expect(chains).toBeVisible();
  await expect(history).toHaveCount(0);

  const card = page.locator('main a[href^="/vi/cafe/"]:visible')
    .filter({ has: page.getByRole("heading") }).first();
  const href = await card.getAttribute("href");
  const tracked = page.waitForResponse((response) =>
    response.request().method() === "POST" && response.url().endsWith("/view") && response.ok(),
  );
  await card.click();
  await expectDetail(page);
  await tracked;

  await page.goBack();
  await expect(history.locator(`a[href="${href}"]`)).toBeVisible();
  await expect(history.locator("xpath=following-sibling::*[1]")).toHaveAttribute(
    "aria-labelledby",
    "explore-chains-heading",
  );
});

test("Explore confirms a cold cafe click before RSC arrives", async ({ page }) => {
  await page.goto("/vi");
  await expect(page.getByRole("link", { name: new RegExp(quotaLabel(10)) })).toBeVisible();
  const card = page.locator('a[href^="/vi/cafe/"]:visible').filter({ has: page.getByRole("heading") }).first();
  const path = (await card.getAttribute("href"))!;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === path && url.searchParams.has("_rsc"), async (route) => {
    await gate;
    await route.continue();
  });

  try {
    // Use the anchor without hover or focus so intent prefetch never starts.
    await card.evaluate((anchor: HTMLAnchorElement) => anchor.click());
    await expect(card.getByRole("status")).toHaveText("Đang tải...");
    await expect(card.getByText("Đang tải...", { exact: true })).toBeVisible();
    await expect(page).toHaveURL("/vi");
    release();
    await expect(page).toHaveURL(path);
    await expectDetail(page);
    await page.goBack();
    await expect(card.getByRole("status")).toHaveText("");
  } finally {
    release();
  }
});

test("mobile shows a skeleton, renders detail before the write returns, then reopens from memory", { tag: "@iphone" }, async ({ page, isMobile }) => {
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
    await expect.poll(() => detailReads).toBeGreaterThan(0);
    const loading = page.getByRole("status", { name: "Đang tải...", exact: true });
    await expect(loading).toBeVisible();
    await expect(loading).toHaveText("");
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toHaveCount(0);
    expect(writes).toBe(0);
    showDetail();
    await expectDetail(page);
    await expect(loading).toBeHidden();
    await expect(page.getByText("Đang xác nhận lượt xem để mở ảnh…")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Xem ảnh \d+ của/ })).toHaveCount(0);
    await expect.poll(() => writes).toBe(1);
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(9)) })).toBeVisible();
    const committed = page.waitForResponse((response) => response.url().endsWith("/detail-open"));
    finishWrite();
    expect((await (await committed).json()).status).toBe("granted");
    await expect(page.getByText("Đang xác nhận lượt xem để mở ảnh…")).toHaveCount(0);
    // React Strict Mode can abort the first read during a development remount.
    const readsBeforeReopen = detailReads;
    await page.goBack();
    await card.click();
    await expectDetail(page);
    expect(detailReads).toBe(readsBeforeReopen);
    expect(writes).toBe(1);
    expect(quotaReads).toBe(1);
  } finally {
    showDetail();
    finishWrite();
  }
});
