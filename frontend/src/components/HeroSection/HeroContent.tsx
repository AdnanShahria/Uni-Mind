import { motion } from 'framer-motion';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { MagneticButton } from '../libraries/obsidian/MagneticButton';

export const HeroContent = ({
  onOpenAuth,
}: {
  onOpenAuth: (tab: 'login' | 'register') => void;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-start"
    >
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-slate-200 mb-6">
        <Sparkles className="w-3.5 h-3.5 text-primary-glow" />
        <span>Uni-Mind v2.0 • Academic Intelligence OS</span>
      </div>

      <h1 className="text-4xl sm:text-5xl lg:text-7xl font-medium font-garamond leading-[1.08] mb-5 text-white tracking-tight">
        One OS For <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-slate-400 italic font-semibold">
          Deep Scholarship
        </span>
      </h1>

      <p className="text-base sm:text-lg text-slate-300/90 mb-8 max-w-xl leading-relaxed font-poppins font-light">
        Notes, AI tutoring, exam prediction, research audits, and learning analytics unified in one fast, distraction-free workspace. Built for clarity. Engineered for speed.
      </p>

      <div className="flex flex-col sm:flex-row gap-3.5 w-full sm:w-auto">
        <MagneticButton
          variant="primary"
          onClick={() => onOpenAuth('register')}
          className="px-6 py-3.5 text-sm font-semibold rounded-xl w-full sm:w-auto"
        >
          <span>Launch Workspace</span>
          <ArrowRight className="w-4 h-4" />
        </MagneticButton>

        <MagneticButton
          variant="secondary"
          onClick={() => onOpenAuth('login')}
          className="px-6 py-3.5 text-sm font-semibold rounded-xl bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12] w-full sm:w-auto"
        >
          <Play className="w-3.5 h-3.5 text-primary-glow fill-primary-glow" />
          <span>Try Live Demo</span>
        </MagneticButton>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
        <span>Instant Scholar & Admin Demo</span>
        <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline-block" />
        <span>Real-time Exam Predictor</span>
        <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline-block" />
        <span>Zero-lag Design System</span>
      </div>
    </motion.div>
  );
};
