"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { getSimilarCafes } from "@/apis/chains";
import CafeCard from "@/components/cafe/CafeCard";
import type { SimilarCafe } from "@/types/cafe";

export function NearViewport({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "300px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref}>{visible ? children : null}</div>;
}

export function SimilarCafes({ slug, locale }: { slug: string; locale: string }) {
  const [similar, setSimilar] = useState<SimilarCafe[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void getSimilarCafes(slug, locale, controller.signal).then(setSimilar).catch(() => {});
    return () => controller.abort();
  }, [slug, locale]);
  if (!similar.length) return null;
  return (
    <section className="mx-auto mt-8 w-full max-w-full">
      <h2 className="mb-4 text-2xl font-black">{locale === "vi" ? "Gợi ý cùng vibe" : "Similar vibe"}</h2>
      <div className="similar-marquee" tabIndex={0}>
        <div className="similar-marquee-track flex flex-nowrap">
          {[false, true].map((duplicate) => (
            <div key={String(duplicate)} className="similar-marquee-group" aria-hidden={duplicate || undefined} inert={duplicate || undefined}>
              {similar.map((item, index) => (
                <div key={item.cafe.id} className="similar-marquee-card">
                  <CafeCard cafe={item.cafe} locale={locale} index={index} mobileCompact />
                  <p className="mt-2 text-xs font-bold text-[var(--foreground-muted)]">
                    {locale === "vi" ? `Cùng vibe ${item.matchedVibe}` : `Same vibe: ${item.matchedVibe}`}
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
