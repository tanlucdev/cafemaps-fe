import { useTranslations } from "next-intl";
import GalleryImage from "./GalleryImage";
import { preloadAdjacent } from "./preloadAdjacent";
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
  function move(direction: -1 | 1) {
    setActiveIndex((activeIndex + direction + images.length) % images.length);
  }
  const swipe = useGallerySwipe(move);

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
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
      {...swipe}
    >
      <GalleryImage
        key={`${activeIndex}:${images[activeIndex]}`}
        src={images[activeIndex]}
        alt={t("imageOf", { index: activeIndex + 1, cafeName })}
        fill
        sizes="100vw"
        className={orientation === "portrait" ? "object-cover" : "object-scale-down"}
        style={orientation === "portrait" ? { objectPosition: objectPosition(activeIndex) } : undefined}
        fetchPriority="high"
        variant="gallery"
        onLoad={(event) => {
          if (event.currentTarget.getClientRects().length) {
            preloadAdjacent(images, activeIndex, "gallery", event.currentTarget.currentSrc);
          }
        }}
      />
      {images.length > 1 && (
        <span className="absolute right-3 bottom-3 rounded-full bg-black/50 px-2 py-1 text-xs text-white">
          {activeIndex + 1} / {images.length}
        </span>
      )}
    </button>
  );
}
