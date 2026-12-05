import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const file = new URL("../src/app/[locale]/(main)/cafe/[slug]/_components/CafeDetailAccess.tsx", import.meta.url);
const source = await readFile(file, "utf8");
const apiSource = await readFile(new URL("../src/apis/cafes/index.ts", import.meta.url), "utf8");

test("detail access retains one request across Strict Mode remount and retries only a missing grant", () => {
  assert.match(source, /const detailRequests = new Map/);
  assert.match(source, /current\.abortTimer = setTimeout/);
  assert.match(source, /error\.code !== "DETAIL_READ_GRANT_REQUIRED"/);
  assert.equal((source.match(/readQuota\(true\)/g) ?? []).length, 2);
});

test("split media is opt-in and scoped", () => {
  assert.match(apiSource, /NEXT_PUBLIC_CAFE_DETAIL_SPLIT_MEDIA === "true"/);
  assert.match(source, /\["cafe-detail-media", scope, slug, locale\]/);
  assert.match(source, /getCafeDetailMedia\(slug, locale, signal\)/);
});
