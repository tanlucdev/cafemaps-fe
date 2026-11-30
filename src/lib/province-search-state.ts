import { DEFAULT_PROVINCE, FORMER_PROVINCES, PROVINCES } from "@/constants/provinces";
import type { CafeFilter, ProvinceScope } from "@/types/cafe";

function parseScope(value: string): ProvinceScope | undefined {
  const [province, former, extra] = value.split(":");
  if (extra !== undefined || !PROVINCES.some(([slug]) => slug === province)) return;
  if (!former) return { province };
  if (FORMER_PROVINCES.some(([slug, , , parent]) => slug === former && parent === province)) {
    return { province, formerProvince: former };
  }
}

export function provinceFiltersFromSearchParams(params: Pick<URLSearchParams, "get">) {
  const province = params.get("province");
  if (province === "all") return { provinceScopes: [] };
  const single = (key: string, formerKey: string) => {
    const slug = params.get(key);
    const former = params.get(formerKey);
    return slug
      ? former
        ? (parseScope(`${slug}:${former}`) ?? parseScope(slug))
        : parseScope(slug)
      : undefined;
  };
  const multi = params.get("areas");
  const requested = multi
    ? multi.split(",").map(parseScope)
    : [single("province", "formerProvince"), single("secondProvince", "secondFormerProvince")];
  const scopes = new Map<string, ProvinceScope>();
  for (const scope of requested) {
    if (scope && (!scopes.has(scope.province) || !scope.formerProvince))
      scopes.set(scope.province, scope);
  }
  return { provinceScopes: scopes.size ? [...scopes.values()] : [{ province: DEFAULT_PROVINCE }] };
}

export function appendProvinceSearchParams(params: URLSearchParams, filter: CafeFilter) {
  const scopes = filter.provinceScopes;
  if (!scopes) return;
  if (scopes.length <= 1) {
    params.set("province", scopes[0]?.province ?? "all");
    if (scopes[0]?.formerProvince) params.set("formerProvince", scopes[0].formerProvince);
    return;
  }
  params.set(
    "areas",
    scopes
      .map(({ province, formerProvince }) =>
        formerProvince ? `${province}:${formerProvince}` : province,
      )
      .join(","),
  );
}
