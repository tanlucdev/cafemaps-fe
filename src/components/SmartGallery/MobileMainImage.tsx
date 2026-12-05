import { useTranslations } from "next-intl";
import GalleryImage from "./GalleryImage";
import { useGallerySwipe } from "./useGallerySwipe";

interface MobileMainImageProps {
  images: string[];
  activeIndex: number;
  setActiveIndex: (i: number) => void;
  cafeName: string;
  onOpen: (index: number, trigger: HTMLButtonElement) => void;
  pending?: boolean;
}

export default function MobileMainImage({
  images,
  activeIndex,
  setActiveIndex,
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
  return (
    <button
      type="button"
      aria-label={t("viewImageOf", { index: activeIndex + 1, cafeName })}
      className="relative block aspect-4/5 w-full touch-pan-y touch-pinch-zoom overflow-hidden rounded-2xl bg-(--background-secondary) select-none"
      disabled={pending}
      onClick={(event) => onOpen(activeIndex, event.currentTarget)}
      {...swipe}
    >
      {images.map((src, i) => {
        if (!preloadIndices.has(i)) return null;
        const isActive = i === activeIndex;
        return (
          <span key={i} className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${isActive ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <GalleryImage
              src={src}
              alt={`${cafeName} ${i + 1}`}
              width={1800}
              height={1800}
              sizes="100vw"
              className="max-h-full max-w-full w-auto h-auto rounded-2xl"
              fetchPriority={isActive ? "high" : "low"}
              cloudinaryPreset="gallery"
              aria-hidden={!isActive}
            />
          </span>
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
