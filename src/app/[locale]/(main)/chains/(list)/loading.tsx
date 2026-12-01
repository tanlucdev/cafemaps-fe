import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ChainsLoading() {
  const t = useTranslations("common");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="mx-auto min-h-screen w-full max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-10 [&_.animate-pulse]:motion-reduce:animate-none"
    >
      <Skeleton className="h-5 w-28" />
      <div className="mt-8 mb-8">
        <Skeleton className="mb-2 h-4 w-20" />
        <Skeleton className="h-10 w-64 max-w-full" />
        <Skeleton className="mt-2 h-6 w-full max-w-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <Skeleton className="aspect-[16/10] rounded-none" />
            <div className="p-4 pt-5">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
