import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import type { CafeFilter as Filter } from "@/types/cafe";
import {
  buildSearchParams,
  filterFromSearchParams,
  hasActiveSearchFilters,
  parseDistrictSearch,
  setLastSearchState,
  sortFromSearchParams,
  type SearchSort,
} from "@/lib/search-state";
import { MOBILE_PAGE_SIZE, PAGE_SIZE, type ViewMode } from "../featured-section-helpers";

export function useFeaturedSectionState(locale: string, reduceMotion: boolean | null) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filter = useMemo(() => filterFromSearchParams(searchParams), [searchParams]);
  const sortMode = sortFromSearchParams(searchParams);
  const page = filter.page ?? 1;
  const [canAnimate, setCanAnimate] = useState(false);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [animationType, setAnimationType] = useState<"slide" | "fade">("fade");
  const [searchInput, setSearchInput] = useState(filter.search ?? "");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  function updateUrl(newFilter: Filter, newSort: SearchSort, newPage: number) {
    const params = buildSearchParams(newFilter, newSort, newPage);
    const query = params.toString();
    window.history.pushState(null, "", `?${query}`);
    if (hasActiveSearchFilters(newFilter)) {
      setLastSearchState({
        query: newFilter.search,
        filter: newFilter,
        sort: newSort,
        params: query,
      });
    }
  }

  useEffect(() => {
    setCanAnimate(true);
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncPageSize = () => setPageSize(mediaQuery.matches ? MOBILE_PAGE_SIZE : PAGE_SIZE);

    syncPageSize();
    mediaQuery.addEventListener("change", syncPageSize);
    return () => {
      mediaQuery.removeEventListener("change", syncPageSize);
    };
  }, []);

  useEffect(() => {
    setSearchInput(filter.search ?? "");
    if (searchParams.get("hours") !== "from_7") return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("hours", "open_at_7");
    window.history.replaceState(null, "", `?${nextParams}`);
  }, [filter.search, searchParams]);

  function handleFilterChange(newFilter: Filter) {
    setAnimationType("slide");
    updateUrl(newFilter, sortMode, 1);
    resultsRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  function clampPage(lastPage: number) {
    const params = buildSearchParams(filter, sortMode, lastPage);
    window.history.replaceState(null, "", `?${params}`);
  }

  function handleSearchSubmit() {
    const parsed = parseDistrictSearch(searchInput, locale === "en" ? "en" : "vi");
    handleFilterChange({
      ...filter,
      search: parsed.matched ? parsed.search : searchInput.trim() || undefined,
      districts: parsed.matched ? [parsed.district!] : filter.districts,
    });
  }

  return {
    animationType,
    canAnimate,
    clampPage,
    filter,
    handleFilterChange,
    handlePageChange: (nextPage: number, maxAccessiblePage = Infinity) => {
      if (nextPage > maxAccessiblePage) {
        const params = buildSearchParams(filter, sortMode, nextPage);
        router.push({
          pathname: "/login",
          query: { returnUrl: `${window.location.pathname}?${params}` },
        });
        return;
      }
      setAnimationType("fade");
      updateUrl(filter, sortMode, nextPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    handleSearchSubmit,
    handleSortChange: (nextSort: SearchSort) => {
      updateUrl(filter, nextSort, 1);
      resultsRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    handleViewModeChange: (nextMode: ViewMode) => {
      if (nextMode === viewMode) return;
      setAnimationType("slide");
      setViewMode(nextMode);
    },
    page,
    pageSize,
    resultsRef,
    searchInput,
    searchInputRef,
    setSearchInput,
    sortMode,
    viewMode,
  };
}
