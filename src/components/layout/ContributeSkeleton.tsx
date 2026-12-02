import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ContributeSkeleton() {
  const t = useTranslations("common");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="min-h-[100svh] bg-[var(--background)] px-4 pt-[74px] pb-[calc(var(--mobile-bottom-nav-height)+24px)] sm:px-6 sm:pt-[112px] lg:pt-28 lg:pb-12 [&_.animate-pulse]:motion-reduce:animate-none"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-7">
        <div className="max-w-3xl space-y-4">
          <Skeleton className="h-7 w-44 rounded-full" />
          <Skeleton className="h-10 w-5/6 sm:h-16" />
          <Skeleton className="h-12 w-full max-w-2xl" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((index) => (
            <div key={index} className="flex min-h-[220px] flex-col justify-between rounded-[24px] border border-[var(--border)] bg-[var(--contribute-surface)] p-5 shadow-[var(--contribute-panel-shadow)] sm:p-6">
              <Skeleton className="size-12 rounded-2xl" />
              <div className="space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-5 w-28" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
