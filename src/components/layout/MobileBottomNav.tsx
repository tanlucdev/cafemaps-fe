"use client";

import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { CalendarDays, Heart, PenLine, Search, Sparkles, UserRound } from "lucide-react";
import NavigationIcon from "@/components/layout/NavigationIcon";
import { cn } from "@/lib/utils";

export default function MobileBottomNav({ meetupEnabled }: { meetupEnabled: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("bottomNav");
  const [pendingPathname, setPendingPathname] = useState<string | null>(null);
  const disablePrefetch = pathname === "/quiz";

  useEffect(() => {
    setPendingPathname(null);
  }, [pathname]);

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
          const tracksPending = href === "/contribute" || href === "/profile";
          const activePathname = tracksPending ? pathname : pendingPathname ?? pathname;
          const isActive = activePathname === href || (href !== "/" && activePathname.startsWith(`${href}/`));
          const icon = <Icon aria-hidden="true" strokeWidth={isActive ? 2.2 : 1.6} />;
          return (
            <Link
              key={href}
              href={href}
              prefetch={disablePrefetch && href !== "/" ? false : undefined}
              onNavigate={tracksPending ? () => setPendingPathname(null) : undefined}
              onClick={tracksPending ? undefined : () => setPendingPathname(href)}
              aria-label={tracksPending ? label : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn("mobile-bottom-nav-item", isActive && "is-active")}
            >
              {tracksPending ? <NavigationIcon>{icon}</NavigationIcon> : icon}
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
