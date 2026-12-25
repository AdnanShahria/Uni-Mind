import { MotionConfig } from 'framer-motion';
import { Navbar } from '../components/Navbar';
import { HeroSection } from '../components/HeroSection';
import { ShowcaseBanner } from '../components/ShowcaseBanner';
import { TrustStats } from '../components/TrustStats';
import { FeatureCards } from '../components/FeatureCards';
import { HowItWorks } from '../components/HowItWorks';
import { SocialCommunity } from '../components/SocialCommunity';
import { AIShowcase } from '../components/AIShowcase';
import { ResearchSection } from '../components/ResearchSection';
import { MobilePreview } from '../components/MobilePreview';
import { Testimonials } from '../components/Testimonials';
import { FutureVision } from '../components/FutureVision';
import { FinalCTA } from '../components/FinalCTA';
import { Footer } from '../components/Footer';
import { HeroSpotlight } from '../components/libraries/aceternity/HeroSpotlight';

export const LandingPage = () => {
  const openAuth = (tab: 'login' | 'register') => {
    window.location.href = `/auth.html?tab=${tab}`;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--surface-0)] text-[var(--text-primary)] relative overflow-x-hidden font-poppins selection:bg-primary/25">
        {/* Static calm grid & ambient GPU radial lighting — zero animating blobs */}
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-grid-pattern z-0 opacity-[0.22] pointer-events-none"
        />
        <HeroSpotlight className="fixed z-0 opacity-70" />

        <Navbar onOpenAuth={openAuth} />

        <main className="relative z-10 pt-16">
          <HeroSection onOpenAuth={openAuth} />
          <ShowcaseBanner />
          <TrustStats />
          <FeatureCards />
          <HowItWorks />
          <SocialCommunity />
          <AIShowcase />
          <ResearchSection />
          <MobilePreview />
          <Testimonials />
          <FutureVision onOpenAuth={openAuth} />
          <FinalCTA onOpenAuth={openAuth} />
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
};
