import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function PricingLoading() {
  const t = useTranslations("common");
  return (
    <div role="status" aria-label={t("loading")} className="mx-auto min-h-[100svh] max-w-[1040px] px-4 pt-24 pb-24 sm:px-6 sm:pt-28 [&_.animate-pulse]:motion-reduce:animate-none">
      <Skeleton className="h-12 w-3/4 max-w-lg" />
      <Skeleton className="mt-4 h-6 w-full max-w-xl" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div id="free-plan" className="scroll-mt-24"><Skeleton className="h-60 rounded-3xl" /></div>
        <div id="pass-plan" className="scroll-mt-24"><Skeleton className="h-60 rounded-3xl" /></div>
      </div>
    </div>
  );
}
