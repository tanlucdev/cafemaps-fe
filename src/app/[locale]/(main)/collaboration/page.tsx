import type { Metadata } from "next";
import type { CSSProperties } from "react";
import ContactForm from "./ContactForm";
import ScrollMotion from "./ScrollMotion";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Check, Handshake, Heart, Mail, Megaphone, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createLocalizedMetadata } from "@/lib/metadata";
import styles from "./collaboration.module.css";

type PageProps = { params: Promise<{ locale: string }> };

function AnimatedWords({ text, hero = false }: { text: string; hero?: boolean }) {
  return (
    <span data-motion-words className={hero ? styles.heroWords : undefined}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={styles.wordWrap}>
        {text.split(" ").map((word, index) => (
          <span
            key={`${word}-${index}`}
            className={styles.word}
            style={{ "--word-delay": `${index * 42}ms` } as CSSProperties}
          >
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "collaboration" });
  return createLocalizedMetadata({
    locale,
    pathname: "/collaboration",
    title: t("title"),
    description: t("description"),
  });
}

export default async function CollaborationPage({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "collaboration" });
  const benefits = ["reach", "story", "community"] as const;
  const steps = ["share", "connect", "grow"] as const;

  return (
    <ScrollMotion>
      <section className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(224,161,76,.22),transparent_68%)] blur-2xl" />
        <div className="relative">
          <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-2 text-xs font-black tracking-[.14em] text-[var(--accent-hover)] uppercase shadow-sm">
            <Handshake size={15} aria-hidden="true" /> {t("eyebrow")}
          </p>
          <h1 className="font-display mx-auto max-w-3xl text-4xl leading-[1.05] font-black tracking-[-.04em] text-[var(--foreground)] sm:text-6xl">
            <AnimatedWords text={t("headline")} hero />{" "}
            <span className="text-[var(--accent-hover)]">
              <AnimatedWords text={t("headlineAccent")} hero />
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-[var(--foreground-muted)] sm:text-lg">
            {t("description")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="#contact"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-sm font-black text-[var(--accent-foreground)] shadow-[0_12px_28px_rgba(200,132,42,.24)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none"
            >
              <Mail size={17} aria-hidden="true" /> {t("primaryCta")}
            </a>
            <Link
              href="/contribute"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-raised)] px-5 text-sm font-bold text-[var(--foreground)] shadow-sm transition-colors hover:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none"
            >
              {t("secondaryCta")} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section data-motion-group className="mx-auto mt-20 max-w-6xl px-4 sm:mt-28 sm:px-6">
        <div data-motion-item className="mb-8 max-w-2xl">
          <p className="text-xs font-black tracking-[.14em] text-[var(--accent-hover)] uppercase">
            {t("benefitsEyebrow")}
          </p>
          <h2 className="font-display mt-3 text-3xl font-black tracking-tight text-[var(--foreground)] sm:text-4xl">
            <AnimatedWords text={t("benefitsTitle")} />
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {benefits.map((key, index) => {
            const Icon = [Users, Megaphone, Heart][index];
            return (
              <article
                key={key}
                data-motion-item
                className={`rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-sm ${styles.card}`}
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-[var(--accent-light)] text-[var(--accent-hover)]">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-black text-[var(--foreground)]">
                  {t(`benefits.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">
                  {t(`benefits.${key}.body`)}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section data-motion-group className="mx-auto mt-20 max-w-6xl px-4 sm:mt-28 sm:px-6">
        <div className="rounded-[2rem] border border-[var(--border)] bg-[var(--background-secondary)] p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
            <div data-motion-item>
              <p className="text-xs font-black tracking-[.14em] text-[var(--accent-hover)] uppercase">
                {t("stepsEyebrow")}
              </p>
              <h2 className="font-display mt-3 text-3xl font-black text-[var(--foreground)]">
                <AnimatedWords text={t("stepsTitle")} />
              </h2>
            </div>
            <ol className="grid gap-3 sm:grid-cols-3">
              {steps.map((key, index) => (
                <li
                  key={key}
                  data-motion-item
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
                >
                  <span className="text-xs font-black text-[var(--accent-hover)]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 font-bold text-[var(--foreground)]">
                    <AnimatedWords text={t(`steps.${key}.title`)} />
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-[var(--foreground-muted)]">
                    {t(`steps.${key}.body`)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <div data-motion-group>
        <div data-motion-item>
          <ContactForm />
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-2xl px-5 text-center text-sm text-[var(--foreground-muted)]">
        <Check size={16} className="mr-1 inline text-[var(--accent-hover)]" aria-hidden="true" />{" "}
        {t("closing")}
      </p>
    </ScrollMotion>
  );
}
