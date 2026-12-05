"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Images, ZoomIn } from "lucide-react";
import GalleryImage from "./GalleryImage";
import GalleryLightbox from "./GalleryLightbox";
import MobileMainImage from "./MobileMainImage";

interface SmartGalleryProps {
  images: string[];
  orientations?: string[];
  coverImageCrop?: { x: number; y: number } | null;
  preferCover?: boolean;
  cafeName: string;
  footer?: ReactNode;
  keepThumbnailRow?: boolean;
  lockedLabel?: string;
  pending?: boolean;
  onLockedOpen?: (trigger: HTMLButtonElement) => void;
  resumeOpen?: boolean;
}

export default function SmartGallery({
  images,
  orientations = [],
  coverImageCrop,
  preferCover = false,
  cafeName,
  footer,
  keepThumbnailRow,
  lockedLabel,
  pending,
  onLockedOpen,
  resumeOpen,
}: SmartGalleryProps) {
  const t = useTranslations("gallery");
  const [selectedIndex, setActiveIndex] = useState<number | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!resumeOpen) return;
    trigger.current = Array.from(gallery.current?.querySelectorAll("button") ?? [])
      .find((button) => button.getClientRects().length > 0) ?? null;
    setLightboxIndex(0);
  }, [resumeOpen]);
  // Legacy writes could append orientation labels to an incomplete array.
  const mobileOrientations = orientations.length === images.length ? orientations : [];
  const preferredOrientation = mobileOrientations.includes("square") ? "square" : "portrait";
  const mobileStartIndex = preferCover ? 0 : Math.max(mobileOrientations.indexOf(preferredOrientation), 0);
  const activeIndex = Math.min(selectedIndex ?? mobileStartIndex, images.length - 1);

  const isPortrait = (i: number) => orientations[i] === "portrait";
  const objectPosition = (i: number) =>
    i === 0 ? `${coverImageCrop?.x ?? 50}% ${coverImageCrop?.y ?? 50}%` : isPortrait(i) ? "center 42%" : "center";

  function openLightbox(index: number, button: HTMLButtonElement) {
    if (onLockedOpen) return onLockedOpen(button);
    trigger.current = button;
    setLightboxIndex(index);
  }

  if (images.length === 0) return null;

  const visibleImages = images.slice(0, 5);
  const overflowCount = images.length - visibleImages.length;

  function imageButton(
    url: string,
    index: number,
    className: string,
    sizes: string,
    priority = false,
    showOverflow = false,
  ) {
    return (
      <button
        key={`${url}-${index}`}
        type="button"
        disabled={pending}
        onClick={(event) => openLightbox(index, event.currentTarget)}
        aria-label={t("viewImageOf", { index: index + 1, cafeName })}
        className={`group relative overflow-hidden bg-(--background-secondary) ${className}`}
      >
        <GalleryImage
          src={url}
          alt={`${cafeName} ${index + 1}`}
          fill
          sizes={sizes}
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
          style={{ objectPosition: objectPosition(index) }}
          fetchPriority={priority ? "high" : undefined}
          variant="gallery"
        />
        <span className="absolute inset-0 bg-black/0 motion-safe:transition-colors group-hover:bg-black/12" />
        <span className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur-sm motion-safe:transition-opacity group-hover:opacity-100">
          <ZoomIn size={16} />
        </span>
        {showOverflow && overflowCount > 0 && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/48 text-sm font-semibold text-white backdrop-blur-[1px]">
            {t("morePhotos", { count: overflowCount })}
          </span>
        )}
      </button>
    );
  }

  const mobileGallery = (
    <div className="md:hidden">
      <MobileMainImage
        images={images}
        activeIndex={activeIndex}
        setActiveIndex={setActiveIndex}
        orientations={mobileOrientations}
        objectPosition={objectPosition}
        cafeName={cafeName}
        onOpen={openLightbox}
        pending={pending}
      />

      {(images.length > 1 || keepThumbnailRow) && (
        <div className="scrollbar-hide mt-3 flex gap-2 overflow-x-auto px-0.5 pb-1">
          {images.map((url, i) => (
            <button
              key={`${url}-${i}`}
              type="button"
              disabled={pending}
              onClick={(event) => {
                if (onLockedOpen) onLockedOpen(event.currentTarget);
                else setActiveIndex(i);
              }}
              aria-label={t("viewImage", { index: i + 1 })}
              aria-current={i === activeIndex ? "true" : undefined}
              className={`shrink-0 rounded-xl motion-safe:transition-all ${
                i === activeIndex ? "opacity-100" : "opacity-50 hover:opacity-75"
              }`}
              style={{
                width: isPortrait(i) ? "44px" : "60px",
                height: "44px",
                padding: i === activeIndex ? "2px" : "0",
                border: i === activeIndex ? "2px solid #D97706" : "2px solid transparent",
                borderRadius: "10px",
                boxSizing: "border-box",
              }}
            >
              <span className="block h-full w-full overflow-hidden" style={{ borderRadius: "8px" }}>
                <GalleryImage
                  src={url}
                  alt={`${cafeName} thumbnail ${i + 1}`}
                  width={60}
                  height={44}
                  sizes="60px"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: objectPosition(i) }}
                  viewportOnly
                  variant="thumb"
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const desktopShellClass = "hidden md:grid h-[460px] lg:h-[520px] overflow-hidden rounded-2xl";
  let desktopGallery;

  if (images.length === 1) {
    desktopGallery = (
      <div className={desktopShellClass}>
        {imageButton(images[0], 0, "h-full w-full", "900px", true)}
      </div>
    );
  } else if (images.length === 2) {
    desktopGallery = (
      <div className={`${desktopShellClass} grid-cols-2 gap-2`}>
        {images.map((url, i) =>
          imageButton(url, i, "h-full w-full", "(max-width: 1024px) 50vw, 450px", i === 0),
        )}
      </div>
    );
  } else {
    const useCompactTiles = images.length >= 5;
    const sideGridClass = useCompactTiles
      ? "grid grid-cols-2 grid-rows-2 gap-2"
      : images.length === 4
        ? "grid grid-rows-3 gap-2"
        : "grid grid-rows-2 gap-2";

    desktopGallery = (
      <div className={`${desktopShellClass} grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-2`}>
        {imageButton(images[0], 0, "h-full w-full", "(max-width: 1024px) 56vw, 540px", true)}
        <div className={sideGridClass}>
          {visibleImages.slice(1).map((url, idx) => {
            const imageIndex = idx + 1;
            return imageButton(
              url,
              imageIndex,
              "h-full w-full",
              useCompactTiles
                ? "(max-width: 1024px) 22vw, 220px"
                : "(max-width: 1024px) 44vw, 360px",
              false,
              imageIndex === visibleImages.length - 1,
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={gallery}>
      {mobileGallery}
      {desktopGallery}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-2">
        <button
          type="button"
          disabled={pending}
          onClick={(event) => openLightbox(0, event.currentTarget)}
          className="hover:text-accent min-h-11 hidden items-center gap-2 text-xs font-medium text-(--foreground-muted) motion-safe:transition-colors md:inline-flex"
        >
          <Images size={16} />
          {lockedLabel ?? t("viewAll", { count: images.length })}
        </button>
        {footer}
      </div>

      <GalleryLightbox
        images={images}
        index={lightboxIndex === null ? null : Math.min(lightboxIndex, images.length - 1)}
        setIndex={setLightboxIndex}
        onClose={(index) => {
          setActiveIndex(index);
          setLightboxIndex(null);
        }}
        cafeName={cafeName}
        objectPosition={objectPosition}
        trigger={trigger}
      />
    </div>
  );
}
