import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "./tests/e2e/header", workers: 1, use: { baseURL: process.env.CAFE_E2E_BASE_URL ?? "http://localhost:3207", browserName: "chromium", serviceWorkers: "block" } });
