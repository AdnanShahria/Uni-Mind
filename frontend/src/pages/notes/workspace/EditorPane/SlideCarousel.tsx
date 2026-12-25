import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export const SlideCarousel = ({ slidesText, renderers }: { slidesText: string; renderers: any }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = slidesText.split('---').map(s => s.trim()).filter(s => s.length > 0);

  const nextSlide = () => setCurrentSlide(p => Math.min(p + 1, slides.length - 1));
  const prevSlide = () => setCurrentSlide(p => Math.max(p - 1, 0));

  const handleDownload = () => {
    const blob = new Blob([slidesText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'slides.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (slides.length === 0) {
    return <div className="text-sm text-[var(--text-muted)] text-center py-8">No slides generated.</div>;
  }

  return (
    <div className="w-full flex flex-col items-center max-w-4xl mx-auto space-y-5 my-4">
      <div className="w-full flex justify-end">
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/12 text-primary hover:bg-primary/20 transition-colors text-xs font-semibold border border-primary/25"
        >
          <Download className="w-3.5 h-3.5" /> Download Slides
        </button>
      </div>
      <div className="w-full min-h-[360px] aspect-[16/9] bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-8 sm:p-12 shadow-sm relative overflow-y-auto custom-scrollbar flex flex-col justify-start">
        <div className="prose dark:prose-invert max-w-none text-sm sm:text-base text-[var(--text-secondary)]">
          <ReactMarkdown components={renderers}>{slides[currentSlide]}</ReactMarkdown>
        </div>
        <div className="absolute bottom-4 right-6 text-xs font-semibold text-[var(--text-muted)] tabular-nums">
          {currentSlide + 1} / {slides.length}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          aria-label="Previous slide"
          className="p-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-1.5 flex-wrap justify-center max-w-[220px]">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-colors ${i === currentSlide ? 'bg-primary' : 'bg-[var(--border-strong)]'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          aria-label="Next slide"
          className="p-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
