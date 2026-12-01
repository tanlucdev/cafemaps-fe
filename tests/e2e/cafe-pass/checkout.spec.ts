import type { Page, Response } from "@playwright/test";
import { cafePath, expect, expectDetail, expireMockOrder, paymentPath, test } from "./fixtures";

const qrName = "Mã QR mô phỏng";
const later = "Để sau";
const checkoutVi = /Thanh toán 10\.000\s*₫/;
const complete = "Hoàn tất mô phỏng";
const checkoutEn = /Pay VND\s*26,000/;
const dialog = (page: Page) => page.getByRole("dialog");
const isCheckout = (url: string) => new URL(url).pathname === paymentPath;

async function startCheckout(page: Page, name: string | RegExp, hasTouch = false) {
  const button = dialog(page).getByRole("button", { name });
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => isCheckout(response.url()) && response.request().method() === "POST",
    ),
    hasTouch ? button.tap() : button.click(),
  ]);
  return response;
}

async function mockOrder(response: Response, amount: number) {
  expect(response.status(), await response.text()).toBe(201);
  const order = await response.json();
  expect(order).toMatchObject({ status: "pending", mock: true, checkoutUrl: null, amount });
  expect(Number.isSafeInteger(order.orderCode)).toBe(true);
  expect(order.qrImage).toMatch(/^data:image\/png;base64,/);
  return order as { orderCode: number; expiresAt: string; qrImage: string; mock: true };
}

test("resumes the same QR and replaces it after expiry", async ({ buyer, cafes, page }) => {
  await page.clock.install();
  const searchPath = `/vi?search=${encodeURIComponent(cafes[10].name)}`;
  await page.goto(searchPath);
  const locked = page.locator(`a[href="${cafePath(cafes[10])}"][aria-haspopup="dialog"]:visible`).first();
  await expect(page.getByRole("button", { name: "Mua Pass", exact: true })).toHaveCount(0);
  await locked.focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveAccessibleName("Hết lượt mở quán mới");
  await expect(page).toHaveURL(searchPath);
  await dialog(page).getByRole("button", { name: "Đóng" }).click();
  await expect(locked).toBeFocused();
  await page.goto(cafePath(cafes[10]));
  await expect(dialog(page)).toHaveAccessibleName("Mở thêm quán cùng Pass");
  await expect(dialog(page).getByText(/10\.000\s*₫\s*\/ 30 ngày/)).toBeVisible();
  await expect(dialog(page).getByText(/duy trì máy chủ/)).toBeVisible();
  await expect(dialog(page).getByRole("button", { name: later })).toBeVisible();

  const first = await mockOrder(await startCheckout(page, checkoutVi), 10_000);
  const qr = dialog(page).getByRole("img", { name: qrName });
  const timer = dialog(page).getByRole("timer");
  await expect(qr).toHaveAttribute("src", first.qrImage);
  await expect(timer).toHaveText(/hết hạn sau (?:10:00|09:5[0-9])/);
  await page.clock.fastForward(61_000);
  await expect(timer).toHaveText(/hết hạn sau 08:[45][0-9]/);

  await dialog(page).getByRole("button", { name: later }).click();
  await expect(dialog(page)).toBeHidden();
  await page.getByRole("button", { name: checkoutVi }).click();
  await expect(qr).toHaveAttribute("src", first.qrImage);

  await page.reload({ waitUntil: "domcontentloaded" });
  const resumed = await mockOrder(await startCheckout(page, checkoutVi), 10_000);
  expect(resumed.orderCode).toBe(first.orderCode);
  expect(resumed.expiresAt).toBe(first.expiresAt);
  await expect(qr).toBeVisible();

  expireMockOrder(resumed.orderCode, buyer.id);
  const elapsed = Date.parse(resumed.expiresAt) - (await page.evaluate(() => Date.now()));
  await page.clock.fastForward(elapsed + 1000);
  await expect(qr).toBeHidden();
  await expect(dialog(page).getByRole("status")).toHaveText(/Mã QR đã hết hạn/);
  const expired = await page.request.get(`${paymentPath}/${resumed.orderCode}`);
  expect(expired.ok()).toBeTruthy();
  expect(await expired.json()).toEqual({ status: "expired" });
  await page.clock.setSystemTime(Date.now());
  const renewed = await mockOrder(await startCheckout(page, "Tạo mã QR mới"), 10_000);
  expect(renewed.orderCode).not.toBe(first.orderCode);
  await expect(qr).toHaveAttribute("src", renewed.qrImage);
});

test("English checkout charges VND 26,000 and explains a pending order in the other language", async ({
  buyer,
  cafes,
  page,
}) => {
  expect(buyer.id).toBeTruthy();
  await page.goto(cafePath(cafes[10], "en"));
  await expect(dialog(page).getByText("$1 / 30 days", { exact: true })).toBeVisible();
  await expect(dialog(page).getByText(/Pay VND\s*26,000 through your banking app/)).toBeVisible();
  const english = await startCheckout(page, checkoutEn);
  expect(new URL(english.url()).searchParams.get("locale")).toBe("en");
  await mockOrder(english, 26_000);
  await expect(dialog(page).getByRole("img", { name: "Demo QR code" })).toBeVisible();
  await dialog(page).getByRole("button", { name: "Maybe later" }).click();
  await page.getByRole("button", { name: "Switch language" }).click();
  await page.getByRole("button", { name: "Tiếng Việt" }).click();
  await expect(page).toHaveURL(cafePath(cafes[10]));
  const mismatch = await startCheckout(page, checkoutVi);
  expect(mismatch.status()).toBe(409);
  expect(await mismatch.json()).toMatchObject({ message: "CAFE_CHECKOUT_LOCALE_MISMATCH" });
  await expect(dialog(page).getByRole("status")).toHaveText(
    /Hãy đổi lại ngôn ngữ hoặc chờ mã hết hạn/,
  );
});

test("allows retry after a failed checkout request", async ({ buyer, cafes, page }) => {
  expect(buyer.id).toBeTruthy();
  await page.goto(cafePath(cafes[10]));
  await page.route(
    (url) => isCheckout(url.href),
    (route) => route.abort("failed"),
    { times: 1 },
  );
  await dialog(page).getByRole("button", { name: checkoutVi }).click();
  await expect(dialog(page).getByRole("status")).toHaveText(/Chưa tạo được mã QR. Hãy thử lại/);
  await mockOrder(await startCheckout(page, checkoutVi), 10_000);
  await expect(dialog(page).getByRole("img", { name: qrName })).toBeVisible();
});

for (const width of [undefined, 320, 390]) {
  test(
    `mock payment opens details, persists access and fits ${width ? `${width}px` : "desktop"}`,
    { tag: width === 390 ? "@iphone" : [] },
    async ({ buyer, cafes, hasTouch, isMobile, page }) => {
      expect(buyer.id).toBeTruthy();
      if (width && !isMobile) await page.setViewportSize({ width, height: 660 });
      const path = cafePath(cafes[10]);
      await page.goto(path);
      const order = await mockOrder(await startCheckout(page, checkoutVi, hasTouch), 10_000);
      expect(order.mock).toBe(true);

      const qr = dialog(page).getByRole("img", { name: qrName });
      const completeButton = dialog(page).getByRole("button", { name: complete });
      await qr.scrollIntoViewIfNeeded();
      await expect(qr).toBeInViewport({ ratio: 0.95 });
      await dialog(page).getByRole("button", { name: later }).click({ trial: true });
      await completeButton.scrollIntoViewIfNeeded();
      await expect(completeButton).toBeInViewport();
      const [response] = await Promise.all([
        page.waitForResponse(
          (response) =>
            new URL(response.url()).pathname ===
              `${paymentPath}/${order.orderCode}/mock-complete` &&
            response.request().method() === "POST",
        ),
        hasTouch ? completeButton.tap() : completeButton.click(),
      ]);
      expect(response.ok()).toBeTruthy();
      expect(await response.json()).toEqual({ status: "paid" });
      await expect(dialog(page)).toBeHidden();
      await expectDetail(page);
      await expect(page).toHaveURL(path);

      const header = page.locator(".site-header");
      const unlimited = header.getByRole("link", { name: /Không giới hạn/i });
      await expect(unlimited).toHaveAttribute("title", "Không giới hạn");
      await expect(unlimited.locator("svg.lucide-badge-check")).toBeVisible();
      const fits = () =>
        header.evaluate((element) => {
          const leading = element.getBoundingClientRect().left;
          const trailing = element.getBoundingClientRect().right;
          return (
            element.scrollWidth <= element.clientWidth &&
            [...element.querySelectorAll("a, button")].every((control) => {
              const box = control.getBoundingClientRect();
              return box.width === 0 || (box.left >= leading && box.right <= trailing);
            })
          );
        });
      await expect.poll(fits).toBe(true);
      if (width) expect(await page.evaluate(() => window.innerWidth)).toBe(width);
      const quotaRequests: string[] = [];
      page.on("request", (request) => {
        const path = new URL(request.url()).pathname;
        if (path.endsWith("/detail-quota") || path.endsWith("/detail-open")) quotaRequests.push(path);
      });
      await page.reload({ waitUntil: "domcontentloaded" });
      await expectDetail(page);
      await expect(unlimited).toBeVisible();
      await expect(dialog(page)).toBeHidden();
      await page.goto(cafePath(cafes[11]));
      await expectDetail(page);
      expect(quotaRequests).toEqual([]);
    },
  );
}
