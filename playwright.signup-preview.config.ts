import { defineConfig } from "@playwright/test";

const port = process.env.CAFE_SIGNUP_PREVIEW_PORT ?? "3472";

export default defineConfig({
  testDir: "./tests/e2e/cafe-signup-preview",
  reporter: "list",
  workers: 2,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
