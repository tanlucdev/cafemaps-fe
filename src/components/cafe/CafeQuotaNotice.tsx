"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, Heart, Images } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type RefObject } from "react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Link, usePathname } from "@/i18n/navigation";
import { savePlusCheckoutAfterAuth } from "@/lib/auth-client";
import CafePaymentDialog from "./CafePaymentDialog";
import CafePlusDialogFrame, { CafePlusStepMascot, plusPrimaryAction } from "./CafePlusDialogFrame";

export type QuotaNotice = { reason: "login" | "quota"; slug: string };

export default function CafeQuotaNotice({ open, suspended, hasPass, notice, isSignedIn, trigger, onClose, onPaid }: {
  open: boolean;
  suspended: boolean;
  hasPass: boolean;
  notice: QuotaNotice;
  isSignedIn: boolean;
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
  onPaid: () => void;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("cafe");
  const [paying, setPaying] = useState(false);
  const returnUrl = `/${locale}/cafe/${encodeURIComponent(notice.slug)}?checkout=pass`;
  const actionClass = `${plusPrimaryAction} min-h-12 w-full justify-between text-base`;

  useEffect(() => {
    if (open && paying && isSignedIn && hasPass) onPaid();
  }, [hasPass, isSignedIn, onPaid, open, paying]);

  const close = () => {
    setPaying(false);
    onClose();
  };

  return (
    <Dialog.Root open={open && !suspended} onOpenChange={(nextOpen) => { if (!nextOpen) close(); }}>
      <CafePlusDialogFrame finalFocus={trigger}>
        {paying && isSignedIn ? (
          <CafePaymentDialog cafeSlug={notice.slug} requiresLogin={false} onComparePlans={close} embedded />
        ) : (
          <>
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Dialog.Title className="text-2xl leading-tight font-black tracking-tight">
                  {t("detailNoticeTitle")}
                </Dialog.Title>
                <Dialog.Description className="mt-2 text-sm leading-relaxed text-[var(--foreground-muted)]">
                  {t(!isSignedIn && notice.reason === "login" ? "detailNoticeLogin" : "detailNoticeQuota")}
                </Dialog.Description>
              </div>
              <CafePlusStepMascot step="offer" />
            </header>
            <div className="my-4 space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-3">
              <p className="flex items-start gap-2.5 text-sm font-semibold">
                <Images size={16} className="mt-0.5 shrink-0 text-[var(--focus)] dark:text-[var(--accent)]" aria-hidden="true" />
                {t("detailNoticeBenefit")}
              </p>
              <p className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--foreground-muted)]">
                <Heart size={16} className="mt-0.5 shrink-0 text-[var(--focus)] dark:text-[var(--accent)]" aria-hidden="true" />
                {t("paymentSupport")}
              </p>
            </div>
            {isSignedIn ? (
              <Button type="button" variant="ghost" className={actionClass} onClick={() => setPaying(true)}>
                {t("paymentStart")}
                <ArrowRight size={18} aria-hidden="true" />
              </Button>
            ) : (
              <Link
                href={{ pathname: "/login", query: { returnUrl } }}
                prefetch={false}
                onNavigate={() => savePlusCheckoutAfterAuth(notice.slug, returnUrl)}
                className={buttonVariants({ variant: "ghost", className: actionClass })}
              >
                {t("paymentSignIn")}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            )}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3">
              <Dialog.Close render={<Button variant="ghost" className="min-h-11 px-3" type="button" />}>
                {t("paymentLater")}
              </Dialog.Close>
              <Link
                href={{ pathname: "/pricing", query: { cafe: notice.slug }, hash: "pass-plan" }}
                prefetch={false}
                onNavigate={pathname === "/pricing" ? close : undefined}
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                {t("detailNoticeSeePass")}
              </Link>
            </div>
          </>
        )}
      </CafePlusDialogFrame>
    </Dialog.Root>
  );
}
