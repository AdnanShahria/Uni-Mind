import { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Lock, RotateCw, ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import { MockInnerView } from './MockInnerView';

export const ShowcaseBanner = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const rotateX = useSpring(useTransform(scrollYProgress, [0, 0.45], [8, 0]), {
    stiffness: 90,
    damping: 22,
  });
  const scale = useSpring(useTransform(scrollYProgress, [0, 0.45], [0.95, 1.0]), {
    stiffness: 90,
    damping: 22,
  });
  const opacity = useTransform(scrollYProgress, [0, 0.2], [0.6, 1]);

  return (
    <section
      ref={containerRef}
      id="platform-preview"
      className="py-20 sm:py-24 relative overflow-hidden bg-[#030712] z-20 flex flex-col items-center justify-center"
      style={{ perspective: '1200px' }}
    >
      {/* Calm static radial backdrop — no animating blur filters */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 40%, rgba(59, 130, 246, 0.12), rgba(139, 92, 246, 0.06) 45%, transparent 72%)',
        }}
      />

      <div className="w-full max-w-[85rem] mx-auto px-5 md:px-10 xl:px-16 relative z-10 flex flex-col items-center">
        <div className="text-center mb-12 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 mb-4">
            <Eye className="w-3.5 h-3.5 text-primary-glow" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-glow">
              Interactive Preview
            </span>
          </div>
          <h2 className="text-3xl md:text-5xl font-medium font-garamond mb-4 text-white tracking-tight leading-tight">
            Designed for{' '}
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-slate-400 font-semibold">
              Deep Focus
            </span>
          </h2>
          <p className="text-sm md:text-base text-slate-400 font-poppins font-light leading-relaxed">
            Switch between live previews of the Dashboard, AI Tutor, Exam Predictor, and Admin Console.
          </p>
        </div>

        <motion.div
          style={{ rotateX, scale, opacity }}
          className="w-full relative rounded-2xl border border-white/10 overflow-hidden bg-[#0A0F1C] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
        >
          {/* Browser Chrome */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#0B1120] select-none">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]/90" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/90" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]/90" />
            </div>

            <div className="flex items-center gap-3 flex-1 justify-center max-w-lg mx-auto px-4">
              <div className="hidden sm:flex items-center gap-2 text-slate-500">
                <ArrowLeft className="w-3 h-3" />
                <ArrowRight className="w-3 h-3" />
                <RotateCw className="w-3 h-3" />
              </div>
              <div className="flex-1 flex items-center justify-between h-6 bg-[#131C30] rounded-md px-2.5 border border-white/[0.08] text-[10px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Lock className="w-2.5 h-2.5 text-emerald-400" />
                  <span className="text-slate-300">unimind.app</span>
                  <span className="text-slate-600">/workspace</span>
                </div>
                <span className="text-[9px] text-emerald-400 font-medium">Live OS</span>
              </div>
            </div>

            <div className="text-[10px] text-slate-500 hidden sm:block font-medium">
              v2.0
            </div>
          </div>

          <MockInnerView />
        </motion.div>
      </div>
    </section>
  );
};
