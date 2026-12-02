"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactCountryFlag from "react-country-flag";

const LOCALES = [
  { code: "vi", label: "Tiếng Việt", countryCode: "VN" },
  { code: "en", label: "English", countryCode: "US" },
] as const;

interface LocaleSwitcherProps {
  className?: string;
  align?: "right" | "center";
}

export default function LocaleSwitcher({ className, align = "right" }: LocaleSwitcherProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const [openLocale, setOpenLocale] = useState<string | null>(null);
  const open = openLocale === locale;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpenLocale(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0];

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        onClick={() => setOpenLocale(open ? null : locale)}
        className={cn(
          "flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 transition-colors",
          "text-[var(--foreground-muted)] hover:bg-(--background-secondary) hover:text-[var(--foreground)]",
        )}
        aria-label="Switch language"
        aria-expanded={open}
      >
        <ReactCountryFlag
          countryCode={current.countryCode}
          aria-label={current.label}
          style={{ width: "1.1rem", height: "1.1rem" }}
          svg
        />
        <span className="text-xs font-medium uppercase">{current.code}</span>
        <ChevronDown
          size={12}
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl",
            "border border-(--border) bg-(--background)",
            "shadow-[0_8px_32px_rgba(40,22,4,0.14)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]",
            "animate-in fade-in-0 zoom-in-95 duration-150",
            align === "center" ? "left-1/2 -translate-x-1/2" : "right-0",
          )}
        >
          <div className="p-1.5">
            {LOCALES.map((l) => {
              const row = "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors";
              const label = <>
                <ReactCountryFlag
                  countryCode={l.countryCode}
                  aria-hidden="true"
                  style={{ width: "1.2rem", height: "1.2rem" }}
                  svg
                />
                <span>{l.label}</span>
              </>;
              return l.code === locale ? (
                <button key={l.code} type="button" onClick={() => setOpenLocale(null)} className={cn(row, "bg-[rgba(201,135,12,0.12)] font-semibold text-[#C9870C] dark:bg-[rgba(240,168,48,0.12)] dark:text-[#F0A830]")}>
                  {label}
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C9870C] dark:bg-[#F0A830]" />
                </button>
              ) : (
                <Link key={l.code} href={pathname} locale={l.code} replace aria-label={l.label} className={cn(row, "hover:text-foreground text-(--foreground-muted) hover:bg-(--background-secondary)")}>
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
