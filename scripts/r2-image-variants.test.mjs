import assert from "node:assert/strict";
import test from "node:test";
import { r2ImageUrl } from "../src/lib/cloudinary-image.ts";

test("R2 image variants are opt-in and preserve the original query and fragment", () => {
  const flag = "NEXT_PUBLIC_ENABLE_R2_IMAGE_VARIANTS";
  const before = process.env[flag];
  const original = "https://img.cafemaps.net/cafes/caf%C3%A9.webp?cache=1#photo";

  try {
    delete process.env[flag];
    assert.equal(r2ImageUrl(original, "card"), original);
    process.env[flag] = "true";
    assert.equal(r2ImageUrl(original, "thumb"), original.replace(".webp", ".w160.webp"));
    assert.equal(r2ImageUrl(original, "card"), original.replace(".webp", ".w480.webp"));
    assert.equal(r2ImageUrl(original, "gallery"), original.replace(".webp", ".w960.webp"));
    assert.equal(r2ImageUrl(original, "original"), original);

    for (const url of [
      "https://img.cafemaps.net/cafe.w480.webp",
      "https://img.cafemaps.net/cafe.jpg?name=cafe.webp",
      "https://img.cafemaps.net.example.com/cafe.webp",
      "https://res.cloudinary.com/cafe/image/upload/photo.webp",
      "blob:http://localhost/cafe.webp",
      "data:image/webp;base64,abc",
      "/images/cafe.webp",
    ]) {
      assert.equal(r2ImageUrl(url, "gallery"), url);
    }
  } finally {
    if (before === undefined) delete process.env[flag];
    else process.env[flag] = before;
  }
});
