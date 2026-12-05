import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.COLLABORATION_BASE_URL ?? "http://localhost:3001";
const browser = await chromium.launch();
try {
  for (const [locale, width] of [["vi", 320], ["en", 1440]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    let payload;
    await page.route("**/api-proxy/feedback", async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "test", status: "new" }) });
    });
    const response = await page.goto(`${base}/${locale}/collaboration`);
    assert.equal(response.status(), 200);
    await page.waitForLoadState("networkidle");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('input[name="email"]').fill("partner@example.com");
    await page.locator('textarea[name="message"]').fill("A collaboration idea");
    await page.locator('#contact button[type="submit"], #contact button:not([type])').click();
    await page.locator('#contact [role="status"]').waitFor();
    assert.equal(payload.type, "other");
    assert.equal(payload.message, "[Collaboration] A collaboration idea");
    assert.equal(payload.contactEmail, "partner@example.com");
    await page.close();
  }
  console.log("Collaboration checks passed");
} finally {
  await browser.close();
}
