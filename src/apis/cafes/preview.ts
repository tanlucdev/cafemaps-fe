import type { Cafe } from "@/types/cafe";
import { READ_REVALIDATE_SECONDS } from "./constants";

export type CafePreview = Pick<Cafe,
  "id" | "slug" | "name" | "address" | "district" | "oneLiner" | "oneLinerEn" |
  "coverImage" | "coverImageCrop" | "openingTime" | "closingTime" | "isPublished"
>;

export function cafePreviewQueryKey(locale: string, slug: string) {
  return ["cafe-preview", locale, slug] as const;
}

export function cafePreviewQueryOptions(locale: string, slug: string) {
  return {
    queryKey: cafePreviewQueryKey(locale, slug),
    staleTime: READ_REVALIDATE_SECONDS * 1000,
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<CafePreview> => {
      const response = await fetch(`/api/cafe-preview/${encodeURIComponent(locale)}/${encodeURIComponent(slug)}`, {
        credentials: "omit",
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw new Error(`Cafe preview unavailable: ${response.status}`);
      return response.json();
    },
  };
}
