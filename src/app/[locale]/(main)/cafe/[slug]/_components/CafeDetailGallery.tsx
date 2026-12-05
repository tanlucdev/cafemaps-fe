"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { BookOpen, Images } from "lucide-react";
import { useTranslations } from "next-intl";
import SmartGallery from "@/components/SmartGallery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { CafeSignupAction } from "@/lib/cafe-signup-preview";
import type { Cafe } from "@/types/cafe";
import CafePhotoCredits from "./CafePhotoCredits";

export default function CafeDetailGallery({
  cafe,
  photosPending,
  signupPreview,
  onGalleryOpen,
  showMenu,
  onMenuOpen,
}: {
  cafe: Cafe;
  photosPending: boolean;
  signupPreview?: { locked?: boolean; pending?: boolean; action?: CafeSignupAction };
  onGalleryOpen?: (trigger: HTMLButtonElement) => void;
  showMenu: boolean;
  onMenuOpen: (trigger: HTMLButtonElement) => void;
}) {
  const t = useTranslations("cafe");
  const nav = useTranslations("nav");
  const signup = useTranslations("cafeSignupPreview");
  const reduceMotion = usePrefersReducedMotion() || Boolean(signupPreview);
  const { scrollYProgress } = useScroll();
  const galleryY = useSpring(useTransform(scrollYProgress, [0, 0.22], [0, -34]), {
    stiffness: 120,
    damping: 24,
    mass: 0.7,
  });
  const images = signupPreview?.locked ? (cafe.coverImage ? [cafe.coverImage] : []) : cafe.images;
  const orientations = signupPreview?.locked ? ["landscape"] : (cafe.image_orientations ?? []);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, scale: 0.982 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={reduceMotion ? undefined : { scale: 1.006 }}
      style={reduceMotion ? undefined : { y: galleryY }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 180, damping: 24, mass: 0.82, delay: 0.06 }
      }
      className="w-full max-w-full min-w-0 overflow-hidden rounded-[24px] border border-[#ffe3b7]/38 bg-white/48 p-1.5 shadow-[0_22px_62px_rgba(44,26,14,0.10)] backdrop-blur-md dark:border-[#ffe3b7]/14 dark:bg-[#1b0f08]/48 dark:shadow-[0_22px_62px_rgba(0,0,0,0.28)]"
    >
      {photosPending ? (
        <div
          role="status"
          className="flex aspect-4/5 flex-col items-center justify-center gap-3 rounded-2xl bg-(--background-secondary) px-4 text-center text-sm font-medium text-(--foreground-muted) md:aspect-auto md:h-[460px] lg:h-[520px]"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-(--accent-light) text-(--focus) dark:text-(--accent)">
            <Images size={21} strokeWidth={1.65} aria-hidden="true" />
          </span>
          <span>{t("photosPending")}</span>
        </div>
      ) : (
        <SmartGallery
          images={images ?? []}
          orientations={orientations}
          coverImageCrop={cafe.coverImageCrop}
          cafeName={cafe.name}
          preferCover={Boolean(signupPreview)}
          keepThumbnailRow={Boolean(signupPreview)}
          lockedLabel={signupPreview?.locked ? signup("gallery") : undefined}
          onLockedOpen={onGalleryOpen}
          pending={signupPreview?.pending}
          resumeOpen={signupPreview?.action === "gallery"}
          footer={!signupPreview?.locked && <CafePhotoCredits cafe={cafe} />}
        />
      )}
      {!photosPending && showMenu && (
        <div className="mt-3 flex flex-wrap items-center gap-3 px-1 pb-1">
          <motion.button
            type="button"
            disabled={signupPreview?.pending}
            onClick={(event) => onMenuOpen(event.currentTarget)}
            whileHover={reduceMotion ? undefined : { y: -2, scale: 1.02 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            className={`inline-flex ${signupPreview ? "h-11 touch-manipulation" : "h-9"} cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-white/70 px-3.5 text-sm font-bold text-[var(--foreground-muted)] shadow-[var(--shadow-sm)] backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-light)] hover:text-[var(--accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] dark:bg-[var(--card)]/72`}
          >
            <BookOpen size={15} aria-hidden="true" />
            {nav("menu")}
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}
