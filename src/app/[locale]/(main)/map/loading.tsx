import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/Skeleton";

export default function MapLoading() {
  const t = useTranslations("common");
  return (
    <div role="status" aria-label={t("loading")} className="grid h-[100svh] gap-3 px-3 pt-[70px] pb-24 md:grid-cols-[360px_1fr] md:pt-[76px] md:pb-3 [&_.animate-pulse]:motion-reduce:animate-none">
      <Skeleton className="order-last h-32 md:order-first md:h-full" />
      <Skeleton className="min-h-[48svh]" />
    </div>
  );
}
