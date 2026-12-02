import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  expect,
  test as base,
  type APIRequestContext,
  type APIResponse,
  type Page,
} from "@playwright/test";

export { expect };

type Cafe = { slug: string; name: string };
type Quota =
  | { status: "limited"; remaining: number; limit: number }
  | { status: "login-required" | "unlimited" };

export const paymentPath = "/api-proxy/payments/cafe-detail";
export const quotaLabel = (remaining: number) => `Còn ${remaining}/10 lượt mở quán mới tháng này`;
export const cafePath = (cafe: Cafe, locale = "vi") =>
  `/${locale}/cafe/${encodeURIComponent(cafe.slug)}`;

async function checked(response: APIResponse, status = 200) {
  expect(response.status(), `${response.url()}\n${await response.text()}`).toBe(status);
  return response;
}

export async function quota(request: APIRequestContext): Promise<Quota> {
  return (await checked(await request.get("/api-proxy/cafes/detail-quota"))).json();
}

export async function prepareOpens(request: APIRequestContext, cafes: Cafe[]) {
  for (const cafe of cafes) {
    const path = `/api-proxy/cafes/${encodeURIComponent(cafe.slug)}/detail-access`;
    let response = await request.post(path);
    if (response.status() === 428) response = await request.post(path);
    await checked(response);
  }
}

export async function register(request: APIRequestContext) {
  const account = { email: `cafe-e2e-${randomUUID()}@example.test`, password: "local-e2e-only" };
  const response = await checked(
    await request.post("/api-proxy/auth/register", { data: account }),
    201,
  );
  const { user } = await response.json();
  return { ...account, id: user.id as string };
}

export async function expectDetail(page: Page) {
  await expect(
    page.getByRole("article").getByRole("button", { name: /Chia sẻ|^Share$/ }),
  ).toBeVisible();
}

export async function dismissPaymentSuccess(page: Page) {
  const popup = page.getByRole("dialog", { name: /Cảm ơn bạn đã chọn Cafe Maps!|Thank you for choosing Cafe Maps!/ });
  await expect(popup).toHaveAccessibleDescription(/Thanh toán thành công|Payment successful/);
  await popup.getByRole("button", { name: /Tiếp tục|Continue/, exact: true }).click();
  await expect(popup).toBeHidden();
}

export function setMockOrderExpiry(orderCode: number, userId: string, secondsFromNow: number) {
  const url = new URL(process.env.CAFE_E2E_DATABASE_URL ?? "");
  const database = url.pathname.slice(1);
  if (
    (url.protocol !== "postgresql:" && url.protocol !== "postgres:") ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^cafe_pass_e2e_[a-f0-9]{32}$/.test(database) ||
    url.search ||
    url.hash ||
    !Number.isSafeInteger(orderCode) ||
    orderCode <= 0 ||
    !Number.isSafeInteger(secondsFromNow) ||
    !/^[a-f0-9-]{36}$/i.test(userId)
  )
    throw new Error(
      "Expected a mock order owned by this test in a loopback Cafe Maps Plus E2E database.",
    );

  const password = decodeURIComponent(url.password);
  url.password = "";
  const updated = execFileSync(
    "psql",
    [
      "--no-password",
      "--dbname",
      url.href,
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      `UPDATE cafe_detail_payments SET expires_at = now() + interval '${secondsFromNow} seconds'
     WHERE order_code = ${orderCode} AND user_id = '${userId}'
       AND payment_link_id = 'mock:${orderCode}' AND paid_at IS NULL
     RETURNING order_code`,
    ],
    {
      encoding: "utf8",
      env: {
        NODE_ENV: "test",
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        PGPASSWORD: password,
      },
    },
  );
  expect(updated.trim()).toBe(String(orderCode));
}

export const test = base.extend<{ cafes: Cafe[]; buyer: Awaited<ReturnType<typeof register>> }>({
  context: async ({ context, baseURL }, provide) => {
    // Block third-party media and analytics while the browser exercises the local app.
    await context.route(
      (url) => ["http:", "https:"].includes(url.protocol) && url.origin !== baseURL,
      (route) => route.abort(),
    );
    await provide(context);
  },
  cafes: async ({ request }, provide) => {
    const response = await checked(await request.get("/api-proxy/cafes?locale=vi&limit=15"));
    const { data } = (await response.json()) as { data: Cafe[] };
    expect(new Set(data.map(({ slug }) => slug)).size).toBe(15);
    await provide(data);
  },
  buyer: async ({ context, cafes }, provide) => {
    const account = await register(context.request);
    await prepareOpens(context.request, cafes.slice(0, 10));
    expect(await quota(context.request)).toMatchObject({ status: "limited", remaining: 0, limit: 10 });
    await provide(account);
  },
});
