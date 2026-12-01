import { MeetupListSkeleton } from "@/components/coffee-meetups/MeetupListState";
import { Skeleton } from "@/components/ui/Skeleton";

export default function CoffeeMeetupsLoading() {
  return (
    <div className="min-h-[100svh] bg-[var(--background)] px-4 pt-[88px] pb-28 sm:px-6 sm:pt-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div aria-hidden="true" className="mb-4 [&_.animate-pulse]:motion-reduce:animate-none">
          <div className="grid gap-8 rounded-[28px] border border-[var(--border)] bg-[var(--card)] p-6 sm:rounded-[36px] sm:p-10 md:grid-cols-[3fr_2fr] md:items-center lg:p-14">
            <div className="space-y-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-24 w-4/5 sm:h-28" />
              <Skeleton className="h-12 w-full max-w-[340px]" />
              <Skeleton className="h-12 w-40 rounded-full" />
            </div>
            <Skeleton className="mx-auto aspect-[4/3] w-[78%] max-w-sm rounded-3xl md:w-full" />
          </div>
          <Skeleton className="mt-10 mb-5 h-8 w-48 sm:mt-12" />
          <div className="mb-7 flex gap-2 overflow-hidden">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-24 shrink-0 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-4 w-28" />
        </div>
        <MeetupListSkeleton />
      </div>
    </div>
  );
}
