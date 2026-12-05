"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createFeedback } from "@/apis/feedback";

const field =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-base text-[var(--foreground)] focus:!rounded-xl focus:!border-[#8f5a16] focus:!shadow-none focus:!ring-0 focus:!outline-none";

export default function ContactForm() {
  const t = useTranslations("collaboration.form");
  const [state, setState] = useState<"idle" | "sending" | "success" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "success") return;
    const data = new FormData(event.currentTarget);
    if (String(data.get("message")).trim().length < 10) {
      setState("error");
      return;
    }
    setState("sending");
    try {
      await createFeedback({
        type: "other",
        message: `[Collaboration] ${String(data.get("message")).trim()}`,
        contactEmail: String(data.get("email")).trim(),
        pageUrl: window.location.href,
      });
      setState("success");
    } catch {
      setState("error");
    }
  }

  return (
    <section id="contact" className="mx-auto mt-20 max-w-3xl scroll-mt-24 px-4 sm:mt-28 sm:px-6">
      <div className="rounded-[2rem] border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-sm sm:p-10">
        <h2 className="font-display text-3xl font-black text-[var(--foreground)]">{t("title")}</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">{t("description")}</p>
        {state === "success" ? (
          <p
            role="status"
            className="mt-6 rounded-xl bg-[var(--accent-light)] p-4 font-bold text-[var(--foreground)]"
          >
            {t("success")}
          </p>
        ) : (
        <form method="post" onSubmit={submit} className="mt-6 grid gap-4">
            <label className="grid gap-2 text-sm font-bold text-[var(--foreground)]">
              {t("email")}
              <input className={field} type="email" name="email" autoComplete="email" required />
            </label>
            <label className="grid gap-2 text-sm font-bold text-[var(--foreground)]">
              {t("message")}
              <textarea className={field} name="message" rows={4} minLength={10} required />
            </label>
            {state === "error" && (
              <p role="alert" className="text-sm text-[var(--danger)]">
                {t("error")}
              </p>
            )}
            <button
              disabled={state === "sending"}
              className="min-h-12 w-fit cursor-pointer rounded-full bg-[var(--accent)] px-6 text-sm font-black text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none disabled:opacity-60"
            >
              {t(state === "sending" ? "sending" : "submit")}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
