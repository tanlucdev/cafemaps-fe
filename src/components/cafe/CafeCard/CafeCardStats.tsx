import { useTranslations } from "next-intl";
import CafeStatsBadge from "@/components/cafe/CafeStatsBadge";
import { VIBE_TAG_CLASSES } from "@/components/cafe/shared";
import {
  getCafeTagTranslation,
  PURPOSE_TRANSLATION_KEYS,
  VIBE_TRANSLATION_KEYS,
} from "@/lib/cafe-labels";
import { cn } from "@/lib/utils";
import type { Cafe } from "@/types/cafe";

export default function CafeCardStats({
  cafe,
  locale,
  mobileCompact,
  isCinematic,
}: {
  cafe: Cafe;
  locale: string;
  mobileCompact: boolean;
  isCinematic: boolean;
}) {
  const tFilters = useTranslations("filters");
  const tags = cafe.vibes.length > 0 ? cafe.vibes.slice(0, 3) : cafe.purposes.slice(0, 3);
  const mobileTags = [
    ...cafe.vibes.slice(0, 1).map((tag) => ({ tag, kind: "vibe" })),
    ...cafe.purposes.slice(0, 1).map((tag) => ({ tag, kind: "purpose" })),
  ];
  if (!mobileCompact && !tags.length && cafe.viewCount === undefined) return null;
  return (
    <>
      {mobileCompact && (
        <div
          className={cn(
            "flex h-5 min-w-0 items-center gap-1 text-[10px] leading-4 md:hidden",
            isCinematic ? "text-[#fff0d4]/78" : "text-[#6B5B3E] dark:text-[#D9C4B2]",
          )}
        >
          {mobileTags.map(({ tag, kind }) => {
            const translation = getCafeTagTranslation(tag);
            const label = translation
              ? tFilters(
                  `${translation.group}.${translation.key}` as Parameters<typeof tFilters>[0],
                )
              : tag;
            return (
              <span
                key={`${kind}-${tag}`}
                className={cn(
                  "min-w-0 truncate rounded-full px-1.5 py-0.5 font-medium",
                  isCinematic
                    ? "border border-[#ffe3b7]/12 bg-[#fff1d6]/9 text-[#fff0d4]/78"
                    : (VIBE_TAG_CLASSES[
                        VIBE_TRANSLATION_KEYS[tag] ?? PURPOSE_TRANSLATION_KEYS[tag] ?? tag
                      ] ?? "bg-[#EDE5DB] text-[#6B5B3E] dark:bg-[#2A211B] dark:text-[#D9C4B2]"),
                )}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}
      <div className={cn("flex flex-wrap items-center gap-1.5", mobileCompact && "hidden md:flex")}>
        {tags.map((tag) => {
          const translation = getCafeTagTranslation(tag);
          const classKey = VIBE_TRANSLATION_KEYS[tag] ?? PURPOSE_TRANSLATION_KEYS[tag] ?? tag;
          const label = translation
            ? tFilters(`${translation.group}.${translation.key}` as Parameters<typeof tFilters>[0])
            : tag;
          return (
            <span
              key={tag}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                isCinematic
                  ? "border border-[#ffe3b7]/12 bg-[#fff1d6]/9 text-[#fff0d4]/78"
                  : (VIBE_TAG_CLASSES[classKey] ??
                      "bg-[#EDE5DB] text-[#6B5B3E] dark:bg-[#2A211B] dark:text-[#D9C4B2]"),
              )}
            >
              {label}
            </span>
          );
        })}
        <span className="ml-auto">
          <CafeStatsBadge
            cafeId={cafe.id}
            viewCount={cafe.viewCount}
            locale={locale}
            variant={isCinematic ? "cinematic" : "default"}
          />
        </span>
      </div>
    </>
  );
}
