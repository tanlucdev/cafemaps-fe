import type { CafeFilter } from "@/types/cafe";
import { apiFetch } from "@/apis/http";
import { getNearbyCafes } from "./queries";
import { mapApiCafe, type RawCafe } from "./mapper";

export { normalizeCafeLocale } from "./mapper";
export { READ_REVALIDATE_SECONDS } from "./constants";
export { ApiError, isUnauthorizedError } from "@/apis/http";
export { voteCafe, unvoteCafe, getMyCafeVotes } from "./votes";
export { trackCafeView, trackCafeViewOnce, type CafeViewResponse } from "./views";
export { getSimilarCafes } from "@/apis/chains";
export * from "./queries";
export * from "./preview";
export * from "./submissions";
export * from "@/apis/auth";
export * from "@/apis/saved";

type CafeSitemapEntry = { slug: string; district: string | null };

export async function getCafeSitemapEntries() {
  const entries = await apiFetch<unknown>("/cafes/sitemap/entries", {
    next: { revalidate: 3600, tags: ["cafes"] },
  });
  if (
    !Array.isArray(entries) ||
    !entries.every((entry): entry is CafeSitemapEntry =>
      entry != null && typeof entry.slug === "string" &&
      (entry.district === null || typeof entry.district === "string"),
    )
  ) {
    throw new Error("Invalid cafe sitemap response");
  }
  return entries;
}

export async function searchNearbyCafes(search: string, locale: string, filter: CafeFilter, signal?: AbortSignal, limit = 10) {
  const { lat, lng, radiusKm = 2 } = filter;
  if (
    lat == null ||
    lng == null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180 ||
    !Number.isFinite(radiusKm) ||
    radiusKm <= 0
  ) {
    throw new Error("Invalid nearby location");
  }
  const cafes = await getNearbyCafes(lat, lng, radiusKm, locale, { fallback: false, signal }, { ...filter, search: search.trim() });
  return cafes.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)).slice(0, limit);
}

export const cafeDetailQuotaKey = ["cafe-detail-quota"] as const;

export type CafeMonthlyQuota = {
  resetAt: string;
  openedCafeIds: string[];
} & (
  | { status: "limited"; remaining: number; limit: number }
  | { status: "login-required" | "measure" }
);

export type CafeDetailQuota = CafeMonthlyQuota | { status: "unlimited"; expiresAt: string };

export type CafeOpenResult = {
  status: "granted" | "login-required" | "quota-exhausted" | "guest-quota-exhausted";
  quota: CafeDetailQuota;
};

export async function getCafeDetailQuota(signal: AbortSignal): Promise<CafeDetailQuota> {
  const read = () => apiFetch<CafeDetailQuota>("/cafes/detail-quota", { cache: "no-store", signal });
  return navigator.locks?.request("cafe-detail-quota", { signal }, read) ?? read();
}

export async function getCafeDetail(slug: string, locale: string, signal: AbortSignal) {
  const { cafe, ...access } = await apiFetch<{ cafe: RawCafe; recordOpen: boolean; expiresAt: string }>(
    `/cafes/${encodeURIComponent(slug)}/detail?locale=${encodeURIComponent(locale)}${process.env.NEXT_PUBLIC_CAFE_DETAIL_SPLIT_MEDIA === "true" ? "&projection=core" : ""}`,
    { cache: "no-store", signal },
  );
  return { cafe: mapApiCafe(cafe, locale, true), ...access };
}

export async function getCafeDetailMedia(slug: string, locale: string, signal: AbortSignal) {
  const { media } = await apiFetch<{ media: {
    images: string[]; imageOrientations: string[]; imageSourceUsernames: string[];
    experienceUrls: string[]; menuImages: string[]; menuImage: string | null;
  } }>(
    `/cafes/${encodeURIComponent(slug)}/detail/media?locale=${encodeURIComponent(locale)}`,
    { cache: "no-store", signal },
  );
  return media;
}

export function recordCafeDetailOpen(slug: string) {
  return apiFetch<CafeOpenResult>(`/cafes/${encodeURIComponent(slug)}/detail-open`, {
    method: "POST",
    cache: "no-store",
  });
}
