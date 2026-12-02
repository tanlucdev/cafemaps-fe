"use client";

import { createContext, useCallback, useContext, useEffect, useEffectEvent, useLayoutEffect, useState, type ReactNode } from "react";
import { useLinkStatus } from "next/link";
import { usePathname } from "@/i18n/navigation";

const Context = createContext<{ scrollTop: number | null; show: (from: string) => () => void } | null>(null);

export function ContributeNavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [loading, setLoading] = useState<{ id: symbol; from: string; scrollTop: number } | null>(null);
  const show = useCallback((from: string) => {
    const id = Symbol();
    // Align the skeleton with the viewport without scrolling the current entry.
    setLoading({ id, from, scrollTop: window.scrollY });
    return () => setLoading((active) => active?.id === id ? null : active);
  }, []);

  useEffect(() => {
    const clear = () => setLoading(null);
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);

  const scrollTop = loading?.from === pathname ? loading.scrollTop : null;
  return <Context.Provider value={{ scrollTop, show }}>{children}</Context.Provider>;
}

export function useContributePendingScroll() {
  return useContext(Context)?.scrollTop ?? null;
}

export function ContributePendingSignal() {
  const pathname = usePathname();
  const { pending } = useLinkStatus();
  const show = useContext(Context)?.show;
  const begin = useEffectEvent(() => {
    if (pathname !== "/contribute") return show?.(pathname);
  });

  useLayoutEffect(() => {
    if (pending) return begin();
  }, [pending]);

  return null;
}
