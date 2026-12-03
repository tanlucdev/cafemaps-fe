"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Images, ZoomIn } from "lucide-react";
import GalleryImage from "./GalleryImage";
import GalleryLightbox from "./GalleryLightbox";
import { useGallerySwipe } from "./useGallerySwipe";

interface MobileMainImageProps {
  images: string[];
  activeIndex: number;
  setActiveIndex: (i: number) => void;
  orientations: string[];
  objectPosition: (i: number) => string;
  cafeName: string;
  onOpen: (index: number, trigger: HTMLButtonElement) => void;
}

function MobileMainImage({
  images,
  activeIndex,
  setActiveIndex,
  orientations,
  objectPosition,
  cafeName,
  onOpen,
}: MobileMainImageProps) {
  const t = useTranslations("gallery");
  const swipe = useGallerySwipe((direction) => {
    setActiveIndex((activeIndex + direction + images.length) % images.length);
  });

  const prevIndex = (activeIndex - 1 + images.length) % images.length;
  const nextIndex = (activeIndex + 1) % images.length;
  const preloadIndices = new Set([prevIndex, activeIndex, nextIndex]);
  const orientation = orientations[activeIndex];
  const frameClass = orientation === "square" ? "aspect-square" : orientation === "portrait" ? "aspect-4/5"
    : orientation === "landscape" ? "aspect-video" : "aspect-4/3";

  return (
    <button
      type="button"
      aria-label={t("viewImageOf", { index: activeIndex + 1, cafeName })}
      className={`relative block w-full touch-pan-y touch-pinch-zoom overflow-hidden rounded-2xl bg-(--background-secondary) select-none ${frameClass}`}
      onClick={(event) => onOpen(activeIndex, event.currentTarget)}
      {...swipe}
    >
      {images.map((src, i) => {
        if (!preloadIndices.has(i)) return null;
        const isActive = i === activeIndex;
        const fit = orientations[i] === "portrait" ? "object-cover" : "object-scale-down";
        return (
          <GalleryImage
            key={i}
            src={src}
            alt={`${cafeName} ${i + 1}`}
            fill
            sizes="100vw"
            className={`${fit} transition-opacity duration-200 ${isActive ? "opacity-100" : "pointer-events-none opacity-0"}`}
            style={fit === "object-cover" ? { objectPosition: objectPosition(i) } : undefined}
            fetchPriority={isActive ? "high" : "low"}
            cloudinaryPreset="gallery"
            aria-hidden={!isActive}
          />
        );
      })}
      {images.length > 1 && (
        <span className="absolute right-3 bottom-3 rounded-full bg-black/50 px-2 py-1 text-xs text-white">
          {activeIndex + 1} / {images.length}
        </span>
      )}
    </button>
  );
}

interface SmartGalleryProps {
  images: string[];
  orientations?: string[];
  coverImageCrop?: { x: number; y: number } | null;
  preferCover?: boolean;
  cafeName: string;
  footer?: ReactNode;
}

export default function SmartGallery({
  images,
  orientations = [],
  coverImageCrop,
  preferCover = false,
  cafeName,
  footer,
}: SmartGalleryProps) {
  const t = useTranslations("gallery");
  const [selectedIndex, setActiveIndex] = useState<number | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // Legacy writes could append orientation labels to an incomplete array.
  const mobileOrientations = orientations.length === images.length ? orientations : [];
  const preferredOrientation = mobileOrientations.includes("square") ? "square" : "portrait";
  const mobileStartIndex = preferCover ? 0 : Math.max(mobileOrientations.indexOf(preferredOrientation), 0);
  const activeIndex = Math.min(selectedIndex ?? mobileStartIndex, images.length - 1);

  const isPortrait = (i: number) => orientations[i] === "portrait";
  const objectPosition = (i: number) =>
    i === 0 ? `${coverImageCrop?.x ?? 50}% ${coverImageCrop?.y ?? 50}%` : isPortrait(i) ? "center 42%" : "center";

  function openLightbox(index: number, button: HTMLButtonElement) {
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
        onClick={(event) => openLightbox(index, event.currentTarget)}
        aria-label={t("viewImageOf", { index: index + 1, cafeName })}
        className={`group relative overflow-hidden bg-(--background-secondary) ${className}`}
      >
        <GalleryImage
          src={url}
          alt={`${cafeName} ${index + 1}`}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ objectPosition: objectPosition(index) }}
          fetchPriority={priority ? "high" : undefined}
          cloudinaryPreset="gallery"
        />
        <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/12" />
        <span className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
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
      />

      {images.length > 1 && (
        <div className="scrollbar-hide mt-3 flex gap-2 overflow-x-auto px-0.5 pb-1">
          {images.map((url, i) => (
            <button
              key={`${url}-${i}`}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={t("viewImage", { index: i + 1 })}
              aria-current={i === activeIndex ? "true" : undefined}
              className={`shrink-0 rounded-xl transition-all ${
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
                  cloudinaryPreset="thumb"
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
    <>
      {mobileGallery}
      {desktopGallery}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-2">
        <button
          type="button"
          onClick={(event) => openLightbox(0, event.currentTarget)}
          className="hover:text-accent min-h-11 hidden items-center gap-2 text-xs font-medium text-(--foreground-muted) transition-colors md:inline-flex"
        >
          <Images size={16} />
          {t("viewAll", { count: images.length })}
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
    </>
  );
}
