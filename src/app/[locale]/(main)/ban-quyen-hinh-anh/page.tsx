import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowDown, ImagePlus, MessageCircle } from "lucide-react";
import { PhotoCopyrightFeedback } from "@/components/layout/DonateFloatingButton";
import { createLocalizedMetadata } from "@/lib/metadata";
import cafePhoto from "../../../../../public/image/home-polaroid-2.jpg";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "photoCopyright" });

  return createLocalizedMetadata({
    locale,
    pathname: "/ban-quyen-hinh-anh",
    title: t("title"),
    description: t("intro"),
  });
}

export default async function PhotoCopyrightPage({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "photoCopyright" });

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pt-20 pb-12 text-[var(--foreground)] sm:px-8 sm:pt-28 sm:pb-16">
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10 lg:gap-14">
        <header className="grid gap-4 md:gap-6 md:pt-3">
          <div>
            <h1 className="text-[clamp(1.75rem,3.7vw,2.625rem)] leading-[1.2] font-bold tracking-tight">
              {t("title")}
            </h1>
            <p className="mt-3 max-w-[48ch] text-[0.9375rem] leading-relaxed text-[var(--foreground-muted)] sm:text-base">
              {t("intro")}
            </p>
            <a href="#photo-request" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--foreground)] underline decoration-[var(--sage)] decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] md:hidden">
              {t("requestLink")}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="relative order-first aspect-[2.6/1] overflow-hidden rounded-[1.4rem] bg-[var(--background-secondary)] md:order-none md:aspect-[4/3]">
            <Image
              src={cafePhoto}
              alt=""
              fill
              sizes="(min-width: 1024px) 407px, (min-width: 768px) 40vw, calc(100vw - 40px)"
              className="object-cover object-[center_58%]"
            />
          </div>
        </header>

        <section
          id="photo-request"
          aria-labelledby="photo-request-title"
          className="min-w-0 scroll-mt-24 rounded-[1.5rem] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-warm)] sm:p-7"
        >
          <h2 id="photo-request-title" className="text-lg leading-snug font-semibold tracking-tight sm:text-xl">
            {t("requestTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--foreground-muted)]">
            {t("requestIntro")}
          </p>
          <ul className="mt-4 list-disc space-y-1 rounded-xl bg-[var(--sage-light)] py-3 pr-3 pl-8 text-sm leading-relaxed text-[var(--foreground)] marker:text-[var(--sage)]">
            <li>{t("requestPhoto")}</li>
            <li>{t("requestSource")}</li>
            <li>{t("requestAction")}</li>
          </ul>
          <PhotoCopyrightFeedback />
        </section>
      </div>

      <div className="mt-8 grid gap-5 border-t border-[var(--border)] pt-6 sm:mt-10 sm:grid-cols-2 sm:gap-8 sm:pt-8">
        {([["followUp", MessageCircle], ["contributions", ImagePlus]] as const).map(([key, Icon]) => (
          <section key={key} aria-labelledby={key} className="flex gap-3 sm:gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--sage-light)] text-[var(--foreground)]">
              <Icon aria-hidden="true" size={17} />
            </span>
            <div className="max-w-prose">
              <h2 id={key} className="text-base leading-snug font-semibold">
                {t(`${key}.title`)}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--foreground-muted)]">
                {t(`${key}.body`)}
              </p>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
