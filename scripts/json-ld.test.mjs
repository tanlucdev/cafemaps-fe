import assert from "node:assert/strict";
import { test } from "node:test";
import { stringifyJsonLd } from "../src/lib/json-ld.ts";

test("JSON-LD escapes HTML delimiters while preserving the data", () => {
  const data = { name: "<Café>", address: { streetAddress: "A < B" } };
  const json = stringifyJsonLd(data);
  assert.equal(json.includes("<"), false);
  assert.deepEqual(JSON.parse(json), data);
});
