import { useTranslations } from "next-intl";
import { CafeCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function ChainLoading() {
  const t = useTranslations("common");
  return (
    <div role="status" aria-label={t("loading")} className="mx-auto min-h-screen w-full max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-10 [&_.animate-pulse]:motion-reduce:animate-none">
      <Skeleton className="h-5 w-28" />
      <div className="my-8 space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-64 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 md:gap-6 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => <CafeCardSkeleton key={index} mobileCompact />)}
      </div>
    </div>
  );
}
