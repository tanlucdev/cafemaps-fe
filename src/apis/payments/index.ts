import { apiFetch } from "@/apis/http";

export type PendingCheckout = {
  status: "pending";
  orderCode: number;
  amount: number;
  displayUsd?: number;
  expiresAt: string;
  checkoutUrl: string | null;
  mock: boolean;
  qrImage: string;
};

export type CafeCheckout = PendingCheckout | { status: "paid" };

export const cafePassPricingQueryKey = ["cafe-pass-pricing"] as const;

export function getCafePassPricing(locale: string, signal?: AbortSignal) {
  return apiFetch<{
    launchPrice: number;
    standardPrice: number;
    launchLimit: number;
    launchRemaining: number;
    displayUsd?: number;
  }>(`/payments/cafe-detail/pricing?locale=${encodeURIComponent(locale)}`, { cache: "no-store", signal });
}

export function startCafeCheckout(locale: string) {
  return apiFetch<CafeCheckout>(`/payments/cafe-detail?locale=${encodeURIComponent(locale)}`, {
    method: "POST",
    cache: "no-store",
  });
}

export function getCafeCheckoutStatus(orderCode: number, signal: AbortSignal) {
  return apiFetch<{ status: "pending" | "paid" | "expired" }>(
    `/payments/cafe-detail/${orderCode}`,
    { cache: "no-store", signal },
  );
}

export function completeMockCafeCheckout(orderCode: number) {
  return apiFetch<{ status: "paid" | "expired" }>(
    `/payments/cafe-detail/${orderCode}/mock-complete`,
    { method: "POST", cache: "no-store" },
  );
}
