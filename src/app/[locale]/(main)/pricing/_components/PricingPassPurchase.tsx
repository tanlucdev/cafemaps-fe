"use client";

import { ArrowRight } from "lucide-react";
import CafePaymentDialog from "@/app/[locale]/(main)/cafe/[slug]/_components/CafePaymentDialog";
import styles from "../pricing.module.css";
import { useAuthState } from "@/components/layout/useAuthState";

const noop = () => undefined;

export default function PricingPassPurchase() {
  const { isLoggedIn } = useAuthState();

  return (
    <CafePaymentDialog
      requiresLogin={!isLoggedIn}
      onPaid={noop}
      initiallyOpen={false}
      triggerClassName={styles.purchase}
      triggerSuffix={<span className={styles.purchaseIcon}><ArrowRight aria-hidden="true" size={17} strokeWidth={2.4} /></span>}
    />
  );
}
