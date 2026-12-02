"use client";

import type { ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";

export default function NavigationFeedback({ children, size, overlay = false }: {
  children?: ReactNode;
  size?: number;
  overlay?: boolean;
}) {
  const { pending } = useLinkStatus();
  const t = useTranslations("common");
  const feedback = useRef<HTMLOutputElement>(null);
  const [changesRoute, setChangesRoute] = useState(false);

  useLayoutEffect(() => {
    const link = feedback.current?.closest("a");
    if (!pending || !link) return;
    const { pathname, search } = window.location;
    setChangesRoute(link.pathname !== pathname || link.search !== search);
  }, [pending]);

  const visible = pending && changesRoute;

  return (
    <>
      {children && visible ? (
        <LoaderCircle aria-hidden="true" size={size} className="motion-safe:animate-spin" />
      ) : children}
      <output
        ref={feedback}
        data-route-pending={visible ? (children || overlay ? "custom" : "outline") : undefined}
        className={visible && overlay ? "pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/20" : "sr-only"}
      >
        {visible && (overlay ? (
          <span className="rounded-full bg-[var(--background)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] shadow-sm">
            {t("loading")}
          </span>
        ) : t("loading"))}
      </output>
    </>
  );
}
