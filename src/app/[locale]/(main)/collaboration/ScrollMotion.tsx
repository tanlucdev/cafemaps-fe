"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function ScrollMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = entry.target as HTMLElement;
          if (!item.contains(document.activeElement)) {
            const words = item.querySelectorAll<HTMLElement>(
              "[data-motion-words] [aria-hidden='true'] > span",
            );
            if (words.length)
              words.forEach((word, index) =>
                word.animate(
                  [
                    { opacity: 0, transform: "translateY(0.5em)" },
                    { opacity: 1, transform: "translateY(0)" },
                  ],
                  {
                    duration: 500,
                    delay: Math.min(index * 42, 250),
                    easing: "cubic-bezier(0.23, 1, 0.32, 1)",
                    fill: "backwards",
                  },
                ),
              );
            else
              item.animate(
                [
                  { opacity: 0, transform: "translateY(18px)" },
                  { opacity: 1, transform: "translateY(0)" },
                ],
                { duration: 550, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
              );
          }
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1 },
    );
    root.current?.querySelectorAll("[data-motion-item]").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <main ref={root} className="overflow-hidden pt-24 pb-12 sm:pt-28">
      {children}
    </main>
  );
}
