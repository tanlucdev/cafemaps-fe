"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Dialog } from "@base-ui/react/dialog";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Heart, LoaderCircle, ScanLine } from "lucide-react";
import { ApiError } from "@/apis/http";
import { cafePassPricingQueryKey, completeMockCafeCheckout, getCafePassPricing, startCafeCheckout } from "@/apis/payments";
import { checkoutSecondsRemaining } from "@/apis/payments/checkout-timing";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { AUTH_STORAGE_KEYS } from "@/constants/auth-keys";
import { cn } from "@/lib/utils";
import { saveAuthReturnUrl, savePlusCheckoutAfterAuth } from "@/lib/auth-client";
import CafePlusDialogFrame, { CafePlusStepMascot, plusPrimaryAction } from "./CafePlusDialogFrame";

export default function CafePaymentDialog({
  cafeSlug,
  requiresLogin,
  explicitCheckout = false,
  embedded = false,
  onComparePlans,
  initiallyOpen = true,
  triggerClassName,
  triggerSuffix,
}: {
  cafeSlug?: string;
  requiresLogin: boolean;
  explicitCheckout?: boolean;
  embedded?: boolean;
  onComparePlans?: () => void;
  initiallyOpen?: boolean;
  triggerClassName?: string;
  triggerSuffix?: ReactNode;
}) {
  const t = useTranslations("cafe");
  const format = useFormatter();
  const locale = useLocale();
  const { isAuthPending, payment, quota, quotaRefreshFailed, paymentConfirmationOpen, trackCheckout, refreshPass } = useCafeDetailQuota();
  const [open, setOpen] = useState(initiallyOpen);
  const [now, setNow] = useState(0);
  const checkout = useMutation({
    mutationFn: () => startCafeCheckout(locale),
    onSuccess: (result) => { setNow(Date.now()); trackCheckout(result); },
  });
  const hasAutoStarted = useRef(false);
  const paymentTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (embedded) paymentTitle.current?.focus(); }, [embedded]);
  const start = checkout.mutate;

  useEffect(() => {
    if (requiresLogin || hasAutoStarted.current) return;
    if (!embedded && (!explicitCheckout || sessionStorage.getItem(AUTH_STORAGE_KEYS.plusCheckout) !== cafeSlug)) return;
    // Start after the mutation observer has subscribed, including during development remounts.
    const scheduled = window.setTimeout(() => {
      hasAutoStarted.current = true;
      if (!embedded) sessionStorage.removeItem(AUTH_STORAGE_KEYS.plusCheckout);
      start();
    }, 0);
    return () => window.clearTimeout(scheduled);
  }, [requiresLogin, embedded, explicitCheckout, cafeSlug, start]);

  const order = checkout.data?.status === "pending" ? checkout.data : null;
  const status = order?.orderCode === payment.orderCode ? payment.status : undefined;
  const completeMock = useMutation({ mutationFn: completeMockCafeCheckout });
  const paid = (order && payment.paid) || checkout.data?.status === "paid" || completeMock.data?.status === "paid";
  const hasPlus = Boolean(order && quota?.status === "unlimited");
  const checkoutFinished = paid || hasPlus;
  const expiresAt = order ? Date.parse(order.expiresAt) : 0;
  const secondsLeft = checkoutSecondsRemaining(expiresAt, now);
  const { data: pricing } = useQuery({
    queryKey: [...cafePassPricingQueryKey, locale],
    queryFn: ({ signal }) => getCafePassPricing(locale, signal),
    enabled: open && !order && !checkoutFinished && !embedded && !checkout.isPending,
    staleTime: 0,
    retry: false,
  });
  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setNow(Date.now());
    setOpen(nextOpen);
  }

  const unavailable = checkout.error instanceof ApiError && checkout.error.status === 503;
  const offerReserved = checkout.error instanceof ApiError && checkout.error.code === "CAFE_LAUNCH_OFFER_RESERVED";
  const preparing = checkout.error instanceof ApiError && checkout.error.code === "CAFE_CHECKOUT_PREPARING";
  const localeMismatch = checkout.error instanceof ApiError && checkout.error.code === "CAFE_CHECKOUT_LOCALE_MISMATCH";
  const rateLimited = checkout.error instanceof ApiError && checkout.error.status === 429;
  const expired = !checkoutFinished && (Boolean(order && secondsLeft === 0) ||
    status === "expired" || completeMock.data?.status === "expired");
  const showQr = order && secondsLeft > 0 && !checkoutFinished && !expired;
  const statusError = showQr && order.orderCode === payment.orderCode && payment.isError;
  const price = order?.amount ??
    (pricing && (pricing.launchRemaining > 0 ? pricing.launchPrice : pricing.standardPrice));
  const bankAmount = price === undefined ? "" : format.number(price, {
    style: "currency",
    currency: "VND",
    currencyDisplay: locale === "en" ? "code" : "narrowSymbol",
  });
  const displayUsd = order ? order.displayUsd : pricing?.displayUsd;
  const showUsd = locale === "en" && displayUsd !== undefined;
  const amount = showUsd ? `$${displayUsd}` : bankAmount;
  const label = requiresLogin ? t("paymentSignIn") :
    bankAmount ? t("paymentPayAmount", { amount: bankAmount }) : t("paymentStart");
  const returnUrl = cafeSlug
    ? `/${locale}/cafe/${encodeURIComponent(cafeSlug)}?checkout=pass`
    : undefined;
  const pricingHref = {
    pathname: "/pricing",
    query: { cafe: cafeSlug },
    hash: "pass-plan",
  };

  useEffect(() => {
    if (!open || !showQr) return;

    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 1000);
    const deadline = window.setTimeout(tick, Math.max(0, expiresAt - Date.now()));
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(deadline);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [expiresAt, open, showQr]);

  const creating = checkout.isPending || (embedded && !checkout.isError && !checkout.data);
  const body = (
    <div className="space-y-4">
      <header>
        <div className="flex items-center justify-between gap-2">
          <Dialog.Title ref={paymentTitle} tabIndex={embedded ? -1 : undefined} className="text-xl leading-tight font-black tracking-tight outline-none sm:text-2xl">
            {t(paid ? "paymentConfirmed" : hasPlus ? "plusPlanName" : showQr ? "paymentScanTitle" : creating ? "paymentCreating" : "paymentTitle")}
          </Dialog.Title>
          {!creating && !checkoutFinished && <CafePlusStepMascot step={showQr ? "qr" : "offer"} />}
        </div>
        <Dialog.Description className="mt-1.5 text-sm leading-relaxed text-[var(--foreground-muted)]">
          {t(hasPlus ? "paymentBenefit" : paid ? quotaRefreshFailed ? "paymentSyncError" : "paymentSyncing" : showQr ? order.mock ? "paymentMockNotice" : "paymentScan" : explicitCheckout || embedded || !cafeSlug ? "paymentCheckoutOffer" : "paymentOffer")}
        </Dialog.Description>
        {amount && <p className="mt-2 text-sm font-bold tabular-nums">{t("paymentPricePeriod", { amount })}</p>}
        {showUsd && <p className="mt-1 text-sm text-[var(--foreground-muted)]">{t("paymentBankAmount", { amount: bankAmount })}</p>}
        {!checkoutFinished && !showQr && !creating && <p className="mt-1 text-sm text-[var(--foreground-muted)]">{t("paymentBenefit")}</p>}
      </header>

      {creating && (
        <div role="status" aria-label={t("paymentCreating")} className="mx-auto grid aspect-square w-full max-w-44 place-items-center rounded-2xl bg-[var(--background-secondary)]">
          <LoaderCircle size={26} className="motion-safe:animate-spin text-[var(--focus)]" aria-hidden="true" />
        </div>
      )}

      {!checkoutFinished && !showQr && !creating && !embedded && (
        <p className="flex items-start gap-2 text-sm leading-relaxed text-[var(--foreground-muted)]">
          <Heart size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
          {t("paymentSupport")}
        </p>
      )}

      {showQr && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-3 text-center">
          <div className="mx-auto w-full max-w-48 rounded-xl bg-white p-2 shadow-sm ring-1 ring-[var(--border)]">
            <Image
              src={order.qrImage}
              alt={t(order.mock ? "paymentMockQr" : "paymentQrAlt", { amount: bankAmount })}
              width={256}
              height={256}
              unoptimized
              className="aspect-square h-auto w-full [image-rendering:pixelated]"
            />
          </div>
          <p role="timer" className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold tabular-nums text-[var(--foreground)]">
            <ScanLine size={14} aria-hidden />
            {t("paymentExpiresTime", {
              time: `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`,
            })}
          </p>
        </div>
      )}
      <div role="status" className={showQr ? "flex items-center justify-center gap-2 text-center text-xs font-semibold text-[var(--foreground-muted)]" : "text-sm text-[var(--foreground-muted)] empty:hidden"}>
        {showQr && <><span className="size-1.5 shrink-0 rounded-full bg-[var(--sage)]" aria-hidden />{t(statusError ? "paymentStatusRetrying" : "paymentPending")}</>}
        {expired && t("paymentExpired")}
        {completeMock.isError && t("paymentMockError")}
        {checkout.isError && t(
          localeMismatch ? "paymentLocaleMismatch" : preparing ? "paymentPreparing" : rateLimited ? "paymentRateLimited" :
          offerReserved ? "paymentOfferReserved" : unavailable ? "paymentUnavailable" : "paymentError",
        )}
      </div>
      <div className={`gap-2 ${showQr ? "grid auto-cols-fr grid-flow-col [&>*]:h-auto [&>*]:px-2 [&>*]:py-2 [&>*]:whitespace-normal" : "flex flex-wrap justify-end"}`}>
        <Dialog.Close render={<Button type="button" variant="outline" className="min-h-11 rounded-xl border-[var(--border)] bg-transparent px-4 font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--accent-light)]" />}>
          {t("paymentLater")}
        </Dialog.Close>
        {checkoutFinished ? !hasPlus && quotaRefreshFailed && <Button type="button" variant="ghost" className={plusPrimaryAction} onClick={() => void refreshPass().catch(() => {})}>
          {t("detailRetry")}
        </Button> : requiresLogin ? (
          <Link
            href={returnUrl ? { pathname: "/login", query: { returnUrl } } : "/login"}
            className={cn(buttonVariants({ variant: "ghost" }), plusPrimaryAction)}
            onNavigate={cafeSlug && returnUrl ? () => savePlusCheckoutAfterAuth(cafeSlug, returnUrl) : saveAuthReturnUrl}
          >
            {label}
          </Link>
        ) : showQr && order.mock ? (
          <Button
            type="button"
            variant="ghost"
            className={plusPrimaryAction}
            disabled={completeMock.isPending || completeMock.data?.status === "paid"}
            onClick={() => completeMock.mutate(order.orderCode)}
          >
            {t("paymentMockComplete")}
          </Button>
        ) : showQr && order.checkoutUrl ? (
          <a href={order.checkoutUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "ghost" }), plusPrimaryAction)}>
            {t("paymentOpenPayos")} <ArrowUpRight size={15} aria-hidden />
          </a>
        ) : !creating && (
          <Button type="button" variant="ghost"
            className={plusPrimaryAction} disabled={checkout.isPending} onClick={() => { completeMock.reset(); checkout.mutate(); }}>
            {expired ? t("paymentRenewQr") : checkout.isError ? t("detailRetry") : label}
          </Button>
        )}
      </div>
      {cafeSlug && !checkoutFinished && !showQr && !creating && (
        <Link href={pricingHref} prefetch={false} onNavigate={onComparePlans} className="block w-fit rounded-sm text-sm font-semibold text-[var(--foreground)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
          {t("paymentComparePlans")}
        </Link>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <Dialog.Root open={open && !paymentConfirmationOpen} onOpenChange={handleOpenChange}>
      <Dialog.Trigger render={<Button type="button" className={triggerClassName} disabled={!cafeSlug && isAuthPending} />}>
        <span>{label}</span>{triggerSuffix}
      </Dialog.Trigger>
      <CafePlusDialogFrame>{body}</CafePlusDialogFrame>
    </Dialog.Root>
  );
}
