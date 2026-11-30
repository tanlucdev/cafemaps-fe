import type { CafeFilter } from "@/types/cafe";
import { AREAS } from "@/types/cafe";
import { formerProvinceCodeForSlug, provinceCodeForSlug } from "@/constants/provinces";
import { districtKey, serializeDistricts } from "@/lib/district-filter";
import { normalizeCafeHoursFilter } from "@/lib/opening-hours";
import { normalizeCafeLocale } from "./mapper";
import {
  EN_PURPOSE_VALUES,
  EN_TAG_VALUES,
  EN_VIBE_VALUES,
  localizeFilterValues,
} from "./filter-normalization";

function provinceCodes(filter?: CafeFilter) {
  return (filter?.provinceScopes ?? [])
    .flatMap(({ province, formerProvince }) => {
      const code = provinceCodeForSlug(province);
      if (!code) return [];
      const formerCode = formerProvinceCodeForSlug(formerProvince, province);
      return [formerCode ? `${code}:${formerCode}` : code];
    })
    .sort();
}

export function buildQuery(filter?: CafeFilter, locale?: string | null): string {
  const params = new URLSearchParams();
  const apiLocale = normalizeCafeLocale(locale);
  params.set("locale", apiLocale);
  const regions = provinceCodes(filter);
  if (regions.length > 1) params.set("provinceScopes", regions.join(","));
  if (regions.length === 1) {
    const [provinceCode, formerProvinceCode] = regions[0].split(":");
    params.set("provinceCode", provinceCode);
    if (formerProvinceCode) params.set("formerProvinceCode", formerProvinceCode);
  }
  if (filter?.search) params.set("search", filter.search);
  if (filter?.chainId) params.set("chainId", filter.chainId);
  const districts = serializeDistricts(filter?.districts, AREAS);
  if (districts) params.set("districts", districts);
  if (filter?.priceRange) params.set("priceRange", filter.priceRange);
  if (filter?.openNow) params.set("openNow", "true");
  const hours = normalizeCafeHoursFilter(filter?.hours);
  if (hours) params.set("hours", hours);
  const vibes = localizeFilterValues(filter?.vibes ?? filter?.vibe, EN_VIBE_VALUES, apiLocale);
  const purposes = localizeFilterValues(
    filter?.purposes ?? filter?.purpose,
    EN_PURPOSE_VALUES,
    apiLocale,
  );
  const tags = localizeFilterValues(filter?.tags, EN_TAG_VALUES, apiLocale);
  if (vibes?.length) params.set("vibes", vibes.join(","));
  if (purposes?.length) params.set("purposes", purposes.join(","));
  if (tags?.length) params.set("tags", tags.join(","));
  if (filter?.sort && filter.sort !== "popular") params.set("sort", filter.sort);
  if (filter?.page !== undefined) params.set("page", String(filter.page));
  if (filter?.limit !== undefined) params.set("limit", String(filter.limit));
  const q = params.toString();
  return q ? `?${q}` : "";
}

export function cafeListQueryKey(filter: CafeFilter, locale: string, authScope = "guest") {
  return [
    "cafes",
    locale,
    authScope,
    provinceCodes(filter).join(","),
    filter.search ?? "",
    filter.chainId ?? "",
    districtKey(filter.districts, AREAS),
    filter.priceRange ?? "",
    filter.openNow ?? false,
    normalizeCafeHoursFilter(filter.hours) ?? "",
    filter.sort ?? "popular",
    filter.page ?? 1,
    filter.limit ?? 9,
    filter.nearMe ?? false,
    filter.lat ?? null,
    filter.lng ?? null,
    filter.radiusKm ?? null,
    [...(filter.vibes ?? [])].sort().join(","),
    [...(filter.purposes ?? [])].sort().join(","),
    [...(filter.tags ?? [])].sort().join(","),
  ] as const;
}
