import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ProfileLoading() {
  const t = useTranslations("common");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="min-h-[100svh] bg-[var(--background)] px-3 pt-[88px] pb-28 sm:px-6 sm:pt-24 lg:px-8 [&_.animate-pulse]:motion-reduce:animate-none"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:p-7">
          <Skeleton className="size-18 shrink-0 rounded-3xl sm:size-20" />
          <div className="w-full space-y-3">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-8 w-3/4 max-w-64" />
            <Skeleton className="h-4 w-2/3 max-w-48" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-3xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
