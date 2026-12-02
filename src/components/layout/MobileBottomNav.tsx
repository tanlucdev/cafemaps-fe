"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { CalendarDays, Heart, Search, Sparkles } from "lucide-react";
import NavigationFeedback from "@/components/layout/NavigationFeedback";
import MoreNavigation from "@/components/layout/MoreNavigation";
import { cn } from "@/lib/utils";

export default function MobileBottomNav({ meetupEnabled }: { meetupEnabled: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("bottomNav");
  const nav = useTranslations("nav");
  const disablePrefetch = pathname === "/quiz";

  const tabs = [
    { href: "/", icon: Search, label: nav("explore") },
    { href: "/quiz", icon: Sparkles, label: "Quiz" },
    { href: "/saved", icon: Heart, label: t("saved") },
    ...(meetupEnabled ? [{ href: "/coffee-meetups", icon: CalendarDays, label: nav("moreMeetupsShort"), accessibleLabel: nav("moreMeetups") }] : []),
  ];

  return (
    <nav className="mobile-bottom-nav md:hidden" aria-label={nav("mobileNavigation")}>
      <div className="mobile-bottom-nav-inner" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
        {tabs.map(({ href, icon: Icon, label, accessibleLabel }) => {
          const isActive = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          const icon = <Icon aria-hidden="true" strokeWidth={isActive ? 2.2 : 1.6} />;
          return (
            <Link
              key={href}
              href={href}
              prefetch={disablePrefetch && href !== "/" ? false : undefined}
              feedback={false}
              aria-label={accessibleLabel ?? label}
              aria-current={pathname === href ? "page" : undefined}
              className={cn("mobile-bottom-nav-item", isActive && "is-active")}
            >
              <NavigationFeedback>{icon}</NavigationFeedback>
              <span>{label}</span>
            </Link>
          );
        })}
        <MoreNavigation key={pathname} mobile meetupEnabled={meetupEnabled} />
      </div>
    </nav>
  );
}
