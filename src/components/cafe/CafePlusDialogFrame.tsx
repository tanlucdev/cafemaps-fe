"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Ticket, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";

export const plusPrimaryAction =
  "min-h-11 rounded-xl bg-[#8a4d23] px-4 font-bold text-white hover:bg-[#713b18] hover:text-white [a]:hover:bg-[#713b18] dark:bg-[var(--accent)] dark:text-[var(--accent-foreground)] dark:hover:bg-[var(--accent-hover)]";

export default function CafePlusDialogFrame({ children, compact = false, confirmation = false, finalFocus }: {
  children: ReactNode;
  compact?: boolean;
  confirmation?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("cafe");
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[100] bg-[#20140e]/55 backdrop-blur-[3px]" />
      <Dialog.Popup
        finalFocus={finalFocus}
        className="fixed top-1/2 left-1/2 z-[101] max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[27rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[1.75rem] border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--foreground)] shadow-2xl"
      >
        {!confirmation && (
          <div className={`relative isolate flex items-end overflow-hidden bg-[#362317] px-5 text-white sm:px-6 ${compact ? "min-h-20 py-3" : "min-h-36 py-5 sm:min-h-44 sm:py-6"}`}>
            <Image alt="" src="/image/home-polaroid-2.jpg" fill sizes="(max-width: 450px) 96vw, 432px" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#211208]/95 via-[#211208]/48 to-[#211208]/22" />
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full border border-white/30 bg-black/25">
                <Ticket size={18} aria-hidden="true" />
              </span>
              <span className="text-sm font-bold tracking-wide">{t("plusPlanName")}</span>
            </div>
          </div>
        )}
        <Dialog.Close
          render={<button type="button" aria-label={t("detailNoticeClose")} />}
          className={cn(
            "absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2",
            confirmation
              ? "text-[var(--foreground-muted)] hover:bg-[var(--accent-light)] focus-visible:outline-[var(--accent)]"
              : "bg-black/55 text-white hover:bg-black/75 focus-visible:outline-white",
          )}
        >
          <X size={19} aria-hidden="true" />
        </Dialog.Close>
        <div className={confirmation ? undefined : compact ? "p-4 sm:p-5" : "p-5 sm:p-6"}>{children}</div>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
