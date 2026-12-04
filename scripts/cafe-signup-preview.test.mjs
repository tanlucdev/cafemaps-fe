import assert from "node:assert/strict";
import test from "node:test";

process.env.NODE_ENV = "development";
process.env.NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW = "1";
const { getCafeSignupReturnUrl } = await import("../src/lib/cafe-signup-preview.ts");

test("signup return URLs retain the chosen café and stay within the local route", () => {
  for (const slug of ["em-co-cafe", "ca-re-cafe"]) {
    const path = `/vi/cafe/${slug}?signupAction=entry`;
    assert.equal(getCafeSignupReturnUrl(path), path);
  }
  for (const path of [
    "https://example.com/vi/cafe/em-co-cafe?signupAction=entry",
    "//example.com/vi/cafe/em-co-cafe?signupAction=entry",
    "/vi/cafe/em-co-cafe?signupAction=entry&redirect=https://example.com",
    "/vi/cafe/em-co-cafe?signupAction=unknown",
  ]) {
    assert.equal(getCafeSignupReturnUrl(path), undefined);
  }
});
