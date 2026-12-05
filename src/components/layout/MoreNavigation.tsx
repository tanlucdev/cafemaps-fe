"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import { ArrowUpRight, CalendarDays, ChevronDown, Ellipsis, Handshake, MapPin, PenLine, UserRound, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import NavigationFeedback from "@/components/layout/NavigationFeedback";
import { ContributePendingSignal } from "@/components/providers/ContributeNavigation";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const panelMotion = "transition-[opacity,transform] duration-200 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:pointer-events-none motion-reduce:transition-opacity";

export default function MoreNavigation({ meetupEnabled, mobile = false }: {
  meetupEnabled: boolean;
  mobile?: boolean;
}) {
  const t = useTranslations("nav");
  const tf = useTranslations("footer");
  const locale = useLocale();
  const pathname = usePathname();
  const { isLoggedIn, isAuthPending } = useCafeDetailQuota();
  const guest = !isLoggedIn && !isAuthPending;
  const [open, setOpen] = useState(false);
  const hintId = useId();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const close = () => setOpen(false);
    desktop.addEventListener("change", close);
    window.addEventListener("popstate", close);
    return () => {
      desktop.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, []);

  const profile = { href: "/profile", label: t("profile"), description: t("moreProfileHint"), icon: UserRound };
  const entries = [
    ...(mobile ? [profile] : []),
    ...(!mobile && meetupEnabled ? [{ href: "/coffee-meetups", label: t("moreMeetups"), description: t("moreMeetupsHint"), icon: CalendarDays }] : []),
    { href: "/map", label: tf("map"), description: t(guest ? "moreMapGuestHint" : "moreMapHint"), icon: MapPin },
    { href: "/contribute", label: t("moreContribute"), description: t("moreContributeHint"), icon: PenLine },
    { href: "/collaboration", label: t("collaboration"), description: t("collaborationHint"), icon: Handshake },
    ...(!mobile && guest ? [profile] : []),
  ];
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const menuActive = entries.some(({ href }) => active(href));
  const content = (
    <ul className="grid gap-1">
      {entries.map(({ href, label, description, icon: Icon }) => (
        <li key={href}>
          <Link
            href={href === "/map" && guest ? { pathname: "/login", query: { returnUrl: `/${locale}/map` } } : href}
            prefetch={href === "/contribute" ? undefined : false}
            feedback={false}
            aria-label={label}
            aria-describedby={`${hintId}-${href.slice(1)}`}
            onNavigate={() => {
              if (href === "/contribute" || pathname === href) setOpen(false);
            }}
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-xl px-2.5 py-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--header-focus-ring)]",
              active(href)
                ? "bg-[var(--header-nav-active-bg)] text-[var(--header-nav-active-text)]"
                : "text-[var(--header-nav-text)] hover:bg-[var(--header-nav-hover-bg)] hover:text-[var(--header-nav-hover-text)]",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--background-secondary)]">
              <Icon size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{label}</span>
              <span id={`${hintId}-${href.slice(1)}`} className="mt-0.5 block text-xs leading-snug">{description}</span>
            </span>
            <span className="shrink-0">
              {href === "/contribute" ? <><ArrowUpRight size={14} aria-hidden="true" /><ContributePendingSignal /></> : (
                <NavigationFeedback size={14}><ArrowUpRight size={14} aria-hidden="true" /></NavigationFeedback>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  if (mobile) {
    return (
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger className={cn("mobile-bottom-nav-item touch-manipulation", (menuActive || open) && "is-active")}>
          <Ellipsis aria-hidden="true" strokeWidth={2} />
          <span>{t("more")}</span>
        </Dialog.Trigger>
        <Dialog.Portal keepMounted>
          <Dialog.Backdrop className="fixed inset-0 z-[90] bg-black/40 transition-opacity duration-150 ease-out data-starting-style:opacity-0 data-ending-style:pointer-events-none data-ending-style:opacity-0 md:hidden" />
          <Dialog.Popup className={cn(
            "fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[91] mx-auto max-h-[calc(100dvh-1.5rem)] max-w-md origin-bottom-right overflow-y-auto rounded-[1.5rem] border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-[var(--foreground)] shadow-xl outline-none md:hidden",
            panelMotion,
            "motion-safe:data-starting-style:transform-[translateY(8px)_scale(0.97)] motion-safe:data-ending-style:transform-[translateY(8px)_scale(0.97)]",
          )}>
            <div className="flex items-center justify-between gap-2 px-2.5">
              <Dialog.Title className="text-base font-bold">{t("more")}</Dialog.Title>
              <Dialog.Close aria-label={t("moreClose")} className="grid size-11 cursor-pointer place-items-center rounded-full outline-none hover:bg-[var(--accent-light)] focus-visible:ring-2 focus-visible:ring-[var(--header-focus-ring)]">
                <X size={18} aria-hidden="true" />
              </Dialog.Close>
            </div>
            {content}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={cn(
        "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[13px] font-bold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[var(--header-focus-ring)] lg:px-3.5",
        (menuActive || open)
          ? "bg-[var(--header-nav-active-bg)] text-[var(--header-nav-active-text)]"
          : "text-[var(--header-nav-text)] hover:bg-[var(--header-nav-hover-bg)] hover:text-[var(--header-nav-hover-text)]",
      )}>
        {t("more")}
        <ChevronDown size={13} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal keepMounted>
        <Popover.Positioner align="end" sideOffset={8} className="z-[70]">
          <Popover.Popup aria-label={t("more")} className={cn(
            "max-h-[var(--available-height)] w-72 origin-(--transform-origin) overflow-y-auto rounded-[1.25rem] border border-[var(--border)] bg-[var(--surface-raised)] p-2 shadow-xl outline-none",
            panelMotion,
            "motion-safe:data-starting-style:transform-[scale(0.97)] motion-safe:data-ending-style:transform-[scale(0.97)]",
          )}>
            {content}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
