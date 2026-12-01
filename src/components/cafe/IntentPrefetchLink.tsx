"use client";

import type { ComponentProps } from "react";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";

type Props = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  cafe: { id: string; slug: string };
};

export default function IntentPrefetchLink({
  cafe,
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
  const warm = () => { if (!blocked) setPrefetch(true); };

  return (
    <Link
      {...props}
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
    />
  );
}
