"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Bookmark, Check, Coffee, MessageCircle } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { RefObject } from "react";
import CafePlusDialogFrame from "@/components/cafe/CafePlusDialogFrame";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { type CafeSignupAction } from "@/lib/cafe-signup-preview";

export default function CafeSignupInvite({
  open,
  action,
  onClose,
  onContinue,
  trigger,
  slug,
}: {
  open: boolean;
  action: CafeSignupAction;
  onClose: () => void;
  onContinue?: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
  slug: string;
}) {
  const locale = useLocale();
  const t = useTranslations("cafeSignupPreview");
  const cafe = useTranslations("cafe");
  const auth = useTranslations("auth");
  const query = { returnUrl: `/${locale}/cafe/${encodeURIComponent(slug)}?signupAction=${action}` };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <CafePlusDialogFrame compact finalFocus={action === "entry" ? undefined : trigger} backdropClassName="fixed inset-0 z-[100] bg-[#20140e]/40">
        <div className="mb-4 flex items-center [@media(max-height:700px)]:mb-2 gap-2 pr-12 text-sm font-bold text-(--foreground-muted)">
          <Coffee size={16} aria-hidden="true" />
          Cafe Maps
        </div>
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Dialog.Title className="text-2xl leading-tight font-black tracking-tight [@media(max-height:700px)]:text-xl">
              {t(`${action}Title`)}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-(--foreground-muted) [@media(max-height:700px)]:mt-1">
              {t(`${action}Body`)}
            </Dialog.Description>
          </div>
          <Image src="/image/logo-icon-transparent.png" alt="" width={64} height={64} className="size-[3.25rem] shrink-0 sm:size-16" />
        </header>
        <ul className="mt-4 space-y-2 text-sm leading-5 text-(--foreground) [@media(max-height:700px)]:mt-3 [@media(max-height:700px)]:space-y-1">
          <li className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#f5e5ce] text-[#8a4d23] dark:bg-[#59412e] dark:text-[#f0bd7d]">
              <Bookmark size={16} aria-hidden="true" />
            </span>
            {t("benefitSaved")}
          </li>
          <li className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#f5e5ce] text-[#8a4d23] dark:bg-[#59412e] dark:text-[#f0bd7d]">
              <Check size={17} aria-hidden="true" />
            </span>
            {t("benefitVisited")}
          </li>
          <li className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#f5e5ce] text-[#8a4d23] dark:bg-[#59412e] dark:text-[#f0bd7d]">
              <MessageCircle size={16} aria-hidden="true" />
            </span>
            {t("benefitReview")}
          </li>
        </ul>
        <Link
          href={{ pathname: "/register", query }}
          className="mt-5 flex min-h-12 w-full touch-manipulation items-center justify-center rounded-full bg-(--accent) px-4 py-2 text-center text-base leading-5 font-bold text-(--accent-foreground) transition-[background-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) active:scale-[0.98] [@media(hover:hover)]:hover:bg-[#a86116] [@media(hover:hover)]:hover:text-white [@media(max-height:700px)]:mt-3 dark:[@media(hover:hover)]:hover:bg-[#f0bd7d] dark:[@media(hover:hover)]:hover:text-[#24211d]"
        >
          {t("register")}
        </Link>
        <p className="mt-2 text-center text-sm text-(--foreground-muted)">
          {auth("hasAccount")}{" "}
          <Link
            href={{ pathname: "/login", query }}
            className="inline-flex min-h-11 items-center rounded-md font-bold text-(--foreground) underline decoration-(--border) underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
          >
            {t("login")}
          </Link>
        </p>
        <Dialog.Close onClick={onContinue} render={<Button variant="ghost" className="mx-auto flex min-h-11 rounded-full px-4 text-(--foreground-muted)" type="button" />}>
          {cafe("paymentLater")}
        </Dialog.Close>
      </CafePlusDialogFrame>
    </Dialog.Root>
  );
}
