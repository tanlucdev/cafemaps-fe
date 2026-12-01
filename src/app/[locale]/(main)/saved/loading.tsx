import { useTranslations } from "next-intl"
import { CafeCardSkeleton, Skeleton } from "@/components/ui/Skeleton"

export default function SavedLoading() {
  const t = useTranslations("common")
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="relative min-h-[100svh] overflow-hidden bg-[var(--background)] px-4 pt-[72px] pb-[calc(var(--mobile-bottom-nav-height)+28px)] sm:px-6 sm:pt-[104px] lg:px-8 lg:pt-28 lg:pb-20 [&_.animate-pulse]:motion-reduce:animate-none"
    >
      <div className="pointer-events-none absolute inset-0 [background-image:radial-gradient(#8b5b2b_0.8px,transparent_0.8px)] [background-size:18px_18px] opacity-[0.14]" />
      <div className="relative mx-auto max-w-[1280px]">
        <div className="mb-5 grid gap-4 lg:mb-7 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-[28px] border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6 lg:p-7">
            <Skeleton className="h-7 w-36 rounded-full" />
            <Skeleton className="mt-4 h-8 w-full max-w-md sm:h-12 lg:h-[60px]" />
            <Skeleton className="mt-3 h-6 w-full max-w-xl" />
          </div>
          <Skeleton className="hidden rounded-[28px] lg:block" />
        </div>
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--card)] p-3 sm:p-5">
          <Skeleton className="mb-3 h-6 w-28" />
          <div className="mb-5 flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-28 w-36 shrink-0 rounded-[18px] sm:w-44" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <CafeCardSkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
