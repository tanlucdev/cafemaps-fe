"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import CafePlusDialogFrame from "./CafePlusDialogFrame";

export default function CafePaymentConfirmation({ hasPass, close }: { hasPass: boolean; close: () => void }) {
  const t = useTranslations("cafe");
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
      <CafePlusDialogFrame confirmation>
        <div className="bg-[radial-gradient(ellipse_at_top,var(--accent-light),transparent_75%)] px-5 pt-7 pb-6 text-center sm:px-8 sm:pt-8 sm:pb-8">
          <div className="mx-auto mb-4 w-fit rounded-full bg-[#f4e7d6] p-1.5 ring-1 ring-[#e9d9c5] dark:bg-[#594436] dark:ring-[#705640]">
            <Image
              src="/image/plus-latte-heart.webp"
              alt=""
              width={240}
              height={240}
              className="size-[4.25rem] rounded-full object-cover sm:size-20"
              sizes="(min-width: 640px) 80px, 68px"
            />
          </div>
          <Dialog.Description className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--accent-light)] py-1.5 pr-3 pl-2 text-sm font-bold text-[var(--foreground)]">
            <span className="grid size-6 place-items-center rounded-full bg-[#ecdbc6] text-[#69482f] dark:bg-[#624b39] dark:text-[#fff0de]">
              <Check size={15} strokeWidth={2.75} aria-hidden="true" />
            </span>
            {t("paymentSuccess")}
          </Dialog.Description>
          <Dialog.Title className="mx-auto mt-4 max-w-[20ch] text-[1.625rem] leading-tight font-black tracking-tight text-balance sm:text-[2rem]">
            {t("paymentSuccessThanks")}
          </Dialog.Title>
          <p role="status" className="mt-3 min-h-6 text-sm leading-relaxed text-balance text-[var(--foreground-muted)] sm:text-base">
            {hasPass && t("paymentSuccessAccess")}
          </p>
          <Dialog.Close render={<Button type="button" variant="ghost" className="mt-6 min-h-12 w-full rounded-xl border-[#ddc2a4] bg-[#efdfcc] font-bold text-[#553723] hover:bg-[#e8d2b8] hover:text-[#553723] dark:border-[#80634c] dark:bg-[#574333] dark:text-[#fff0de] dark:hover:bg-[#644d3a] dark:hover:text-[#fff0de]" />}>
            {t("paymentSuccessContinue")}
          </Dialog.Close>
        </div>
      </CafePlusDialogFrame>
    </Dialog.Root>
  );
}
