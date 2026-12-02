"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { CalendarDays, Heart, PenLine, Search, Sparkles, UserRound } from "lucide-react";
import NavigationFeedback from "@/components/layout/NavigationFeedback";
import { ContributePendingSignal } from "@/components/providers/ContributeNavigation";
import { cn } from "@/lib/utils";

export default function MobileBottomNav({ meetupEnabled }: { meetupEnabled: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("bottomNav");
  const disablePrefetch = pathname === "/quiz";

  const tabs = [
    { href: "/", icon: Search, label: t("search") },
    { href: "/quiz", icon: Sparkles, label: t("quiz") },
    ...(meetupEnabled ? [{ href: "/coffee-meetups", icon: CalendarDays, label: t("meetups") }] : []),
    { href: "/saved", icon: Heart, label: t("saved") },
    { href: "/contribute", icon: PenLine, label: t("contribute") },
    { href: "/profile", icon: UserRound, label: t("profile") },
  ];

  return (
    <nav className="mobile-bottom-nav md:hidden" aria-label="Mobile navigation">
      <div className="mobile-bottom-nav-inner" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          const icon = <Icon aria-hidden="true" strokeWidth={isActive ? 2.2 : 1.6} />;
          return (
            <Link
              key={href}
              href={href}
              prefetch={disablePrefetch && href !== "/" && href !== "/contribute" ? false : undefined}
              feedback={false}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={cn("mobile-bottom-nav-item", isActive && "is-active")}
            >
              {href === "/contribute" ? <>{icon}<ContributePendingSignal /></> : <NavigationFeedback>{icon}</NavigationFeedback>}
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
