import { Dialog } from "@base-ui/react/dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import GalleryImage from "./GalleryImage";
import { useGallerySwipe } from "./useGallerySwipe";

type Props = {
  images: string[];
  index: number | null;
  setIndex: Dispatch<SetStateAction<number | null>>;
  onClose: (index: number) => void;
  cafeName: string;
  objectPosition: (index: number) => string;
  trigger: RefObject<HTMLButtonElement | null>;
};

function LightboxPhoto({ url, alt, active }: { url: string; alt: string; active: boolean }) {
  const t = useTranslations("gallery");
  const [failed, setFailed] = useState(false);

  if (failed) {
    return active && (
      <p role="status" className="grid h-full place-items-center px-4 text-center text-sm">
        {t("loadFailed")}
      </p>
    );
  }

  return (
    <GalleryImage
      src={url}
      alt={alt}
      fill
      sizes="(min-width: 1048px) 982px, (min-width: 768px) calc(100vw - 66px), calc(100vw - 24px)"
      className={active ? "object-contain" : "invisible object-contain"}
      aria-hidden={!active}
      loading="eager"
      fetchPriority={active ? "high" : "low"}
      cloudinaryPreset="lightbox"
      onError={() => setFailed(true)}
    />
  );
}

export default function GalleryLightbox({ images, index, setIndex, onClose, cafeName, objectPosition, trigger }: Props) {
  const t = useTranslations("gallery");
  const closeButton = useRef<HTMLButtonElement>(null);
  const count = images.length;

  function move(direction: -1 | 1) {
    if (count < 2) return;
    setIndex((current) => current === null ? null : (Math.min(current, count - 1) + direction + count) % count);
  }

  const swipe = useGallerySwipe(move);
  // ponytail: Keep one neighbor per side. Tune the window only with device measurements.
  const neighbors = index === null ? [] : [...new Set([index, (index - 1 + count) % count, (index + 1) % count])];

  return (
    <Dialog.Root open={index !== null} onOpenChange={(open) => { if (!open && index !== null) onClose(index); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[2147483646] bg-[#120b06] md:bg-[#2c1a0e]/54 md:backdrop-blur-md" />
        <Dialog.Popup
          initialFocus={closeButton}
          finalFocus={trigger}
          aria-label={index === null ? undefined : t("imageOf", { index: index + 1, cafeName })}
          className="fixed inset-0 z-[2147483647] m-auto flex h-[100dvh] w-full flex-col overflow-hidden bg-[#120b06]/92 text-white md:h-[calc(100dvh-1.5rem)] md:max-h-[860px] md:w-[calc(100%-1.5rem)] md:max-w-5xl md:rounded-[28px] md:border md:border-[#ffe3b7]/28 md:shadow-[0_28px_90px_rgba(18,10,5,0.46),inset_0_1px_0_rgba(255,255,255,0.08)] md:ring-1 md:ring-white/10 lg:rounded-[34px]"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              move(event.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          {index !== null && (
            <>
              <div className="flex shrink-0 items-center justify-between border-b border-[#ffe3b7]/12 bg-[#fff8ed]/6 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-5 md:pt-3">
                <span aria-live="polite" className="rounded-full bg-black/24 px-3 py-1 text-sm font-semibold">
                  {index + 1} / {count}
                </span>
                <Dialog.Close
                  ref={closeButton}
                  type="button"
                  aria-label={t("close")}
                  className="inline-flex size-11 items-center justify-center rounded-full bg-[#fff8ed]/12 text-white transition-colors hover:bg-[#fff8ed]/20"
                >
                  <X size={20} />
                </Dialog.Close>
              </div>
              <div
                className="relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-hidden bg-[radial-gradient(circle_at_top,#3a2415_0%,#120b06_54%,#080503_100%)] p-3 select-none sm:p-5"
                {...swipe}
              >
                <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-black/20 ring-1 ring-[#ffe3b7]/12">
                  {neighbors.map((photo) => (
                    <LightboxPhoto
                      key={`${photo}:${images[photo]}`}
                      url={images[photo]}
                      alt={t("imageOf", { index: photo + 1, cafeName })}
                      active={photo === index}
                    />
                  ))}
                </div>
                {count > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => move(-1)}
                      aria-label={t("previous")}
                      className="absolute top-1/2 left-5 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff8ed]/12 text-white backdrop-blur-sm transition-colors hover:bg-[#fff8ed]/22 md:inline-flex"
                    >
                      <ChevronLeft size={24} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(1)}
                      aria-label={t("next")}
                      className="absolute top-1/2 right-5 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff8ed]/12 text-white backdrop-blur-sm transition-colors hover:bg-[#fff8ed]/22 md:inline-flex"
                    >
                      <ChevronRight size={24} />
                    </button>
                  </>
                )}
              </div>
              {count > 1 && (
                <div className="scrollbar-hide flex shrink-0 gap-2 overflow-x-auto border-t border-[#ffe3b7]/12 bg-[#fff8ed]/6 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
                  {images.map((url, photo) => (
                    <button
                      key={`${photo}:${url}`}
                      type="button"
                      onClick={() => setIndex(photo)}
                      aria-current={photo === index ? "true" : undefined}
                      aria-label={t("goTo", { index: photo + 1 })}
                      className={`relative size-14 shrink-0 overflow-hidden rounded-lg transition-all ${
                        photo === index ? "opacity-100 ring-2 ring-[#ffe3b7]" : "opacity-55 hover:opacity-85"
                      }`}
                    >
                      <GalleryImage
                        src={url}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                        style={{ objectPosition: objectPosition(photo) }}
                        cloudinaryPreset="thumb"
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
