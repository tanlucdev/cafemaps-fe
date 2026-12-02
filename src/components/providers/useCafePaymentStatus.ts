import { useCallback, useEffect, useRef, useState } from "react";
import { queryOptions, useQueries, useQueryClient } from "@tanstack/react-query";
import { getCafeCheckoutStatus, type PendingCheckout } from "@/apis/payments";
import { paymentStatusInterval } from "@/apis/payments/checkout-timing";

const storageKey = "cafe-plus-tracked-checkout";
const maxOrders = 6; // Matches the backend's hourly checkout limit.
type Order = { orderCode: number; expiresAt: number; startedScope?: string };
type TrackedOrders = { userId: string; orders: Order[] };
const noOrders: Order[] = [];

function pollInterval(order: Order) {
  return paymentStatusInterval(order.orderCode, order.expiresAt, Date.now());
}

function readTrackedOrders(): TrackedOrders | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (typeof saved?.userId !== "string" || !Array.isArray(saved.orders)) return;
    const orders = (saved.orders as Order[]).slice(0, maxOrders).filter((order) =>
      Number.isSafeInteger(order?.orderCode) && order.orderCode > 0 &&
      Number.isFinite(order.expiresAt) && pollInterval(order));
    return { userId: saved.userId, orders };
  } catch {}
}

function saveTrackedOrders(tracked?: TrackedOrders) {
  try {
    if (tracked) sessionStorage.setItem(storageKey, JSON.stringify({
      userId: tracked.userId,
      orders: tracked.orders.map(({ orderCode, expiresAt }) => ({ orderCode, expiresAt })),
    }));
    else sessionStorage.removeItem(storageKey);
  } catch {}
}

export function useCafePaymentStatus(
  scope: string,
  userId: string | null | undefined,
  hasPass: boolean,
  refreshPass: () => Promise<void>,
  onConfirmed: (orderCode: number) => void,
) {
  const queryClient = useQueryClient();
  const [tracked, setTracked] = useState(readTrackedOrders);
  const observedUser = useRef<string | null>(null);
  const pendingHere = useRef(new Set<string>());
  const notified = useRef(new Set<string>());
  const orders = tracked && tracked.userId === userId ? tracked.orders : noOrders;
  const queryKey = useCallback((orderCode: number) => ["cafe-payment", scope, orderCode] as const, [scope]);
  const results = useQueries({
    queries: orders.map((order) => queryOptions({
      queryKey: queryKey(order.orderCode),
      queryFn: ({ signal }) => getCafeCheckoutStatus(order.orderCode, signal),
      enabled: (query) => Boolean(pollInterval(order)) && (!hasPass || order.startedScope === scope ||
        query.state.data?.status === "pending" || query.state.data?.status === "expired"),
      staleTime: (query) => query.state.data?.status === "paid" ? Infinity : 0,
      retry: false,
      refetchOnWindowFocus: (query) => query.state.data?.status !== "paid" && Boolean(pollInterval(order)),
      refetchOnReconnect: (query) => query.state.data?.status !== "paid" && Boolean(pollInterval(order)),
      refetchInterval: (query) => query.state.data?.status !== "paid" && pollInterval(order),
    })),
  });
  const paid = results.some(({ data }) => data?.status === "paid");

  useEffect(() => {
    orders.forEach(({ orderCode }, index) => {
      const status = results[index]?.data?.status;
      const key = JSON.stringify(queryKey(orderCode));
      if (status === "pending" || status === "expired") pendingHere.current.add(key);
      if (status !== "paid" || !pendingHere.current.has(key) || notified.current.has(key)) return;
      notified.current.add(key);
      onConfirmed(orderCode);
    });
  }, [onConfirmed, orders, queryKey, results]);

  useEffect(() => {
    if (!orders.length) return;
    const check = () => {
      for (const order of orders) {
        if (pollInterval(order) &&
            queryClient.getQueryData<Awaited<ReturnType<typeof getCafeCheckoutStatus>>>(queryKey(order.orderCode))?.status !== "paid") {
          void queryClient.refetchQueries({ queryKey: queryKey(order.orderCode), exact: true }, { cancelRefetch: false });
        }
      }
    };
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [orders, queryClient, queryKey]);

  useEffect(() => {
    if (paid) void refreshPass().catch(() => {});
  }, [paid, refreshPass]);

  useEffect(() => {
    if (userId === undefined) return;
    const wasSignedIn = observedUser.current !== null;
    observedUser.current = userId;
    if (!tracked) return;
    if ((userId || wasSignedIn) && userId !== tracked.userId) {
      saveTrackedOrders();
      setTracked(undefined);
    } else if (userId === tracked.userId && hasPass) {
      saveTrackedOrders();
    }
  }, [hasPass, tracked, userId]);

  const track = useCallback((checkout: PendingCheckout) => {
    if (!userId) return;
    pendingHere.current.add(JSON.stringify(queryKey(checkout.orderCode)));
    const nextOrder = { orderCode: checkout.orderCode, expiresAt: Date.parse(checkout.expiresAt), startedScope: scope };
    const previous = orders.filter((order) => order.orderCode !== checkout.orderCode && pollInterval(order));
    const next = { userId, orders: [nextOrder, ...previous].slice(0, maxOrders) };
    saveTrackedOrders(next);
    setTracked(next);
  }, [orders, queryKey, scope, userId]);

  return { orderCode: orders[0]?.orderCode, status: results[0]?.data?.status, isError: results[0]?.isError, paid, track };
}
