import "server-only";

import { cache } from "react";
import { READ_REVALIDATE_SECONDS } from "./constants";
import type { CafePreview } from "./preview";
import { getCafeBySlug } from "./queries";

export const getPublicCafePreview = cache(async (locale: string, slug: string): Promise<CafePreview | null> => {
  const cafe = await getCafeBySlug(slug, locale, {
    fallback: false,
    credentials: "omit",
    cache: "force-cache",
    next: { revalidate: READ_REVALIDATE_SECONDS, tags: ["cafes", `cafe:${slug}`] },
  });
  if (!cafe) return null;
  const {
    id, name, slug: cafeSlug, address, district, oneLiner, oneLinerEn, coverImage,
    coverImageCrop, openingTime, closingTime, isPublished,
  } = cafe;
  return {
    id, name, slug: cafeSlug, address, district, oneLiner, oneLinerEn, coverImage,
    coverImageCrop, openingTime, closingTime, isPublished,
  };
});
