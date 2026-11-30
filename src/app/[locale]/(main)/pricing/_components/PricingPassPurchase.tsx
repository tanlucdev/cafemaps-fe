"use client";

import CafePaymentDialog from "@/app/[locale]/(main)/cafe/[slug]/_components/CafePaymentDialog";
import { useAuthState } from "@/components/layout/useAuthState";

const noop = () => undefined;

export default function PricingPassPurchase() {
  const { isLoggedIn } = useAuthState();

  return (
    <CafePaymentDialog
      requiresLogin={!isLoggedIn}
      onPaid={noop}
      initiallyOpen={false}
      triggerClassName="mt-5 min-h-12 w-full rounded-xl bg-[var(--accent)] px-5 text-base font-extrabold text-[var(--accent-foreground)] shadow-[var(--shadow-warm)] transition-[transform,background-color,box-shadow] duration-150 hover:bg-[color-mix(in_srgb,var(--accent)_86%,white)] hover:shadow-lg focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.98] motion-reduce:transition-none"
    />
  );
}
