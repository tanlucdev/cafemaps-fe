import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { ApiError, getCafeBySlug } from "@/apis/cafes";
import { createLocalizedMetadata, getSiteUrl } from "@/lib/metadata";
import { stringifyJsonLd } from "@/lib/json-ld";
import CafeDetailAccess from "./_components/CafeDetailAccess";
import { getSimilarCafes } from "@/apis/chains";
import CafeCard from "@/components/cafe/CafeCard";
import { cafeSignupPreviewEnabled, cafeSignupPreviewHasMenu, cafeSignupPreviewSlug, getCafeSignupAction } from "@/lib/cafe-signup-preview";
import SmartGallery from "@/components/SmartGallery";
import type { Cafe } from "@/types/cafe";

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ checkout?: string | string[]; signupAction?: string | string[] }>;
}

const getCafe = cache(async (slug: string, locale: string) => {
  try {
    return await getCafeBySlug(slug, locale, { fallback: false });
  } catch (error) {
    console.warn("Cafe preview unavailable", {
      slug,
      status: error instanceof ApiError ? error.status : undefined,
    });
    return undefined;
  }
});

export const revalidate = 300;
export const dynamic = "force-dynamic";

function getDescription(cafe: NonNullable<Awaited<ReturnType<typeof getCafeBySlug>>>) {
  return cafe.oneLiner ?? undefined;
}

function getOpenGraphLocale(locale: string) {
  return {
    locale: locale === "vi" ? "vi_VN" : "en_US",
    alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
  };
}

function createCafeJsonLd(
  cafe: NonNullable<Awaited<ReturnType<typeof getCafeBySlug>>>,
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
      addressRegion: "TP.HCM",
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
    id: cafe.id,
    name: cafe.name,
    slug: cafe.slug,
    address: cafe.address,
    openingTime: cafe.openingTime,
    closingTime: cafe.closingTime,
    oneLiner: cafe.oneLiner,
    oneLinerEn: cafe.oneLinerEn,
    coverImage: cafe.coverImage,
    coverImageCrop: cafe.coverImageCrop,
    isPublished: cafe.isPublished,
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
          <Suspense fallback={null}>
            <CafePreview slug={slug} locale={locale} />
          </Suspense>
        }
        aboveReviews={
          <Suspense fallback={null}>
            <SimilarCafes slug={slug} locale={locale} />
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

async function CafePreview({ slug, locale }: { slug: string; locale: string }) {
  const cafe = await getCafe(slug, locale);
  if (!cafe) return null;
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

async function SimilarCafes({ slug, locale }: { slug: string; locale: string }) {
  const cafe = await getCafe(slug, locale);
  if (!cafe) return null;
  const similar = await getSimilarCafes(cafe.slug, locale).catch(() => []);
  if (!similar.length) return null;

  return (
    <section className="mx-auto mt-8 w-full max-w-full">
      <h2 className="mb-4 text-2xl font-black">
        {locale === "vi" ? "Gợi ý cùng vibe" : "Similar vibe"}
      </h2>
      <div className="similar-marquee" tabIndex={0}>
        <div className="similar-marquee-track flex flex-nowrap">
          {[false, true].map((duplicate) => (
            <div
              key={duplicate ? "similar-copy" : "similar-original"}
              className="similar-marquee-group"
              aria-hidden={duplicate || undefined}
              inert={duplicate || undefined}
            >
              {similar.map((item, index) => (
                <div key={`${duplicate ? "copy-" : ""}${item.cafe.id}`} className="similar-marquee-card">
                  <CafeCard cafe={item.cafe} locale={locale} index={index} mobileCompact />
                  <p className="mt-2 text-xs font-bold text-[var(--foreground-muted)]">
                    {locale === "vi" ? `Cùng vibe ${item.matchedVibe}` : `Same vibe: ${item.matchedVibe}`}
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
