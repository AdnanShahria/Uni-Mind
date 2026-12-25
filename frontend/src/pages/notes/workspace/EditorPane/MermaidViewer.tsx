import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Maximize, ZoomIn, ZoomOut, RotateCcw, X, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import mermaid from 'mermaid';

export const MermaidViewer = ({ code }: { code: string }) => {
  const [svg, setSvg] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let isMounted = true;
    const renderChart = async () => {
      const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
      try {
        mermaid.initialize({ startOnLoad: false, theme: 'dark', suppressErrorRendering: true });
        const { svg: renderedSvg } = await mermaid.render(id, code);
        if (isMounted) setSvg(renderedSvg);
      } catch (e) {
        console.error('Mermaid error:', e);
        const elementsToRemove = [id, `d${id}`, `bind-${id}`];
        elementsToRemove.forEach(elId => {
          const el = document.getElementById(elId);
          if (el) el.remove();
        });
        if (isMounted) {
          setSvg('<div class="text-rose-400 p-4 border border-rose-500/30 rounded-lg bg-rose-500/10 text-xs">Failed to render diagram</div>');
        }
      }
    };
    renderChart();
    return () => { isMounted = false; };
  }, [code]);

  return (
    <>
      <div className="w-full relative flex justify-center bg-[#0f1624] rounded-2xl p-6 my-5 overflow-auto border border-[var(--border-subtle)] group">
        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          className="absolute top-3 right-3 p-1.5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-strong)] hover:bg-[var(--surface-2)] text-[var(--text-primary)] opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-sm"
          title="Fullscreen"
        >
          <Maximize className="w-4 h-4" />
        </button>
        {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <Loader2 className="w-6 h-6 animate-spin text-primary" />}
      </div>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isFullscreen && (
            <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-6 bg-black/90">
              <div className="absolute top-5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#0f1624] p-1.5 rounded-xl z-20 border border-white/15 shadow-lg">
                <button
                  type="button"
                  onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <div className="w-14 text-center text-xs font-semibold text-white tabular-nums">
                  {Math.round(zoom * 100)}%
                </div>
                <button
                  type="button"
                  onClick={() => setZoom(z => Math.min(3, z + 0.25))}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <div className="w-px h-5 bg-white/15 mx-1" />
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => { setIsFullscreen(false); setZoom(1); }}
                aria-label="Close fullscreen"
                className="absolute top-5 right-5 p-2.5 rounded-xl bg-[#0f1624] hover:bg-white/15 text-white transition-colors z-20 border border-white/15"
              >
                <X className="w-5 h-5" />
              </button>

              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                className="w-full h-full flex justify-center items-center overflow-auto p-4"
              >
                {svg ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: svg }}
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.2s ease-out' }}
                    className="flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-[90vw]"
                  />
                ) : (
                  <Loader2 className="w-7 h-7 animate-spin text-primary" />
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};
