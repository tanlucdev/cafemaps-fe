import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { ApiError } from "@/apis/http";
import { getPublicCafePreview } from "@/apis/cafes/server-preview";
import type { CafePreview } from "@/apis/cafes/preview";
import { createLocalizedMetadata, getSiteUrl } from "@/lib/metadata";
import { stringifyJsonLd } from "@/lib/json-ld";
import CafeDetailAccess from "./_components/CafeDetailAccess";
import CachedCafePreview, { CafePreviewContent } from "./_components/CafePreview";
import CafeDetailLoading from "./_components/CafeDetailLoading";
import { cafeSignupPreviewEnabled, cafeSignupPreviewHasMenu, cafeSignupPreviewSlug, getCafeSignupAction } from "@/lib/cafe-signup-preview";
import type { Cafe } from "@/types/cafe";

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ checkout?: string | string[]; signupAction?: string | string[] }>;
}

const getCafe = cache(async (slug: string, locale: string) => {
  try {
    return await getPublicCafePreview(locale, slug);
  } catch (error) {
    console.warn("Cafe preview unavailable", {
      slug,
      status: error instanceof ApiError ? error.status : undefined,
    });
    return undefined;
  }
});

export const revalidate = 0;

function getDescription(cafe: CafePreview) {
  return cafe.oneLiner ?? undefined;
}

function getOpenGraphLocale(locale: string) {
  return {
    locale: locale === "vi" ? "vi_VN" : "en_US",
    alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
  };
}

function createCafeJsonLd(
  cafe: CafePreview,
  locale: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: cafe.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: cafe.address,
      addressLocality: cafe.district,
      addressRegion: locale === "en" ? "Ho Chi Minh City" : "TP.HCM",
      addressCountry: "VN",
    },
    ...(cafe.openingTime &&
      cafe.closingTime && {
        openingHours: `${cafe.openingTime.slice(0, 5)}-${cafe.closingTime.slice(0, 5)}`,
      }),
    image: cafe.coverImage ?? undefined,
    url: new URL(`/${locale}/cafe/${encodeURIComponent(cafe.slug)}`, getSiteUrl()).toString(),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const cafe = await getCafe(slug, locale);
  if (cafe === null) notFound();
  if (!cafe) return { robots: { index: false } };

  return {
    ...createLocalizedMetadata({
      locale,
      pathname: `/cafe/${encodeURIComponent(cafe.slug)}`,
      title: cafe.name,
      description: getDescription(cafe),
      image: cafe.coverImage ?? undefined,
      imageAlt: cafe.name,
    }),
    openGraph: {
      title: cafe.name,
      description: getDescription(cafe),
      images: cafe.coverImage
        ? [{ url: cafe.coverImage, width: 1200, height: 630, alt: cafe.name }]
        : [],
      siteName: "Cafe Maps",
      url: `/${locale}/cafe/${encodeURIComponent(cafe.slug)}`,
      ...getOpenGraphLocale(locale),
      type: "website",
    },
  };
}

export default async function CafeDetailPage({ params, searchParams }: PageProps) {
  const [{ locale, slug }, { checkout, signupAction }] = await Promise.all([params, searchParams]);

  const cafe = cafeSignupPreviewEnabled && checkout !== "pass"
    ? await getCafe(slug, locale)
    : null;
  // Only explicit public fields cross the server/client boundary in the demo.
  const publicCafe: Cafe | undefined = cafe ? {
    ...cafe,
    images: [],
    image_orientations: null,
    vibes: [],
    purposes: [],
    tags: [],
    amenities: [],
  } : undefined;

  return (
    <>
      <Suspense fallback={null}>
        <CafeStructuredData slug={slug} locale={locale} />
      </Suspense>
      <CafeDetailAccess
        key={`${locale}:${slug}`}
        slug={slug}
        locale={locale}
        checkout={checkout === "pass"}
        signupPreview={publicCafe ? { cafe: publicCafe, hasMenu: cafeSignupPreviewHasMenu && slug === cafeSignupPreviewSlug, action: getCafeSignupAction(signupAction) } : undefined}
        preview={
          <Suspense fallback={<CachedCafePreview locale={locale} slug={slug} fallback={<CafeDetailLoading />} />}>
            <ServerCafePreview slug={slug} locale={locale} />
          </Suspense>
        }
      />
    </>
  );
}

async function CafeStructuredData({ slug, locale }: { slug: string; locale: string }) {
  const cafe = await getCafe(slug, locale);
  if (!cafe) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: stringifyJsonLd(createCafeJsonLd(cafe, locale)) }}
    />
  );
}

async function ServerCafePreview({ slug, locale }: { slug: string; locale: string }) {
  const cafe = await getCafe(slug, locale);
  if (cafe === null) return null;
  return cafe ? <CafePreviewContent cafe={cafe} /> : (
    <CachedCafePreview locale={locale} slug={slug} fallback={null} />
  );
}
