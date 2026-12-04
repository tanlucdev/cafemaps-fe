import { useTranslations } from "next-intl";
import GalleryImage from "./GalleryImage";
import { useGallerySwipe } from "./useGallerySwipe";

interface MobileMainImageProps {
  images: string[];
  activeIndex: number;
  setActiveIndex: (i: number) => void;
  orientations: string[];
  objectPosition: (i: number) => string;
  cafeName: string;
  onOpen: (index: number, trigger: HTMLButtonElement) => void;
  pending?: boolean;
}

export default function MobileMainImage({
  images,
  activeIndex,
  setActiveIndex,
  orientations,
  objectPosition,
  cafeName,
  onOpen,
  pending,
}: MobileMainImageProps) {
  const t = useTranslations("gallery");
  const swipe = useGallerySwipe((direction) => {
    setActiveIndex((activeIndex + direction + images.length) % images.length);
  });

  const prevIndex = (activeIndex - 1 + images.length) % images.length;
  const nextIndex = (activeIndex + 1) % images.length;
  const preloadIndices = new Set([prevIndex, activeIndex, nextIndex]);
  const orientation = orientations[activeIndex];
  const frameClass =
    orientation === "square"
      ? "aspect-square"
      : orientation === "portrait"
        ? "aspect-4/5"
        : orientation === "landscape"
          ? "aspect-video"
          : "aspect-4/3";

  return (
    <button
      type="button"
      aria-label={t("viewImageOf", { index: activeIndex + 1, cafeName })}
      className={`relative block w-full touch-pan-y touch-pinch-zoom overflow-hidden rounded-2xl bg-(--background-secondary) select-none ${frameClass}`}
      disabled={pending}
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
