import { DEFAULT_PROVINCE, FORMER_PROVINCES, PROVINCES } from "@/constants/provinces";
import type { CafeFilter } from "@/types/cafe";

export function provinceFiltersFromSearchParams(searchParams: Pick<URLSearchParams, "get">) {
  const value = searchParams.get("province");
  const province =
    value === "all" ? value : (PROVINCES.find(([slug]) => slug === value)?.[0] ?? DEFAULT_PROVINCE);
  const formerProvince = FORMER_PROVINCES.find(
    ([slug, , , parent]) => slug === searchParams.get("formerProvince") && parent === province,
  )?.[0];
  return { province, formerProvince };
}

export function appendProvinceSearchParams(params: URLSearchParams, filter: CafeFilter) {
  params.set("province", filter.province ?? DEFAULT_PROVINCE);
  if (filter.formerProvince) params.set("formerProvince", filter.formerProvince);
}
