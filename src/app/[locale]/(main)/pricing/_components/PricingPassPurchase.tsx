"use client";

import CafePaymentDialog from "@/app/[locale]/(main)/cafe/[slug]/_components/CafePaymentDialog";
import { useAuthState } from "@/components/layout/useAuthState";

export default function PricingPassPurchase() {
  const { isLoggedIn } = useAuthState();

  return <CafePaymentDialog cafeSlug="" requiresLogin={!isLoggedIn} onPaid={() => {}} initiallyOpen={false} />;
}
