"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  total: number;
  limit: number;
  maxAccessiblePage?: number;
  visibleCount?: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  page,
  total,
  limit,
  maxAccessiblePage,
  visibleCount,
  onPageChange,
}: PaginationProps) {
  const t = useTranslations("pagination");
  const totalPages = Math.ceil(total / limit);
  const accessiblePages = Math.min(totalPages, maxAccessiblePage ?? totalPages);
  const [pageInput, setPageInput] = useState(String(page));

  useEffect(() => {
    setPageInput(String(page));
  }, [page]);

  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(from + (visibleCount ?? limit) - 1, total);
  const signInLabel = t("signInRequired");
  const isLocked = (target: number) => target > accessiblePages && target <= totalPages;

  function changePage(nextPage: number) {
    if (nextPage !== page && nextPage >= 1 && nextPage <= totalPages) onPageChange(nextPage);
  }

  function submitPage(allowLocked: boolean) {
    if (!/^[1-9]\d*$/.test(pageInput)) {
      setPageInput(String(page));
      return;
    }

    const nextPage = Number(pageInput);
    if (!Number.isSafeInteger(nextPage) || nextPage > (allowLocked ? totalPages : accessiblePages)) {
      setPageInput(String(page));
      return;
    }

    setPageInput(String(nextPage));
    changePage(nextPage);
  }

  // Build page numbers to show: always first, last, current ±1, with ellipsis
  function getPages(): (number | "…")[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | "…")[] = [1];
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
    return pages;
  }

  return (
    <nav className="flex flex-col items-center gap-3 pt-7 pb-4" aria-label="Pagination">
      {to >= from && (
        <p className="text-xs font-bold text-[var(--foreground-muted)]">
          {t("showing", { from, to, total })}
        </p>
      )}

      <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface)]/78 p-1.5 shadow-[var(--shadow-sm)] backdrop-blur-md">
        <button
          onClick={() => changePage(page - 1)}
          disabled={page === 1}
          aria-label={t("prev")}
          title={isLocked(page - 1) ? signInLabel : undefined}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold shadow-[var(--shadow-sm)] backdrop-blur-md transition-all focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:w-auto sm:px-4",
            page === 1
              ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-raised)]/36 text-[var(--foreground-muted)]/40"
              : "cursor-pointer border-[var(--border)] bg-[var(--surface-raised)]/70 text-[var(--foreground-muted)] hover:-translate-y-px hover:border-[var(--accent)] hover:bg-[var(--accent-light)] hover:text-[var(--accent)]",
          )}
        >
          {isLocked(page - 1) ? <LockKeyhole size={14} aria-hidden="true" /> : <ChevronLeft size={16} />}
          <span className="hidden sm:inline">{t("prev")}</span>
        </button>

        {getPages().map((p, i) =>
          p === "…" ? (
            <span
              key={`ellipsis-${i}`}
              className="w-7 shrink-0 text-center text-sm font-bold text-[var(--foreground-muted)]/60"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => changePage(p)}
              aria-current={p === page ? "page" : undefined}
              title={p > accessiblePages ? signInLabel : undefined}
              className={cn(
                "flex size-10 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-full border text-sm font-black shadow-[var(--shadow-sm)] backdrop-blur-md transition-all focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]",
                p === page
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-[0_12px_28px_rgba(200,132,42,0.20)]"
                  : p > accessiblePages
                    ? "border-[var(--border)] bg-[var(--surface-raised)]/70 text-[var(--foreground-muted)] hover:border-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-raised)]/70 text-[var(--foreground-muted)] hover:-translate-y-px hover:border-[var(--accent)] hover:bg-[var(--accent-light)] hover:text-[var(--accent)]",
              )}
            >
              {p}
              {p > accessiblePages && <LockKeyhole size={10} aria-hidden="true" />}
            </button>
          ),
        )}

        <button
          onClick={() => changePage(page + 1)}
          disabled={page >= totalPages}
          aria-label={t("next")}
          title={isLocked(page + 1) ? signInLabel : undefined}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold shadow-[var(--shadow-sm)] backdrop-blur-md transition-all focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] sm:w-auto sm:px-4",
            page >= totalPages
              ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-raised)]/36 text-[var(--foreground-muted)]/40"
              : "cursor-pointer border-[var(--border)] bg-[var(--surface-raised)]/70 text-[var(--foreground-muted)] hover:-translate-y-px hover:border-[var(--accent)] hover:bg-[var(--accent-light)] hover:text-[var(--accent)]",
          )}
        >
          <span className="hidden sm:inline">{t("next")}</span>
          {isLocked(page + 1) ? <LockKeyhole size={14} aria-hidden="true" /> : <ChevronRight size={16} />}
        </button>
      </div>

      {totalPages > 7 ? (
        <form
          className="flex h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)]/70 py-1 pr-2 pl-3 text-sm font-bold text-[var(--foreground-muted)] shadow-[var(--shadow-sm)]"
          onSubmit={(event) => {
            event.preventDefault();
            submitPage(true);
          }}
        >
          <label htmlFor="pagination-page">{t("goToPage")}</label>
          <input
            id="pagination-page"
            aria-label={t("goToPage")}
            inputMode="numeric"
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            onBlur={() => submitPage(false)}
            className="h-9 w-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 text-center text-[16px] font-black text-[var(--foreground)] outline-none transition-colors focus:!rounded-full focus:!border-[#8f5a16] focus:!shadow-none focus:!ring-0 focus-visible:!rounded-full focus-visible:!border-[#8f5a16] focus-visible:!outline-none lg:text-sm"
          />
          <span aria-hidden="true">/ {totalPages}</span>
        </form>
      ) : null}
    </nav>
  );
}
