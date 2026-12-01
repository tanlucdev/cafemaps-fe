import assert from "node:assert/strict";
import { chromium } from "playwright";

const home = new URL("/vi", process.env.BASE_URL ?? "http://localhost:3001").href;
const browser = await chromium.launch({ channel: "chrome" });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10_000);
  const vintage = page.getByRole("button", { name: "Vintage", exact: true })
    .and(page.locator("[aria-pressed]"));
  const results = page.getByText(/^\d+ quán được tìm thấy$/);
  const logo = page.getByRole("banner").getByRole("link", { name: "Cafe Maps", exact: true });
  const nav = page.getByRole("navigation", { name: "Primary" });

  await page.goto(home);
  const unfiltered = page.getByText(await results.innerText(), { exact: true });
  await vintage.click();
  await page.waitForURL((url) => url.searchParams.get("vibes") === "vintage");
  await unfiltered.waitFor({ state: "hidden" });
  const filtered = page.getByText(await results.innerText(), { exact: true });

  await logo.click();
  await page.waitForURL(home);
  await unfiltered.waitFor();
  assert.equal(await vintage.getAttribute("aria-pressed"), "false");

  await page.goBack();
  await filtered.waitFor();
  assert.equal(await vintage.getAttribute("aria-pressed"), "true");
  await page.goForward();
  await unfiltered.waitFor();

  await nav.getByRole("link", { name: "Khám phá gu", exact: true }).click();
  await page.waitForURL(`${home}/quiz`);
  await nav.getByRole("link", { name: "Khám phá", exact: true }).click();
  await page.waitForURL(home);
  await unfiltered.waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${home}?vibes=vintage`);
  await filtered.waitFor();
  await logo.click();
  await page.waitForURL(home);
  await unfiltered.waitFor();

  console.log("Explore reset, history and Quiz navigation passed.");
} finally {
  await browser.close();
}
