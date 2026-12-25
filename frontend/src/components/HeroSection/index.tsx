import { HeroContent } from './HeroContent';
import { WorkspaceMockup } from './WorkspaceMockup';
import { HeroSpotlight } from '../libraries/aceternity/HeroSpotlight';

export const HeroSection = ({
  onOpenAuth,
}: {
  onOpenAuth: (tab: 'login' | 'register') => void;
}) => {
  return (
    <section className="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center py-16 sm:py-24 overflow-x-hidden overflow-y-visible bg-[#030712]">
      <HeroSpotlight />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-grid-pattern opacity-[0.06] pointer-events-none"
      />

      <div className="max-w-[90rem] mx-auto px-6 lg:px-12 xl:px-20 relative z-10 w-full grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <HeroContent onOpenAuth={onOpenAuth} />
        <WorkspaceMockup />
      </div>
    </section>
  );
};
