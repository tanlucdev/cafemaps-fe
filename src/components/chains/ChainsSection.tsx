import Image from "next/image";
import { ArrowRight, Coffee, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getChains } from "@/apis/chains";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link } from "@/i18n/navigation";
import { cloudinaryImageUrl } from "@/lib/cloudinary-image";

const limit = 3;
const panelClass =
  "mt-6 rounded-[28px] border border-[var(--border)] bg-[var(--surface)]/84 p-4 shadow-[var(--shadow-sm)] backdrop-blur-sm sm:p-5";
const gridClass =
  "scrollbar-hide grid snap-x snap-mandatory auto-cols-[min(72%,240px)] grid-flow-col gap-2.5 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-2 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:snap-none";

export async function ChainsSectionLoading({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "chains" });

  return (
    <div className={panelClass}>
      <span className="sr-only" role="status">
        {t("previewLoading")}
      </span>
      <div aria-hidden="true">
        <Skeleton className="my-2 ml-1 h-7 w-40 motion-reduce:animate-none" />
        <div className={gridClass}>
          {Array.from({ length: limit }, (_, index) => (
            <Skeleton className="h-48 motion-reduce:animate-none sm:h-56" key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function ChainsSection({ locale }: { locale: string }) {
  const result = await getChains(locale, 1, limit).catch(() => null);
  if (!result?.data.length) return null;

  const t = await getTranslations({ locale, namespace: "chains" });

  return (
    <section aria-labelledby="explore-chains-heading" className={panelClass}>
      <div className="mb-2 flex min-h-11 items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--accent-light)] text-[var(--accent)]">
            <Coffee size={17} strokeWidth={2.25} aria-hidden="true" />
          </span>
          <h2 id="explore-chains-heading" className="text-lg leading-tight font-black sm:text-xl">
            {t("previewTitle")}
          </h2>
        </div>
        <Link
          href="/chains"
          aria-label={t("previewViewAllLabel")}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-bold text-[var(--accent-hover)] hover:bg-[var(--accent-light)] focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
        >
          {t("previewViewAll")}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <ul role="list" className={gridClass}>
        {result.data.map((chain) => (
          <li key={chain.id} className="min-w-0 snap-start">
            <Link
              href={`/chains/${chain.slug}`}
              className="group flex h-full flex-col rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)]/88 p-2 shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-150 outline-none hover:border-[var(--accent)]/50 hover:shadow-[var(--shadow-md)] focus-visible:ring-2 focus-visible:ring-[var(--foreground)]"
            >
              <span className="relative grid aspect-[16/9] w-full place-items-center overflow-hidden rounded-[14px] bg-[var(--accent-light)] text-[var(--accent)] sm:aspect-[16/7]">
                {chain.coverImage ? (
                  <Image
                    src={cloudinaryImageUrl(chain.coverImage, "card")}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 220px, (max-width: 1280px) 33vw, 400px"
                    className="object-cover"
                  />
                ) : (
                  <Coffee size={28} aria-hidden="true" />
                )}
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-[var(--surface-raised)]/95 px-2.5 py-1 text-xs font-bold text-[var(--foreground)] shadow-[var(--shadow-sm)]">
                  <MapPin size={12} className="shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  {t("previewBranchCount", { count: chain.branchCount })}
                </span>
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2 pt-3 pb-2">
                <span className="block text-sm leading-snug font-bold wrap-anywhere sm:text-base">
                  {chain.name}
                </span>
                <ArrowRight
                  size={16}
                  className="shrink-0 text-[var(--accent-hover)]"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
