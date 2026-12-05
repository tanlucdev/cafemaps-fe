import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const file = new URL("../src/app/[locale]/(main)/cafe/[slug]/_components/CafeDetailAccess.tsx", import.meta.url);
const source = await readFile(file, "utf8");

test("detail access retains one request across Strict Mode remount and retries only a missing grant", () => {
  assert.match(source, /const detailRequests = new Map/);
  assert.match(source, /current\.abortTimer = setTimeout/);
  assert.match(source, /error\.code !== "DETAIL_READ_GRANT_REQUIRED"/);
  assert.equal((source.match(/readQuota\(true\)/g) ?? []).length, 1);
});
