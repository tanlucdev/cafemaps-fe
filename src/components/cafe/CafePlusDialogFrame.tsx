"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Ticket, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode, RefObject } from "react";

export const plusPrimaryAction =
  "min-h-11 rounded-xl bg-[#8a4d23] px-4 font-bold text-white hover:bg-[#713b18] hover:text-white [a]:hover:bg-[#713b18] dark:bg-[var(--accent)] dark:text-[var(--accent-foreground)] dark:hover:bg-[var(--accent-hover)]";

export function CafePlusStepMascot({ step }: { step: "offer" | "qr" }) {
  return (
    <Image
      src={`/image/plus-payment-${step}.webp`}
      alt=""
      width={64}
      height={64}
      sizes="(min-width: 640px) 64px, 52px"
      className="size-[3.25rem] shrink-0 sm:size-16"
    />
  );
}

export default function CafePlusDialogFrame({ children, compact = false, finalFocus, backdropClassName }: {
  children: ReactNode;
  compact?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
  backdropClassName?: string;
}) {
  const t = useTranslations("cafe");
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className={backdropClassName ?? "fixed inset-0 z-[100] bg-[#20140e]/55 backdrop-blur-[3px]"} />
      <Dialog.Popup
        finalFocus={finalFocus}
        className="fixed top-1/2 left-1/2 z-[101] max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[27rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[1.75rem] border border-[var(--border)] bg-[var(--surface-raised)] bg-[radial-gradient(ellipse_at_top,var(--accent-light),transparent_72%)] text-[var(--foreground)] shadow-2xl"
      >
        {!compact && (
          <div className="flex min-h-14 items-center gap-2 px-5 pr-16 pt-3 text-[var(--foreground-muted)] sm:pl-6">
            <Ticket size={16} aria-hidden="true" />
            <span className="text-sm font-bold">{t("plusPlanName")}</span>
          </div>
        )}
        <Dialog.Close
          render={<button type="button" aria-label={t("detailNoticeClose")} />}
          className="absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-[var(--foreground-muted)] hover:bg-[var(--accent-light)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <X size={19} aria-hidden="true" />
        </Dialog.Close>
        <div className={compact ? "px-5 pt-6 pb-5 sm:p-6" : "px-5 pt-2 pb-5 sm:px-6"}>{children}</div>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
