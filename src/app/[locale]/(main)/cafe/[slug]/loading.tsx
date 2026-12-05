"use client";

import { useParams } from "next/navigation";
import CafeDetailLoading from "./_components/CafeDetailLoading";
import CachedCafePreview from "./_components/CafePreview";

export default function Loading() {
  const { locale, slug } = useParams<{ locale: string; slug: string }>();
  if (!locale || !slug) return <CafeDetailLoading />;

  return (
    <article className="mx-auto max-w-[960px] space-y-5 px-4 pt-24 pb-24 sm:px-6 lg:px-10">
      <CachedCafePreview locale={locale} slug={slug} fallback={<CafeDetailLoading />} />
    </article>
  );
}
