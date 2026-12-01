import { expect, expectDetail, quotaLabel, test } from "./fixtures";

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
    await expect.poll(() => writes).toBe(1);
    await expect(page.getByRole("link", { name: new RegExp(quotaLabel(9)) })).toBeVisible();
    const committed = page.waitForResponse((response) => response.url().endsWith("/detail-open"));
    finishWrite();
    expect((await (await committed).json()).status).toBe("granted");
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
