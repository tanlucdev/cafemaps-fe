"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError, cafeDetailQuotaKey, getCafeDetailQuota, recordCafeDetailOpen,
  type CafeDetailQuota, type CafeOpenResult,
} from "@/apis/cafes";
import CafeQuotaNotice, { type QuotaNotice } from "@/components/cafe/CafeQuotaNotice";
import CafePaymentConfirmation from "@/components/cafe/CafePaymentConfirmation";
import type { CafeCheckout } from "@/apis/payments";
import { useAuthState } from "@/components/layout/useAuthState";
import { AUTH_STORAGE_KEYS } from "@/constants/auth-keys";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getAuthUser } from "@/lib/auth-client";
import { useCafePaymentStatus } from "./useCafePaymentStatus";

const changeKey = "cafe-detail-quota-change";
const confirmationKey = "cafe-plus-confirmed-orders";

function notifyTabs(kind: "open" | "paid") {
  try {
    localStorage.setItem(changeKey, `${kind}:${Date.now()}:${Math.random()}`);
  } catch {}
}

type QuotaContext = ReturnType<typeof useAuthState> & {
  quota?: CafeDetailQuota;
  quotaRefreshFailed: boolean;
  paymentConfirmationOpen: boolean;
  showQuotaNotice: (notice: QuotaNotice, trigger: HTMLElement) => void;
  scope: string;
  readQuota: (force?: boolean) => Promise<CafeDetailQuota>;
  recordOpen: (slug: string, cafeId: string) => Promise<CafeOpenResult>;
  refreshPass: () => Promise<void>;
  trackCheckout: (checkout: CafeCheckout) => void;
  payment: ReturnType<typeof useCafePaymentStatus>;
};

const Context = createContext<QuotaContext | null>(null);

export function useCafeDetailQuota() {
  const value = useContext(Context);
  if (!value) throw new Error("CafeDetailQuotaProvider is missing");
  return value;
}

export function CafeDetailQuotaProvider({ children }: { children: ReactNode }) {
  const auth = useAuthState();
  const router = useRouter();
  const pathname = usePathname();
  const [notice, setNotice] = useState<(QuotaNotice & { scope: string; pathname: string }) | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [confirmations, setConfirmations] = useState<{ scope: string; orders: number[] }>();
  const noticeTrigger = useRef<HTMLElement>(null);
  useEffect(() => { setNoticeOpen(false); }, [pathname]);
  const { user, isAuthPending } = auth;
  const queryClient = useQueryClient();
  const [session, setSession] = useState<{ token: string | null; revision: number; ready: boolean }>({ token: null, revision: 0, ready: false });
  const [now, setNow] = useState(Date.now);
  const [pending, setPending] = useState<ReadonlyMap<string, string>>(() => new Map());
  const writes = useRef(new Map<string, Promise<CafeOpenResult>>());
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const passSync = useRef<{ scope: string; request: Promise<CafeDetailQuota | undefined> }>(null);
  const userId = user?.id;
  const scope = JSON.stringify([userId, session.revision]);
  const confirmationOrder = confirmations?.scope === scope ? confirmations.orders[0] : undefined;
  const paymentConfirmationOpen = confirmationOrder !== undefined;
  const activeScope = useRef<string | null>(scope);
  const isCurrentSession = useCallback(() => activeScope.current === scope && getAuthUser()?.id === userId &&
    localStorage.getItem(AUTH_STORAGE_KEYS.accessToken) === session.token, [scope, session.token, userId]);
  const showQuotaNotice = useCallback((notice: QuotaNotice, trigger: HTMLElement) => {
    noticeTrigger.current = trigger;
    setNotice({ ...notice, scope, pathname });
    setNoticeOpen(true);
  }, [pathname, scope]);

  useEffect(() => {
    activeScope.current = scope;
    return () => {
      activeScope.current = null;
      queryClient.removeQueries({ queryKey: [...cafeDetailQuotaKey, scope] });
      queryClient.removeQueries({ queryKey: ["cafe-detail", scope] });
      queryClient.removeQueries({ queryKey: ["cafe-detail-media", scope] });
      queryClient.removeQueries({ queryKey: ["cafe-payment", scope] });
    };
  }, [scope, queryClient]);

  useEffect(() => {
    const sync = () => {
      const token = localStorage.getItem(AUTH_STORAGE_KEYS.accessToken);
      setSession((current) => current.ready && current.token === token ? current : { token, revision: current.revision + 1, ready: true });
    };
    sync();
    window.addEventListener("cafe-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("cafe-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const options = useCallback(() => queryOptions({
    queryKey: [...cafeDetailQuotaKey, scope],
    queryFn: ({ signal }) => getCafeDetailQuota(signal),
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  }), [scope]);
  const sessionReady = session.ready && (typeof window === "undefined" ||
    (localStorage.getItem(AUTH_STORAGE_KEYS.accessToken) === session.token && getAuthUser()?.id === userId));
  const { data, isError: quotaRefreshFailed } = useQuery({
    ...options(), enabled: !isAuthPending && sessionReady, staleTime: 30_000, refetchOnWindowFocus: true,
  });
  const current = isAuthPending || !sessionReady ? undefined : data;
  const hasPass = current?.status === "unlimited" && Date.parse(current.expiresAt) > now;
  const expires = current && Date.parse(current.status === "unlimited" ? current.expiresAt : current.resetAt);
  const quota = expires && expires > now ? current : undefined;

  const readQuota = useCallback((force = false) =>
    queryClient.fetchQuery({ ...options(), ...(force && { staleTime: 0 }) }),
  [options, queryClient]);

  const syncPass = useCallback(() => {
    if (passSync.current?.scope === scope) return passSync.current.request;
    const refresh = async () => {
      if (!isCurrentSession()) return;
      await queryClient.cancelQueries(options());
      if (!isCurrentSession()) return;
      return queryClient.fetchQuery({ ...options(), staleTime: 0, retry: 2 });
    };
    const request = refresh().finally(() => {
      if (passSync.current?.request === request) passSync.current = null;
    });
    passSync.current = { scope, request };
    return request;
  }, [isCurrentSession, options, queryClient, scope]);

  const refreshPass = useCallback(async () => {
    const result = await syncPass();
    if (result?.status === "unlimited" && isCurrentSession()) notifyTabs("paid");
  }, [isCurrentSession, syncPass]);

  const confirmPayment = useCallback((orderCode: number) => {
    const show = () => {
      if (!isCurrentSession()) return;
      try {
        const history = JSON.parse(localStorage.getItem(confirmationKey) ?? "[]");
        const orders = Array.isArray(history) ? history : [];
        if (orders.includes(orderCode)) return;
        localStorage.setItem(confirmationKey, JSON.stringify([...orders.slice(-23), orderCode]));
      } catch {}
      setConfirmations((current) => ({
        scope, orders: [...(current?.scope === scope ? current.orders : []), orderCode],
      }));
    };
    if (navigator.locks) void navigator.locks.request(confirmationKey, show).catch(show);
    else show();
  }, [isCurrentSession, scope]);
  const payment = useCafePaymentStatus(scope, isAuthPending ? undefined : userId ?? null,
    quota?.status === "unlimited", refreshPass, confirmPayment);
  const { track } = payment;
  const trackCheckout = useCallback((checkout: CafeCheckout) => {
    if (!isCurrentSession()) return;
    if (checkout.status === "paid") void refreshPass().catch(() => {});
    else track(checkout);
  }, [isCurrentSession, refreshPass, track]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== changeKey || !event.newValue) return;
      if (event.newValue.startsWith("paid:")) void syncPass().catch(() => {});
      else if (!hasPass) void readQuota(true).catch(() => {});
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [hasPass, readQuota, syncPass]);

  useEffect(() => {
    if (!expires) return;
    let timeout: ReturnType<typeof setTimeout>;
    const refreshAtExpiry = () => {
      const delay = expires - Date.now();
      if (delay > 0) timeout = setTimeout(refreshAtExpiry, Math.min(delay, 2_147_483_647));
      else {
        setNow(Date.now());
        if (hasPass) void syncPass().catch(() => {});
        else void readQuota(true).catch(() => {});
      }
    };
    if (expires > now) refreshAtExpiry();
    return () => clearTimeout(timeout);
  }, [expires, hasPass, now, readQuota, syncPass]);

  const recordOpen = useCallback((slug: string, cafeId: string) => {
    const key = JSON.stringify([scope, cafeId]);
    const existing = writes.current.get(key);
    if (existing) return existing;
    setPending((items) => new Map(items).set(key, cafeId));
    const write = async () => {
      try {
        if (!isCurrentSession()) throw new Error("Cafe detail session changed");
        const result = await recordCafeDetailOpen(slug).catch((error: unknown) => {
          if (isCurrentSession()
            && (error instanceof TypeError || (error instanceof ApiError && error.status === 408))) {
            return recordCafeDetailOpen(slug);
          }
          throw error;
        });
        if (isCurrentSession()) {
          if (passSync.current?.scope !== scope) await queryClient.cancelQueries(options());
          if (isCurrentSession()) queryClient.setQueryData<CafeDetailQuota>(options().queryKey, (current) => {
            if (current?.status === "unlimited" && Date.parse(current.expiresAt) > Date.now() &&
                result.quota.status !== "unlimited") return current;
            return result.quota;
          });
        }
        if (!isCurrentSession()) throw new Error("Cafe detail session changed");
        notifyTabs(result.quota.status === "unlimited" ? "paid" : "open");
        return result;
      } catch (error) {
        if (isCurrentSession()) {
          void readQuota(true).catch(() => {});
          notifyTabs("open");
        }
        throw error;
      } finally {
        writes.current.delete(key);
        setPending((items) => {
          const next = new Map(items);
          next.delete(key);
          return next;
        });
      }
    };
    const result = writeQueue.current.then(write);
    writeQueue.current = result.catch(() => {});
    writes.current.set(key, result);
    return result;
  }, [isCurrentSession, scope, options, queryClient, readQuota]);

  let displayQuota = quota;
  if (quota?.status === "limited" && pending.size) {
    const pendingIds = [...pending].filter(([key, id]) =>
      key === JSON.stringify([scope, id]) && !quota.openedCafeIds.includes(id),
    ).map(([, id]) => id);
    displayQuota = {
      ...quota,
      remaining: Math.max(0, quota.remaining - pendingIds.length),
      openedCafeIds: [...quota.openedCafeIds, ...pendingIds],
    };
  }

  const closeNotice = () => setNoticeOpen(false);
  const completeNoticeCheckout = useCallback(() => {
    if (!notice || notice.scope !== scope || notice.pathname !== pathname) return;
    setNoticeOpen(false);
    router.push(`/cafe/${encodeURIComponent(notice.slug)}`);
  }, [notice, pathname, router, scope]);

  return (
    <Context.Provider value={{ ...auth, quota: displayQuota, quotaRefreshFailed, paymentConfirmationOpen, showQuotaNotice, scope, readQuota, recordOpen, refreshPass, trackCheckout, payment }}>
      {children}
      {notice?.scope === scope && notice.pathname === pathname && (
        <CafeQuotaNotice
          key={`${scope}:${notice.slug}`}
          open={noticeOpen}
          suspended={paymentConfirmationOpen}
          hasPass={quota?.status === "unlimited"}
          notice={notice}
          isSignedIn={Boolean(user)}
          trigger={noticeTrigger}
          onClose={closeNotice}
          onPaid={completeNoticeCheckout}
        />
      )}
      {paymentConfirmationOpen && <CafePaymentConfirmation key={confirmationOrder} hasPass={quota?.status === "unlimited"} close={() => {
        setConfirmations((current) => current?.scope === scope
          ? { scope, orders: current.orders.filter((orderCode) => orderCode !== confirmationOrder) }
          : current);
      }} />}
    </Context.Provider>
  );
}
