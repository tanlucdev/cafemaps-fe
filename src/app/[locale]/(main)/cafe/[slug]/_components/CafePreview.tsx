"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { cafePreviewQueryOptions, type CafePreview } from "@/apis/cafes/preview";
import SmartGallery from "@/components/SmartGallery";

export function CafePreviewContent({ cafe }: { cafe: CafePreview }) {
  return (
    <>
      <h1 className="text-3xl font-black">{cafe.name}</h1>
      {cafe.address && <p className="text-[var(--foreground-muted)]">{cafe.address}</p>}
      {cafe.oneLiner && <p>{cafe.oneLiner}</p>}
      {cafe.coverImage && (
        <SmartGallery images={[cafe.coverImage]} coverImageCrop={cafe.coverImageCrop} cafeName={cafe.name} />
      )}
    </>
  );
}

export default function CachedCafePreview({ locale, slug, fallback }: {
  locale: string;
  slug: string;
  fallback: ReactNode;
}) {
  const { data } = useQuery({ ...cafePreviewQueryOptions(locale, slug), enabled: false });
  return data ? <CafePreviewContent cafe={data} /> : fallback;
}
