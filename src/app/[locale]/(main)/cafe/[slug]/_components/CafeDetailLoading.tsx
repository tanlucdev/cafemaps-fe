import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function CafeDetailLoading() {
  const t = useTranslations("common");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="mx-auto w-full max-w-2xl space-y-5 px-4 pt-20 pb-24 sm:px-6 lg:max-w-[960px] lg:px-10 [&_.animate-pulse]:motion-reduce:animate-none"
    >
      <div className="flex justify-between">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <Skeleton className="aspect-4/5 w-full rounded-3xl md:aspect-auto md:h-[460px] lg:h-[520px]" />
      <Skeleton className="h-8 w-2/3 max-w-sm" />
      <Skeleton className="h-4 w-1/2 max-w-xs" />
    </div>
  );
}
