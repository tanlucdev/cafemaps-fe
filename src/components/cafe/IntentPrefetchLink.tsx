"use client";

import type { ComponentProps } from "react";
import { useLocale } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { cafePreviewQueryOptions } from "@/apis/cafes/preview";
import { Link, useRouter } from "@/i18n/navigation";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import NavigationFeedback from "@/components/layout/NavigationFeedback";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & {
  href: string;
  cafe: { id: string; slug: string };
};

export default function IntentPrefetchLink({
  cafe,
  children,
  className,
  onClick,
  onFocus,
  onMouseEnter,
  onTouchStart,
  ...props
}: Props) {
  const currentLocale = useLocale();
  const locale = props.locale ?? currentLocale;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { quota, showQuotaNotice } = useCafeDetailQuota();
  const loginRequired = quota?.status === "login-required";
  const blocked = loginRequired ||
    (quota?.status === "limited" && quota.remaining === 0 && !quota.openedCafeIds.includes(cafe.id));
  const warm = () => {
    if (blocked) return;
    router.prefetch(props.href, { locale });
    void queryClient.prefetchQuery(cafePreviewQueryOptions(locale, cafe.slug));
  };

  return (
    <Link
      {...props}
      className={cn(className, !blocked && "relative")}
      feedback={false}
      prefetch={false}
      aria-haspopup={blocked ? "dialog" : props["aria-haspopup"]}
      onClick={(event) => {
        if (blocked) {
          event.preventDefault();
          showQuotaNotice({ reason: loginRequired ? "login" : "quota", slug: cafe.slug }, event.currentTarget);
          return;
        }
        onClick?.(event);
      }}
      onFocus={(event) => {
        warm();
        onFocus?.(event);
      }}
      onMouseEnter={(event) => {
        warm();
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        warm();
        onTouchStart?.(event);
      }}
    >
      {children}
      {!blocked && <NavigationFeedback overlay />}
    </Link>
  );
}
