"use client";

import { useRef, useState } from "react";
import { ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import GalleryImage from "@/components/SmartGallery/GalleryImage";
import GalleryLightbox from "@/components/SmartGallery/GalleryLightbox";
import { preloadAdjacent } from "@/components/SmartGallery/preloadAdjacent";
import { useGallerySwipe } from "@/components/SmartGallery/useGallerySwipe";

interface ImageGalleryProps {
  images: string[];
  altPrefix?: string;
}

const THUMB_VISIBLE = 4;
const centered = () => "center";

export default function ImageGallery({ images, altPrefix }: ImageGalleryProps) {
  const t = useTranslations("gallery");
  const cafeName = altPrefix ?? t("cafePhoto");
  const [selected, setActive] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const active = Math.min(selected, count - 1);

  function move(direction: -1 | 1) {
    if (count > 1) setActive((active + direction + count) % count);
  }

  const swipe = useGallerySwipe(move);

  if (count === 0) {
    return (
      <div className="flex aspect-3/2 items-center justify-center rounded-2xl bg-(--background-secondary) lg:aspect-video">
        <span className="text-sm text-(--foreground-muted)">{t("empty")}</span>
      </div>
    );
  }

  function openLightbox(button: HTMLButtonElement) {
    trigger.current = button;
    setLightboxIndex(active);
  }

  const extraCount = count - THUMB_VISIBLE;

  return (
    <>
      <button
        type="button"
        aria-label={t("viewImageOf", { index: active + 1, cafeName })}
        onClick={(event) => openLightbox(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}
        className="group relative block aspect-3/2 w-full cursor-zoom-in touch-pan-y touch-pinch-zoom overflow-hidden rounded-2xl bg-(--background-secondary) lg:aspect-video"
        {...swipe}
      >
        <GalleryImage
          key={`${active}:${images[active]}`}
          src={images[active]}
          alt={t("imageOf", { index: active + 1, cafeName })}
          fill
          sizes="(max-width: 768px) 100vw, 900px"
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.02]"
          loading="eager"
          fetchPriority="high"
          variant="gallery"
          onLoad={(event) => preloadAdjacent(images, active, "gallery", event.currentTarget.currentSrc)}
        />
        <span className="absolute top-3 right-3 rounded-lg bg-black/30 p-2 opacity-0 backdrop-blur-sm motion-safe:transition-opacity group-hover:opacity-100">
          <ZoomIn size={16} className="text-white" />
        </span>
        {count > 1 && (
          <span className="absolute right-3 bottom-3 rounded-lg bg-black/40 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {active + 1} / {count}
          </span>
        )}
      </button>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto p-0.5 mt-3">
          {images.slice(0, THUMB_VISIBLE).map((src, i) => (
            <button
              key={`${i}:${src}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={t("viewImage", { index: i + 1 })}
              aria-current={active === i ? "true" : undefined}
              className={`relative aspect-square w-18 shrink-0 overflow-hidden rounded-xl motion-safe:transition-opacity lg:aspect-[90/68] lg:w-[90px] ${
                active === i ? "ring-accent ring-2 ring-inset" : "opacity-60 hover:opacity-90"
              }`}
            >
              <GalleryImage
                src={src}
                alt=""
                fill
                sizes="72px"
                className="object-cover"
                variant="thumb"
                viewportOnly
              />
            </button>
          ))}
          {extraCount > 0 && (
            <button
              type="button"
              onClick={(event) => openLightbox(event.currentTarget)}
              aria-label={t("viewAll", { count })}
              className="border-border relative grid aspect-square w-18 shrink-0 place-items-center overflow-hidden rounded-xl border bg-(--background-secondary) hover:bg-(--accent-light) lg:aspect-[90/68] lg:w-[90px]"
            >
              <span className="absolute inset-0">
                <GalleryImage
                  src={images[THUMB_VISIBLE]}
                  alt=""
                  fill
                  sizes="72px"
                  className="object-cover opacity-40"
                  variant="thumb"
                  viewportOnly
                />
              </span>
              <span className="text-foreground relative text-xs font-semibold">+{extraCount}</span>
            </button>
          )}
        </div>
      )}

      <GalleryLightbox
        images={images}
        index={lightboxIndex === null ? null : Math.min(lightboxIndex, count - 1)}
        setIndex={setLightboxIndex}
        onClose={(i) => {
          setActive(i);
          setLightboxIndex(null);
        }}
        cafeName={cafeName}
        objectPosition={centered}
        trigger={trigger}
      />
    </>
  );
}
