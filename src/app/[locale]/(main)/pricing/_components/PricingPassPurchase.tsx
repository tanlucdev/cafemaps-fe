"use client";

import { ArrowRight } from "lucide-react";
import CafePaymentDialog from "@/components/cafe/CafePaymentDialog";
import styles from "../pricing.module.css";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import { useTranslations } from "next-intl";

export default function PricingPassPurchase() {
  const t = useTranslations("cafe");
  const { isLoggedIn, quota, scope } = useCafeDetailQuota();

  if (quota?.status === "unlimited") {
    return <p role="status" className="py-3 font-semibold">{t("paymentActivePricing")}</p>;
  }

  return (
    <CafePaymentDialog
      key={scope}
      requiresLogin={!isLoggedIn}
      initiallyOpen={false}
      triggerClassName={styles.purchase}
      triggerSuffix={<span className={styles.purchaseIcon}><ArrowRight aria-hidden="true" size={17} strokeWidth={2.4} /></span>}
    />
  );
}
