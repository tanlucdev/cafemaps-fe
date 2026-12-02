import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { getChainBySlug } from "@/apis/chains";
import { ApiError } from "@/apis/http";
import { getCafesWithMeta } from "@/apis/cafes";
import CafeGrid from "@/components/cafe/CafeGrid";
import { AUTH_COOKIE_KEYS } from "@/constants/auth-keys";
import ChainLoading from "./loading";
import { createLocalizedMetadata } from "@/lib/metadata";

export const revalidate = 300;

const getChain = cache(async (slug: string, locale: string) => {
  try {
    return await getChainBySlug(slug, locale);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const chain = await getChain(slug, locale);
  return createLocalizedMetadata({
    locale,
    pathname: `/chains/${encodeURIComponent(chain.slug)}`,
    title: chain.name,
    description: chain.description ?? chain.descriptionEn ?? undefined,
    image: chain.coverImage ?? undefined,
  });
}

type ChainPageProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string; districts?: string }>;
};

export default function ChainDetailPage(props: ChainPageProps) {
  return <Suspense fallback={<ChainLoading />}><ChainDetail {...props} /></Suspense>;
}

async function ChainDetail({ params, searchParams }: ChainPageProps) {
  const { locale, slug } = await params;
  const query = await searchParams;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = 12;
  const chain = await getChain(slug, locale);
  const accessToken = (await cookies()).get(AUTH_COOKIE_KEYS.accessToken)?.value;
  const data = await getCafesWithMeta(
    {
      chainId: chain.id,
      page,
      limit,
      districts: query.districts ? query.districts.split(",").filter(Boolean) : undefined,
    },
    locale,
    { fallback: false, headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined },
  );
  const t = await getTranslations({ locale, namespace: "chains" });
  const pagination = await getTranslations({ locale, namespace: "pagination" });
  const previewTotal = data.meta.discovery?.previewTotal;
  const maxAccessiblePage = previewTotal === undefined ? Infinity : Math.ceil(previewTotal / limit);
  const pageHref = (target: number) => {
    const params = new URLSearchParams({ page: String(target) });
    if (query.districts) params.set("districts", query.districts);
    const href = `/chains/${encodeURIComponent(chain.slug)}?${params}`;
    return target > maxAccessiblePage
      ? `/login?${new URLSearchParams({ returnUrl: `/${locale}${href}` })}`
      : href;
  };
  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-10">
      <Link href="/chains" className="text-sm font-bold text-[var(--accent)]">
        ← {t("allChains")}
      </Link>
      <header className="mt-8 mb-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)] uppercase">
          {t("branchCount", { count: chain.branchCount })}
        </p>
        <h1 className="mt-2 text-4xl font-black">{chain.name}</h1>
        {(chain.description ?? chain.descriptionEn) && (
          <p className="mt-3 max-w-2xl text-[var(--foreground-muted)]">
            {chain.description ?? chain.descriptionEn}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {chain.districts.map((district) => (
            <Link
              key={district}
              href={`/chains/${slug}?districts=${encodeURIComponent(district)}`}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-sm font-bold"
            >
              {district}
            </Link>
          ))}
        </div>
      </header>
      <CafeGrid
        cafes={data.cafes}
        locale={locale}
        desktopColumns="three"
        mobileCompact
        teaserSlots={data.meta.discovery?.teaserSlots}
      />
      <div className="mt-8 flex justify-center gap-3">
        {page > 1 && (
          <Link
            className="rounded-full border px-4 py-2 font-bold"
            href={pageHref(page - 1)}
          >
            {t("previous")}
          </Link>
        )}
        {page < data.meta.totalPages && (
          <Link
            className="rounded-full bg-[var(--accent)] px-4 py-2 font-bold text-white"
            href={pageHref(page + 1)}
          >
            {page >= maxAccessiblePage ? pagination("signInRequired") : t("next")}
          </Link>
        )}
      </div>
    </main>
  );
}
