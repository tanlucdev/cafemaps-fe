"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError, cafeDetailQuotaKey, getCafeDetailQuota, recordCafeDetailOpen,
  type CafeDetailQuota, type CafeOpenResult,
} from "@/apis/cafes";
import CafeQuotaNotice, { type QuotaNotice } from "@/components/cafe/CafeQuotaNotice";
import { useAuthState } from "@/components/layout/useAuthState";
import { AUTH_STORAGE_KEYS } from "@/constants/auth-keys";
import { usePathname, useRouter } from "@/i18n/navigation";
import { getAuthUser, refreshAuthUser } from "@/lib/auth-client";

const changeKey = "cafe-detail-quota-change";

function notifyTabs(kind: "open" | "paid") {
  try {
    localStorage.setItem(changeKey, `${kind}:${Date.now()}:${Math.random()}`);
  } catch {}
}

type QuotaContext = ReturnType<typeof useAuthState> & {
  quota?: CafeDetailQuota;
  showQuotaNotice: (notice: QuotaNotice, trigger: HTMLElement) => void;
  scope: string;
  readQuota: (force?: boolean) => Promise<CafeDetailQuota>;
  recordOpen: (slug: string, cafeId: string) => Promise<CafeOpenResult>;
  refreshPass: () => Promise<void>;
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
  const [notice, setNotice] = useState<QuotaNotice | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const noticeTrigger = useRef<HTMLElement>(null);
  useEffect(() => { setNoticeOpen(false); }, [pathname]);
  const showQuotaNotice = useCallback((notice: QuotaNotice, trigger: HTMLElement) => {
    noticeTrigger.current = trigger;
    setNotice(notice);
    setNoticeOpen(true);
  }, []);
  const { user, isAuthPending } = auth;
  const queryClient = useQueryClient();
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [pending, setPending] = useState<ReadonlyMap<string, string>>(() => new Map());
  const writes = useRef(new Map<string, Promise<CafeOpenResult>>());
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const userId = user?.id;
  const scope = JSON.stringify([userId, revision]);
  const activeScope = useRef(scope);

  useEffect(() => {
    activeScope.current = scope;
    return () => {
      queryClient.removeQueries({ queryKey: [...cafeDetailQuotaKey, scope] });
      queryClient.removeQueries({ queryKey: ["cafe-detail", scope] });
    };
  }, [scope, queryClient]);

  useEffect(() => {
    let token = localStorage.getItem(AUTH_STORAGE_KEYS.accessToken);
    const sync = () => {
      const next = localStorage.getItem(AUTH_STORAGE_KEYS.accessToken);
      if (next !== token) {
        token = next;
        setRevision((value) => value + 1);
      }
    };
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
  const passExpiry = user?.detailPassExpiresAt;
  const hasPass = Boolean(passExpiry && Date.parse(passExpiry) > now);
  const { data } = useQuery({ ...options(), enabled: !isAuthPending && !hasPass });
  const current = hasPass
    ? { status: "unlimited" as const, expiresAt: passExpiry! }
    : data;
  const expires = current && Date.parse(current.status === "unlimited" ? current.expiresAt : current.resetAt);
  const quota = expires && expires > now ? current : undefined;

  const readQuota = useCallback((force = false) =>
    queryClient.fetchQuery({ ...options(), ...(force && { staleTime: 0 }) }),
  [options, queryClient]);

  const syncPass = useCallback(async () => {
    const account = await refreshAuthUser();
    const expiresAt = account?.detailPassExpiresAt;
    if (activeScope.current !== scope) return;
    if (expiresAt && Date.parse(expiresAt) > Date.now()) {
      await queryClient.cancelQueries(options());
      if (activeScope.current === scope) queryClient.setQueryData(options().queryKey, { status: "unlimited", expiresAt });
    } else {
      await readQuota(true);
    }
  }, [options, queryClient, readQuota, scope]);

  const refreshPass = useCallback(async () => {
    await syncPass();
    notifyTabs("paid");
  }, [syncPass]);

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
    if (expires > now) timeout = setTimeout(refreshAtExpiry, Math.max(0, Math.min(expires - Date.now(), 2_147_483_647)));
    return () => clearTimeout(timeout);
  }, [expires, hasPass, now, readQuota, syncPass]);

  const recordOpen = useCallback((slug: string, cafeId: string) => {
    const key = JSON.stringify([scope, cafeId]);
    const existing = writes.current.get(key);
    if (existing) return existing;
    setPending((items) => new Map(items).set(key, cafeId));
    const token = localStorage.getItem(AUTH_STORAGE_KEYS.accessToken);
    const isCurrentSession = () => activeScope.current === scope && getAuthUser()?.id === userId &&
      localStorage.getItem(AUTH_STORAGE_KEYS.accessToken) === token;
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
          await queryClient.cancelQueries(options());
          if (isCurrentSession()) queryClient.setQueryData(options().queryKey, result.quota);
        }
        notifyTabs(result.quota.status === "unlimited" ? "paid" : "open");
        if (!isCurrentSession()) throw new Error("Cafe detail session changed");
        return result;
      } catch (error) {
        if (isCurrentSession()) void readQuota(true).catch(() => {});
        notifyTabs("open");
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
  }, [scope, userId, options, queryClient, readQuota]);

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
    if (!notice) return;
    setNoticeOpen(false);
    void refreshPass().catch(() => {}).then(() => router.push(`/cafe/${encodeURIComponent(notice.slug)}`));
  }, [notice, refreshPass, router]);

  return (
    <Context.Provider value={{ ...auth, quota: displayQuota, showQuotaNotice, scope, readQuota, recordOpen, refreshPass }}>
      {children}
      {notice && (
        <CafeQuotaNotice
          key={`${scope}:${notice.slug}`}
          open={noticeOpen}
          notice={notice}
          isSignedIn={Boolean(user)}
          trigger={noticeTrigger}
          onClose={closeNotice}
          onPaid={completeNoticeCheckout}
        />
      )}
    </Context.Provider>
  );
}
