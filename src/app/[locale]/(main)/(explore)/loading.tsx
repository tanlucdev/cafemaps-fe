import { CafeCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function ExploreLoading() {
  return (
    <section
      aria-hidden="true"
      className="min-h-[100svh] bg-[var(--background)] px-4 pt-24 pb-24 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]/88 px-3 py-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6">
          {Array.from({ length: 6 }, (_, index) => (
            <CafeCardSkeleton key={index} mobileCompact />
          ))}
        </div>
      </div>
    </section>
  );
}
