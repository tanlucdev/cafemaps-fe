"use client";

import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import { useTranslations } from "next-intl";

export default function NavigationIcon({ children, size }: {
  children: ReactNode;
  size?: number;
}) {
  const { pending } = useLinkStatus();
  const t = useTranslations("common");
  return (
    <>
      {pending ? (
        <LoaderCircle aria-hidden="true" size={size} className="motion-safe:animate-spin" />
      ) : children}
      <output className="sr-only">{pending ? t("loading") : ""}</output>
    </>
  );
}
