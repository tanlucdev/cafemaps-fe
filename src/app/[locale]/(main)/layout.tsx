import { featureFlags } from "@/lib/feature-flags";
import { CafeDetailQuotaProvider } from "@/components/providers/CafeDetailQuotaProvider";
import Header from "@/components/layout/Header";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import PageTransition from "@/components/providers/PageTransition";
import RouteAwareFooter from "@/components/layout/RouteAwareFooter";
import DonateFloatingButton from "@/components/layout/DonateFloatingButton";
import { FeedbackCafeProvider } from "@/components/layout/FeedbackCafeContext";
import { ContributeNavigationProvider } from "@/components/providers/ContributeNavigation";

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <CafeDetailQuotaProvider>
      <ContributeNavigationProvider>
        <div className="app-shell flex min-h-[100svh] flex-col">
          <Header meetupEnabled={featureFlags.coffeeMeetupsEnabled} />
          <FeedbackCafeProvider>
            <PageTransition>{children}</PageTransition>
            <RouteAwareFooter />
            <DonateFloatingButton />
          </FeedbackCafeProvider>
          <MobileBottomNav meetupEnabled={featureFlags.coffeeMeetupsEnabled} />
        </div>
      </ContributeNavigationProvider>
    </CafeDetailQuotaProvider>
  );
}
