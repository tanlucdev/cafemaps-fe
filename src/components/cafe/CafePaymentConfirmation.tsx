"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import CafePlusDialogFrame, { plusPrimaryAction } from "./CafePlusDialogFrame";

export default function CafePaymentConfirmation({ hasPass, close }: { hasPass: boolean; close: () => void }) {
  const t = useTranslations("cafe");
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
      <CafePlusDialogFrame confirmation>
        <div className="text-center">
          <Image
            src="/image/plus-payment-mascot.webp"
            alt=""
            width={160}
            height={160}
            sizes="(min-width: 640px) 144px, 112px"
            className="mx-auto mb-3 size-28 sm:size-36"
          />
          <Dialog.Description className="sr-only">{t("paymentSuccess")}</Dialog.Description>
          <Dialog.Title className="mx-auto max-w-[20ch] text-[1.625rem] leading-tight font-black tracking-tight text-balance sm:text-[2rem]">
            {t("paymentSuccessThanks")}
          </Dialog.Title>
          <p role="status" className="text-sm leading-relaxed text-balance text-[var(--foreground-muted)] not-empty:mt-2 sm:text-base">
            {hasPass && t("paymentSuccessAccess")}
          </p>
          <Dialog.Close render={<Button type="button" variant="ghost" className={`${plusPrimaryAction} mt-5 min-h-12 w-full justify-between text-base`} />}>
            {t("paymentSuccessContinue")}
            <ArrowRight className="size-[18px]" aria-hidden="true" />
          </Dialog.Close>
        </div>
      </CafePlusDialogFrame>
    </Dialog.Root>
  );
}
