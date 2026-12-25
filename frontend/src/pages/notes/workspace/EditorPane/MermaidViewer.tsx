import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Loader2,
  Download,
  Copy,
  Check,
  BrainCircuit,
  Move,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import mermaid from 'mermaid';
import toast from 'react-hot-toast';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';

interface MermaidViewerProps {
  code: string;
  title?: string;
  large?: boolean;
}

const MERMAID_CONFIG = {
  startOnLoad: false,
  theme: 'base' as const,
  securityLevel: 'loose' as const,
  suppressErrorRendering: true,
  fontFamily: 'Poppins, Inter, system-ui, sans-serif',
  themeVariables: {
    darkMode: true,
    background: '#080e1c',
    primaryColor: '#4f46e5',
    primaryTextColor: '#f8fafc',
    primaryBorderColor: '#818cf8',
    secondaryColor: '#0f766e',
    secondaryTextColor: '#f0fdfa',
    secondaryBorderColor: '#2dd4bf',
    tertiaryColor: '#7e22ce',
    tertiaryTextColor: '#faf5ff',
    tertiaryBorderColor: '#c084fc',
    lineColor: '#64748b',
    textColor: '#e2e8f0',
    mainBkg: '#1e293b',
    nodeBorder: '#6366f1',
    clusterBkg: '#0f172a',
    clusterBorder: '#334155',
    titleColor: '#f8fafc',
    edgeLabelBackground: '#0f172a',
    // Vibrant mindmap branch palette
    cScale0: '#4f46e5',
    cScale1: '#0891b2',
    cScale2: '#059669',
    cScale3: '#d97706',
    cScale4: '#9333ea',
    cScale5: '#e11d48',
    cScale6: '#2563eb',
    cScale7: '#16a34a',
    cScaleLabel0: '#ffffff',
    cScaleLabel1: '#ffffff',
    cScaleLabel2: '#ffffff',
    cScaleLabel3: '#ffffff',
    cScaleLabel4: '#ffffff',
    cScaleLabel5: '#ffffff',
    cScaleLabel6: '#ffffff',
    cScaleLabel7: '#ffffff',
  },
  mindmap: {
    padding: 18,
    maxNodeWidth: 220,
    useMaxWidth: false,
  },
  flowchart: {
    padding: 16,
    curve: 'basis' as const,
    useMaxWidth: false,
  },
};

function estimateNodeCount(code: string): number {
  const lines = code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%') && !/^(mindmap|flowchart|graph|sequenceDiagram|pie|gantt|timeline)/i.test(l));
  return Math.max(1, lines.length);
}

function sanitizeSvg(svgHtml: string): string {
  // Make rendered SVG scale crisply without clipping
  return svgHtml
    .replace(/max-width:\s*[\d.]+px;?/gi, '')
    .replace(/height="\d+(\.\d+)?"/, '');
}

export const MermaidViewer = ({ code, title, large = false }: MermaidViewerProps) => {
  const [svg, setSvg] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(large ? 1.05 : 0.95);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const isMindMap = /^\s*mindmap\b/i.test(code);
  const nodeCount = estimateNodeCount(code);

  useEffect(() => {
    let isMounted = true;
    setRenderError(null);
    setSvg('');

    const renderChart = async () => {
      const id = `mermaid-${Math.random().toString(36).substring(2, 10)}`;
      try {
        mermaid.initialize(MERMAID_CONFIG);
        const { svg: renderedSvg } = await mermaid.render(id, code.trim());
        if (isMounted) setSvg(sanitizeSvg(renderedSvg));
      } catch (e: any) {
        console.error('Mermaid render error:', e);
        ['', 'd', 'bind-'].forEach((prefix) => {
          const el = document.getElementById(`${prefix}${id}`);
          if (el) el.remove();
        });
        if (isMounted) {
          setRenderError(e?.message || 'Diagram syntax could not be rendered.');
        }
      }
    };

    renderChart();
    return () => {
      isMounted = false;
    };
  }, [code]);

  const handleReset = useCallback(() => {
    setZoom(isFullscreen ? 1.15 : large ? 1.05 : 0.95);
    setPan({ x: 0, y: 0 });
  }, [isFullscreen, large]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        setPan({ x: 0, y: 0 });
        setZoom(large ? 1.05 : 0.95);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, large]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey && !isFullscreen) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) => Math.max(0.4, Math.min(3, Number((z + delta).toFixed(2)))));
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Mermaid diagram code copied!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy diagram code.');
    }
  };

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'unimind-mindmap').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Vector SVG downloaded!');
  };

  const Toolbar = ({ fullscreen = false }: { fullscreen?: boolean }) => (
    <div className="flex items-center gap-1 rounded-xl bg-[#0d1526]/95 border border-white/12 p-1 shadow-xl">
      <button
        type="button"
        onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <span className="w-11 text-center text-[11px] font-semibold text-slate-100 tabular-nums select-none">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
        title="Zoom In"
        aria-label="Zoom In"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
      <div className="w-px h-4 bg-white/15 mx-0.5" />
      <button
        type="button"
        onClick={handleReset}
        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
        title="Reset View"
        aria-label="Reset View"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={handleCopyCode}
        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 transition-colors"
        title="Copy Mermaid Code"
        aria-label="Copy Mermaid Code"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        onClick={handleDownloadSvg}
        disabled={!svg}
        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 transition-colors disabled:opacity-40"
        title="Download Vector SVG"
        aria-label="Download Vector SVG"
      >
        <Download className="w-3.5 h-3.5" />
      </button>
      {!fullscreen ? (
        <button
          type="button"
          onClick={() => {
            setPan({ x: 0, y: 0 });
            setZoom(1.2);
            setIsFullscreen(true);
          }}
          className="p-1.5 rounded-lg bg-primary/20 hover:bg-primary/35 text-primary-glow transition-colors"
          title="Open Fullscreen Canvas"
          aria-label="Open Fullscreen Canvas"
        >
          <Maximize className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setIsFullscreen(false);
            setPan({ x: 0, y: 0 });
            setZoom(large ? 1.05 : 0.95);
          }}
          className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 transition-colors"
          title="Close Fullscreen (Esc)"
          aria-label="Close Fullscreen"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  const canvasBgStyle = {
    backgroundColor: '#070c18',
    backgroundImage:
      'radial-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px), radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.14), transparent 55%)',
    backgroundSize: '24px 24px, 100% 100%',
  };

  return (
    <>
      <div
        className={`w-full rounded-2xl overflow-hidden border border-[var(--border-strong)] shadow-lg ${
          large ? 'my-1' : 'my-5'
        }`}
      >
        {/* Canvas Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0b1222] border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-4 h-4 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100 truncate">
                {title || (isMindMap ? 'Interactive Concept Mind Map' : 'Architecture & Concept Diagram')}
              </p>
              <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                <Move className="w-2.5 h-2.5" />
                Drag to pan · Ctrl+Scroll to zoom · {nodeCount} concepts mapped
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusPill label={isMindMap ? 'Mind Map' : 'Vector SVG'} variant="primary" dot />
            <Toolbar />
          </div>
        </div>

        {/* Interactive Blueprint Canvas */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          style={canvasBgStyle}
          className={`relative w-full overflow-hidden flex items-center justify-center select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          } ${large ? 'min-h-[540px] h-[62vh]' : 'min-h-[300px] py-8 px-4'}`}
        >
          {renderError ? (
            <div className="text-rose-300 p-5 border border-rose-500/30 rounded-xl bg-rose-500/10 text-xs max-w-md text-center space-y-2">
              <p className="font-semibold">Diagram syntax could not be rendered</p>
              <p className="text-rose-200/75 text-[11px]">{renderError}</p>
            </div>
          ) : svg ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 0.16s ease-out',
              }}
              className="w-full flex items-center justify-center [&>svg]:max-w-none [&>svg]:h-auto [&>svg]:drop-shadow-[0_8px_24px_rgba(79,70,229,0.22)]"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
              <span className="text-xs font-medium">Rendering vector concept map...</span>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Presentation Mode */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isFullscreen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={canvasBgStyle}
                className="fixed inset-0 z-[9999] flex flex-col"
              >
                <div className="flex items-center justify-between gap-3 px-6 py-4 bg-[#0b1222]/90 border-b border-white/10 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                      <BrainCircuit className="w-4 h-4 text-indigo-300" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {title || 'Interactive Concept Mind Map'}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Fullscreen Presentation Mode · Drag to pan · Scroll to zoom · Press Esc to close
                      </p>
                    </div>
                  </div>
                  <Toolbar fullscreen />
                </div>

                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  onWheel={handleWheel}
                  className={`flex-1 w-full overflow-hidden flex items-center justify-center select-none ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  {svg ? (
                    <motion.div
                      initial={{ scale: 0.94, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transformOrigin: 'center center',
                        transition: isDragging ? 'none' : 'transform 0.14s ease-out',
                      }}
                      className="flex items-center justify-center [&>svg]:max-w-none [&>svg]:drop-shadow-[0_12px_36px_rgba(79,70,229,0.28)]"
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                  ) : (
                    <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
