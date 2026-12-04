import { expect, test } from "@playwright/test";

const slug = "hem-nang-demo";
const privateMedia = /\/demo-media\/(window\.jpg|menu\.svg)/;
const cases = [
  {
    width: 320,
    height: 740,
    locale: "vi",
    theme: "light",
    action: "gallery",
    label: "Xem ảnh 1 của Hẻm Nắng",
    title: "Xem ảnh quán",
    signup: true,
  },
  {
    width: 390,
    height: 844,
    locale: "en",
    theme: "dark",
    action: "menu",
    label: "Menu",
    title: "View the menu",
    signup: false,
  },
  {
    width: 1440,
    height: 1000,
    locale: "vi",
    theme: "dark",
    action: "save",
    label: "Lưu quán",
    title: "Lưu quán",
    signup: true,
  },
] as const;

for (const scenario of cases) {
  const { width, height, locale, theme, action, label, title, signup } = scenario;
  const cafe = `/${locale}/cafe/${slug}`;
  const returnUrl = `${cafe}?signupAction=${action}`;
  const vi = locale === "vi";

  test.describe(`${width}px ${locale} ${theme} ${action}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500 });

    test("public preview, invitation, auth and restored action", async ({
      page,
      request,
      baseURL,
    }, info) => {
      const snapshot = process.env.CAFE_SIGNUP_PREVIEW_SCREENSHOTS
        ? (name: string) =>
            page.screenshot({
              path: `${process.env.CAFE_SIGNUP_PREVIEW_SCREENSHOTS}/${info.project.name}-${width}-${name}.png`,
              animations: "disabled",
            })
        : async () => undefined;
      await page.addInitScript((theme) => localStorage.setItem("cafe-maps-theme", theme), theme);
      await page.route(
        (url) => url.origin !== baseURL,
        (route) => route.abort(),
      );

      const html = await request.get(cafe);
      expect(html.ok()).toBeTruthy();
      const publicDocument = await html.text();
      expect(publicDocument).toContain("Hẻm Nắng");
      expect(publicDocument).not.toMatch(privateMedia);
      const flight = await request.get(cafe, { headers: { RSC: "1" } });
      expect(flight.headers()["content-type"]).toContain("text/x-component");
      expect(await flight.text()).not.toMatch(privateMedia);
      for (const asset of ["window.jpg", "menu.svg"]) {
        expect((await request.get(`/api-proxy/demo-media/${asset}`)).status()).toBe(401);
      }
      expect((await request.get(`/api-proxy/cafes/${slug}/detail`)).status()).toBe(401);

      let releaseSession!: () => void;
      const session = new Promise<void>((resolve) => {
        releaseSession = resolve;
      });
      await page.route(
        "**/api-proxy/auth/me",
        async (route) => {
          await session;
          await route.continue();
        },
        { times: 1 },
      );
      const protectedRequests: string[] = [];
      page.on("request", (request) => {
        if (privateMedia.test(request.url()) || request.url().includes(`/cafes/${slug}/detail`)) {
          protectedRequests.push(request.url());
        }
      });

      await page.goto(cafe);
      const article = page
        .getByRole("article")
        .filter({ has: page.getByRole("heading", { name: "Hẻm Nắng" }) });
      const intent = article.getByRole("button", { name: label, exact: true });
      const heading = page.locator("article.cafe-detail-page h1");
      const dialog = page.getByRole("dialog", { name: title });
      const infoY = () => heading.evaluate((node) => node.getBoundingClientRect().top + scrollY);
      const cover = article.getByRole("button", {
        name: vi ? "Xem ảnh 1 của Hẻm Nắng" : "View photo 1 of Hẻm Nắng",
      });
      await expect(cover.getByRole("img")).toBeVisible();
      await expect(article).toContainText(vi ? "12 Hẻm Nắng" : "12 Hem Nang Alley");
      await expect(article).toContainText("08:00 – 21:30");
      await expect(intent).toBeDisabled();
      await expect(dialog).toBeHidden();
      releaseSession();
      const entry = page.getByRole("dialog", {
        name: vi ? "Đăng nhập để xem thêm về quán" : "Sign in to discover more",
      });
      await expect(entry).toBeVisible();
      for (const name of [vi ? "Tạo tài khoản miễn phí" : "Create a free account", vi ? "Đăng nhập" : "Sign in"]) {
        const href = await entry.getByRole("link", { name }).getAttribute("href");
        expect(new URL(href!, baseURL).searchParams.get("returnUrl")).toBe(`${cafe}?signupAction=entry`);
      }
      await entry.getByRole("button", { name: vi ? "Để sau" : "Later" }).click();
      await expect(entry).toBeHidden();
      await expect(intent).toBeEnabled();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await snapshot("guest");
      const infoBefore = await infoY();
      await intent.scrollIntoViewIfNeeded();
      const scrollBefore = await page.evaluate(() => scrollY);
      expect((await intent.boundingBox())?.height).toBeGreaterThanOrEqual(44);

      async function openInvite() {
        if (width === 320) {
          await intent.focus();
          await page.keyboard.press("Enter");
        } else {
          await intent.click();
        }
        await expect(dialog).toBeVisible();
      }

      await openInvite();
      expect(Math.abs((await infoY()) - infoBefore)).toBeLessThan(1);
      expect(Math.abs((await page.evaluate(() => scrollY)) - scrollBefore)).toBeLessThan(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(protectedRequests).toEqual([]);

      const register = dialog.getByRole("link", {
        name: vi ? "Tạo tài khoản miễn phí" : "Create a free account",
      });
      const login = dialog.getByRole("link", { name: vi ? "Đăng nhập" : "Sign in" });
      for (const [cta, route] of [
        [register, "register"],
        [login, "login"],
      ] as const) {
        const destination = new URL((await cta.getAttribute("href"))!, baseURL);
        expect(destination.pathname).toBe(`/${locale}/${route}`);
        expect(destination.searchParams.get("returnUrl")).toBe(returnUrl);
        expect((await cta.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      }
      if (width === 320) {
        await login.focus();
        await page.keyboard.press("Tab");
        await expect(dialog.getByRole("button", { name: "Để sau" })).toBeFocused();
      }
      await snapshot("invite");
      if (width === 320) await page.keyboard.press("Escape");
      else await dialog.getByRole("button", { name: vi ? "Đóng" : "Close" }).click();
      await expect(dialog).toBeHidden();
      await expect(intent).toBeFocused();
      expect(Math.abs((await page.evaluate(() => scrollY)) - scrollBefore)).toBeLessThan(1);
      await openInvite();
      await (signup ? register : login).click();
      await expect(
        page.getByText(vi ? "Sau khi đăng nhập, bạn sẽ quay lại quán đang xem." : "You’ll return to this café after signing in."),
      ).toBeVisible();
      if (!signup) {
        await page.getByRole("link", { name: "Create an account", exact: true }).click();
        await expect(page).toHaveURL(/\/en\/register\?/);
        await page.getByRole("link", { name: "Sign in", exact: true }).first().click();
        await expect(page).toHaveURL(/\/en\/login\?/);
        expect(new URL(page.url()).searchParams.get("returnUrl")).toBe(returnUrl);
      }
      const form = page.locator("form");
      const kind = signup ? "register" : "login";
      const email = page.getByLabel(vi ? "Email của bạn" : "Your email");
      await expect(email).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await snapshot("auth");
      await email.focus();
      await expect(email).toHaveCSS("border-top-color", "rgb(143, 90, 22)");
      await email.fill("guest@example.test");
      await form.locator(`#${kind}-password`).fill("coffee-demo");
      if (signup) await form.locator("#register-confirmPassword").fill("coffee-demo");
      await form.locator('button[type="submit"]').click();
      await expect(
        form.getByRole("button", { name: vi ? "Đang xử lý..." : "Processing..." }),
      ).toBeDisabled();
      await expect(page).toHaveURL(new URL(returnUrl, baseURL).href);

      if (action === "gallery") {
        const lightbox = page.getByRole("dialog", { name: /Ảnh .* của Hẻm Nắng/ });
        await expect(lightbox).toBeVisible();
        await page.keyboard.press("ArrowRight");
        const protectedPhoto = lightbox.getByRole("img", { name: "Ảnh 2 của Hẻm Nắng" });
        await expect(protectedPhoto).toBeVisible();
        await expect(protectedPhoto).toHaveAttribute("src", /\/demo-media\/window\.jpg/);
        await expect
          .poll(() => protectedPhoto.evaluate((node) => (node as HTMLImageElement).naturalWidth))
          .toBeGreaterThan(0);
        await snapshot("restored-action");
        await lightbox.getByRole("button", { name: "Đóng ảnh" }).click();
        await expect(lightbox).toBeHidden();
      } else if (action === "menu") {
        const dialog = page.getByRole("dialog", { name: "Menu" });
        await expect(dialog.locator(":focus")).toBeVisible();
        await expect(dialog.getByRole("img", { name: "Menu Hẻm Nắng page 1" })).toBeVisible();
        await expect
          .poll(() =>
            dialog.locator("img").evaluate((node) => (node as HTMLImageElement).naturalWidth),
          )
          .toBeGreaterThan(0);
        await snapshot("restored-action");
        await dialog.getByRole("button", { name: "Close" }).click();
        await expect(dialog).toBeHidden();
      } else {
        const dialog = page.getByRole("dialog", { name: "Lưu vào thư mục" });
        await expect(dialog.locator(":focus")).toBeVisible();
        await snapshot("restored-action");
        const saved = await page.request.get("/api-proxy/saved");
        expect(await saved.json()).toEqual([]);
        await dialog.getByRole("button", { name: "Tất cả" }).click();
        await expect(dialog).toBeHidden();
        const result = await page.request.get("/api-proxy/saved");
        expect(await result.json()).toMatchObject([{ cafe: { slug } }]);
      }
      const memberHtml = await page.request.get(returnUrl);
      const memberFlight = await page.request.get(returnUrl, { headers: { RSC: "1" } });
      expect(memberHtml.ok()).toBeTruthy();
      expect(memberFlight.headers()["content-type"]).toContain("text/x-component");
      expect(await memberHtml.text()).not.toMatch(privateMedia);
      expect(await memberFlight.text()).not.toMatch(privateMedia);
      const media = await page.request.get("/api-proxy/demo-media/window.jpg");
      expect(media.status()).toBe(200);
      expect(media.headers()["cache-control"]).toContain("no-store");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect.poll(async () => Math.abs((await infoY()) - infoBefore)).toBeLessThan(1);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await snapshot("returned");
      await page.request.post("/api-proxy/auth/logout");
      await page.reload();
      await expect(entry).toBeVisible();
      await entry.getByRole("button", { name: vi ? "Để sau" : "Later" }).click();
      await expect(intent).toBeEnabled();
      await expect(dialog).toBeHidden();
      expect((await page.request.get("/api-proxy/demo-media/window.jpg")).status()).toBe(401);
    });
  });
}

test("entry invitation returns to the same café after registration", async ({ page, baseURL }) => {
  const cafe = `/vi/cafe/${slug}`;
  const returnUrl = `${cafe}?signupAction=entry`;
  await page.goto(cafe);
  const invite = page.getByRole("dialog", { name: "Đăng nhập để xem thêm về quán" });
  await expect(invite).toBeVisible();
  await invite.getByRole("link", { name: "Tạo tài khoản miễn phí" }).click();
  await page.getByLabel("Email của bạn").fill("guest@example.test");
  await page.locator("#register-password").fill("coffee-demo");
  await page.locator("#register-confirmPassword").fill("coffee-demo");
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(new URL(returnUrl, baseURL).href);
  await expect(page.getByRole("heading", { name: "Hẻm Nắng" })).toBeVisible();
  await expect(invite).toBeHidden();
});
