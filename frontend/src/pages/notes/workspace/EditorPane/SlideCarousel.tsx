import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Presentation } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';

export const SlideCarousel = ({ slidesText, renderers }: { slidesText: string; renderers: any }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = slidesText
    .split('---')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const nextSlide = () => setCurrentSlide((p) => Math.min(p + 1, slides.length - 1));
  const prevSlide = () => setCurrentSlide((p) => Math.max(p - 1, 0));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleDownload = () => {
    const blob = new Blob([slidesText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'unimind-slides.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (slides.length === 0) {
    return <div className="text-sm text-[var(--text-muted)] text-center py-8">No slides generated.</div>;
  }

  return (
    <div className="w-full flex flex-col items-center max-w-5xl mx-auto space-y-4 my-2">
      <div className="w-full flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-orange-500/15 border border-orange-500/25 flex items-center justify-center">
            <Presentation className="w-4 h-4 text-orange-500" />
          </div>
          <span className="text-xs font-semibold text-[var(--text-primary)]">AI Presentation Deck</span>
          <StatusPill label={`Slide ${currentSlide + 1} / ${slides.length}`} variant="info" />
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/12 text-primary hover:bg-primary/20 transition-colors text-xs font-semibold border border-primary/25"
        >
          <Download className="w-3.5 h-3.5" /> Export Deck
        </button>
      </div>

      {/* Presentation Stage */}
      <div className="w-full min-h-[420px] bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl p-6 sm:p-10 shadow-lg relative overflow-y-auto custom-scrollbar flex flex-col justify-start">
        <div className="h-1 w-full bg-[var(--surface-2)] rounded-full overflow-hidden mb-6 shrink-0">
          <div
            className="h-full bg-gradient-to-r from-primary via-indigo-500 to-purple-500 transition-all duration-300"
            style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
          />
        </div>

        <div className="prose dark:prose-invert max-w-none text-sm sm:text-base text-[var(--text-secondary)]">
          <ReactMarkdown components={renderers}>{slides[currentSlide]}</ReactMarkdown>
        </div>

        <div className="mt-auto pt-6 flex items-center justify-between text-[11px] text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
          <span>Use ← / → arrow keys to present</span>
          <span className="font-semibold tabular-nums">
            {currentSlide + 1} / {slides.length}
          </span>
        </div>
      </div>

      {/* Slide Controls */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          aria-label="Previous slide"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <div className="flex gap-1.5 flex-wrap justify-center max-w-[260px]">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === currentSlide ? 'w-6 bg-primary' : 'w-2 bg-[var(--border-strong)] hover:bg-primary/50'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          aria-label="Next slide"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
