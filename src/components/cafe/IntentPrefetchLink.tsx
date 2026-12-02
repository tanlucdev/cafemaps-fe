"use client";

import type { ComponentProps } from "react";
import { useState } from "react";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Link>, "prefetch"> & {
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
  const [prefetch, setPrefetch] = useState(false);
  const { quota, showQuotaNotice } = useCafeDetailQuota();
  const loginRequired = quota?.status === "login-required";
  const blocked = loginRequired ||
    (quota?.status === "limited" && quota.remaining === 0 && !quota.openedCafeIds.includes(cafe.id));
  const isExplore = usePathname() === "/";
  const warm = () => { if (!blocked) setPrefetch(true); };

  return (
    <Link
      {...props}
      className={cn(className, isExplore && "relative")}
      prefetch={!blocked && prefetch ? null : false}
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
      {isExplore && !blocked && <PendingCafeLink />}
    </Link>
  );
}

function PendingCafeLink() {
  const { pending } = useLinkStatus();
  const t = useTranslations("common");

  return (
    <span
      role="status"
      className={pending ? "pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/20" : "sr-only"}
    >
      {pending && (
        <span className="rounded-full bg-[var(--background)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] shadow-sm">
          {t("loading")}
        </span>
      )}
    </span>
  );
}
