"use client";

import { Popover } from "@base-ui/react/popover";
import { motion } from "framer-motion";
import { CalendarPlus, ChevronLeft, Ellipsis, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { featureFlags } from "@/lib/feature-flags";
import type { Cafe } from "@/types/cafe";
import ShareModal from "./ShareModal";

const actionButton = "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-white/62 px-3 text-sm font-bold text-[var(--foreground-muted)] shadow-[var(--shadow-sm)] backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-light)] hover:text-[var(--accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] dark:bg-[var(--card)]/72";
const actionItem = "flex min-h-11 w-full cursor-pointer touch-manipulation items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-bold text-[var(--header-nav-text)] hover:bg-[var(--header-nav-hover-bg)] hover:text-[var(--header-nav-hover-text)] active:bg-[var(--header-nav-active-bg)] focus-visible:rounded-xl! focus-visible:outline-hidden! focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--header-focus-ring)]";

export default function CafeDetailActions({ cafe, locale, mapsUrl, reducedMotion, onBack }: {
  cafe: Cafe;
  locale: string;
  mapsUrl: string;
  reducedMotion: boolean;
  onBack: () => void;
}) {
  const t = useTranslations("cafe");
  const common = useTranslations("common");
  const [actionsOpen, setActionsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const meetupHref = `/coffee-meetups/new?cafeId=${encodeURIComponent(cafe.id)}`;
  const cafeUrl = typeof window !== "undefined"
    ? window.location.href
    : `https://cafefinder.vn/${locale}/cafe/${cafe.slug}`;

  useEffect(() => {
    if (!actionsOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const close = () => setActionsOpen(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [actionsOpen]);

  async function shareFromActions() {
    setActionsOpen(false);
    if (navigator.share) {
      try {
        await navigator.share({ title: cafe.name, url: window.location.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    setShareOpen(true);
  }

  return (
    <Popover.Root open={actionsOpen} onOpenChange={setActionsOpen}>
      <div className="flex items-center justify-between gap-2">
        <motion.button
          type="button"
          onClick={onBack}
          whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
          className={`${actionButton} h-11 touch-manipulation active:bg-[var(--accent-light)] max-md:focus-visible:rounded-full! md:h-9`}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          {common("back")}
        </motion.button>
        <Popover.Trigger
          aria-label={t("actions")}
          className={`${actionButton} size-11 touch-manipulation justify-center p-0 active:bg-[var(--accent-light)] focus-visible:rounded-full! aria-expanded:bg-[var(--accent-light)] md:hidden`}
        >
          <Ellipsis size={20} aria-hidden="true" />
        </Popover.Trigger>
        <div className="hidden items-center gap-2 md:flex">
          {featureFlags.coffeeMeetupsEnabled && (
            <Link href={meetupHref} className={`${actionButton} h-9 transition-[transform,color,background-color,border-color] hover:-translate-y-px`}>
              <CalendarPlus size={14} aria-hidden="true" />
              {t("createMeetupHere")}
            </Link>
          )}
          <motion.button
            type="button"
            onClick={() => setShareOpen(true)}
            whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            className={`${actionButton} h-9`}
          >
            <Share2 size={14} aria-hidden="true" />
            {t("share")}
          </motion.button>
        </div>
      </div>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          collisionPadding={8}
          collisionAvoidance={{ side: "flip", align: "shift" }}
          className="z-[85] md:hidden"
        >
          <Popover.Popup
            aria-label={t("actions")}
            className="max-h-(--available-height) max-w-(--available-width) origin-(--transform-origin) overflow-y-auto rounded-[1.25rem] border border-[var(--border)] bg-[var(--surface-raised)] p-2 shadow-xl outline-none
              motion-safe:transition-[opacity,transform] motion-safe:duration-150 motion-safe:ease-out
              motion-safe:data-starting-style:transform-[scale(0.97)] motion-safe:data-starting-style:opacity-0
              motion-safe:data-ending-style:transform-[scale(0.97)] motion-safe:data-ending-style:opacity-0"
          >
            {featureFlags.coffeeMeetupsEnabled && (
              <Link href={meetupHref} onNavigate={() => setActionsOpen(false)} className={actionItem}>
                <CalendarPlus size={16} className="shrink-0" aria-hidden="true" />
                {t("createMeetupHere")}
              </Link>
            )}
            <button type="button" onClick={shareFromActions} className={actionItem}>
              <Share2 size={16} className="shrink-0" aria-hidden="true" />
              {t("share")}
            </button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        cafeName={cafe.name}
        description={cafe.description ?? cafe.oneLiner}
        mapsUrl={mapsUrl}
        websiteUrl={cafe.websiteUrl ?? cafeUrl}
      />
    </Popover.Root>
  );
}
