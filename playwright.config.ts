import { defineConfig, devices } from "@playwright/test";

const baseURL = new URL(process.env.CAFE_E2E_BASE_URL ?? "http://localhost");
if (
  !process.env.CAFE_E2E_BASE_URL ||
  baseURL.protocol !== "http:" ||
  baseURL.hostname !== "localhost" ||
  !baseURL.port
) {
  throw new Error("Run Playwright through yarn test:e2e.");
}

const iphone = process.env.CAFE_E2E_IPHONE === "1";

export default defineConfig({
  testDir: "./tests/e2e/cafe-pass",
  workers: 1,
  grep: iphone ? /@iphone\b/ : undefined,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices[iphone ? "iPhone 13" : "Desktop Chrome"],
    browserName: iphone ? "webkit" : "chromium",
    baseURL: baseURL.origin,
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
});
