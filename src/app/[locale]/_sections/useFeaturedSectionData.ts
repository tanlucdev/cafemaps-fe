import { useQuery } from "@tanstack/react-query";
import { getCafeDistricts, getCafesWithMeta, getNearbyDiscoveryCafes } from "@/apis/cafes";
import { cafeListQueryKey } from "@/apis/cafes/query";
import { useAuthState } from "@/components/layout/useAuthState";
import type { Cafe, CafeFilter as Filter } from "@/types/cafe";
import type { ServerMeta } from "./featured-section-helpers";

export function useFeaturedSectionData({
  cafes,
  deferData,
  districts,
  filter,
  locale,
  serverFilter,
  serverIsMember = false,
  serverMeta,
}: {
  cafes: Cafe[];
  deferData: boolean;
  districts?: string[];
  filter: Filter;
  locale: string;
  serverFilter?: Filter;
  serverIsMember?: boolean;
  serverMeta?: ServerMeta;
}) {
  const { user, isAuthPending, isLoggedIn } = useAuthState();
  const authScope = user?.id ? `user:${user.id}` : isLoggedIn ? "member" : "guest";
  const queryKey = cafeListQueryKey(filter, locale, authScope);
  const matchesServerFilter =
    JSON.stringify(cafeListQueryKey(filter, locale)) ===
    JSON.stringify(cafeListQueryKey(serverFilter ?? filter, locale));
  const matchesServerAuth = isAuthPending || isLoggedIn === serverIsMember;
  const shouldFetchCafes =
    deferData || (Boolean(serverMeta) && !(matchesServerFilter && matchesServerAuth));
  const districtsQuery = useQuery({
    queryKey: ["cafe-districts", locale],
    queryFn: () => getCafeDistricts(locale),
    enabled: deferData,
    staleTime: 60 * 60 * 1000,
  });
  const cafesQuery = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      if (filter.nearMe && filter.lat != null && filter.lng != null) {
        return getNearbyDiscoveryCafes(filter, locale, { signal });
      }

      return getCafesWithMeta(filter, locale, { signal, fallback: false });
    },
    enabled: shouldFetchCafes,
    staleTime: 30_000,
  });

  return {
    activeCafes: shouldFetchCafes ? (cafesQuery.data?.cafes ?? []) : cafes,
    activeDistricts: deferData ? (districtsQuery.data ?? districts) : districts,
    activeMeta: shouldFetchCafes ? cafesQuery.data?.meta : serverMeta,
    cafesQuery,
    dataError: shouldFetchCafes && cafesQuery.isError,
    shouldFetchCafes,
  };
}
