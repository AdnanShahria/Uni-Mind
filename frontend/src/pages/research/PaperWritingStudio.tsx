import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  Sparkles,
  Loader2,
  CheckCircle2,
  FileText,
  BarChart3,
  BookMarked,
  Copy,
  ChevronDown,
  ChevronUp,
  Save,
  Eye,
  EyeOff,
  Type,
} from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { MetricCard } from '../../components/base/MetricCard';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import toast from 'react-hot-toast';

interface Section {
  key: string;
  label: string;
  subtitle: string;
  placeholder: string;
  wordTarget: number;
  icon: React.ReactNode;
}

const SECTIONS: Section[] = [
  {
    key: 'abstract',
    label: 'Abstract',
    subtitle: 'Brief summary of the entire paper (150–300 words)',
    placeholder:
      'Summarize the purpose, methodology, results, and significance of your research in a concise paragraph...',
    wordTarget: 250,
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  {
    key: 'introduction',
    label: 'Introduction',
    subtitle: 'Background, motivation, and research objectives',
    placeholder:
      'Introduce the research topic, establish the context, identify the research gap, and state your objectives and contributions...',
    wordTarget: 600,
    icon: <Type className="w-3.5 h-3.5" />,
  },
  {
    key: 'literature_review',
    label: 'Literature Review',
    subtitle: 'Survey of relevant existing research',
    placeholder:
      'Review and critically analyze prior work in your field. Identify trends, gaps, and how your work relates...',
    wordTarget: 800,
    icon: <BookMarked className="w-3.5 h-3.5" />,
  },
  {
    key: 'methodology',
    label: 'Methodology',
    subtitle: 'Research design, data collection, and analysis methods',
    placeholder:
      'Describe your research design, data sources, sample selection, tools, procedures, and how you analyzed the data...',
    wordTarget: 700,
    icon: <BarChart3 className="w-3.5 h-3.5" />,
  },
  {
    key: 'results',
    label: 'Results / Findings',
    subtitle: 'Objective presentation of your data and outcomes',
    placeholder:
      'Present your findings clearly and objectively. Use data, statistics, and figures to support your results...',
    wordTarget: 600,
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  {
    key: 'discussion',
    label: 'Discussion',
    subtitle: 'Interpret results, compare with prior work, acknowledge limitations',
    placeholder:
      'Interpret your results in the context of your research questions. Discuss implications, compare with existing literature, and address limitations...',
    wordTarget: 700,
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    key: 'conclusion',
    label: 'Conclusion',
    subtitle: 'Summary of contributions and future directions',
    placeholder:
      'Summarize your key contributions, restate findings in the context of the research objectives, and suggest directions for future research...',
    wordTarget: 350,
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  {
    key: 'references',
    label: 'References',
    subtitle: 'Full bibliography (APA, MLA, or IEEE format)',
    placeholder:
      'List all references cited in your paper. Format consistently (e.g., APA):\n\nAuthor, A. A. (Year). Title of work. Publisher. https://doi.org/xxxxx\n...',
    wordTarget: 400,
    icon: <BookMarked className="w-3.5 h-3.5" />,
  },
];

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const AI_SUGGESTIONS: Record<string, string> = {
  abstract:
    'An AI-generated abstract briefly states: (1) the problem addressed, (2) the methodology used, (3) the key results obtained, and (4) the significance of the findings. Aim for 200–250 words with no citations.',
  introduction:
    'A strong introduction should: hook the reader with the problem importance, provide background context, review related work briefly, identify the research gap, and clearly state your research objectives and contributions.',
  literature_review:
    'Structure your literature review thematically or chronologically. Group related works together, critically evaluate each, and synthesize how they relate to your research question. End with a clear statement of the gap your work fills.',
  methodology:
    'Describe your research design (qualitative/quantitative/mixed), sampling strategy, data collection instruments, procedures followed, and analysis methods. Make it reproducible so another researcher can replicate your study.',
  results:
    'Present results objectively without interpretation. Use tables and figures referenced in text. State statistical significance where applicable. Report both expected and unexpected findings.',
  discussion:
    'Interpret what your results mean. Connect findings back to your research questions. Compare with prior work. Discuss theoretical and practical implications. Acknowledge limitations honestly.',
  conclusion:
    'Restate your main contributions concisely. Summarize how findings advance the field. Suggest specific, actionable future research directions. Avoid introducing new information here.',
  references:
    'Ensure every source cited in the paper appears here. Format consistently. Verify DOIs are active. Include page numbers for book chapters.',
};

const SectionEditor = ({
  section,
  value,
  onChange,
  onAiSuggest,
}: {
  section: Section;
  value: string;
  onChange: (val: string) => void;
  onAiSuggest: (key: string) => void;
}) => {
  const [expanded, setExpanded] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const words = countWords(value);
  const pct = Math.min(100, Math.round((words / section.wordTarget) * 100));
  const complete = words >= section.wordTarget;

  return (
    <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
      <button
        type="button"
        className="w-full text-left flex items-center justify-between gap-4 px-5 py-4 hover:bg-[var(--surface-2)]/50 transition-colors"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex items-center justify-center w-8 h-8 rounded-xl border shrink-0 ${
              complete
                ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-500'
                : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-primary'
            }`}
          >
            {section.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[var(--text-primary)] font-outfit">
                {section.label}
              </span>
              {complete && <StatusPill label="Complete" variant="success" />}
            </div>
            <p className="text-xs text-[var(--text-muted)] font-poppins truncate">
              {section.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span
              className={`text-xs font-semibold tabular-nums ${
                complete
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {words} / {section.wordTarget}w
            </span>
            <div className="h-1.5 w-20 bg-[var(--surface-2)] rounded-full mt-1 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  complete ? 'bg-emerald-500' : 'bg-primary'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
          )}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAiSuggest(section.key)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 text-xs font-medium transition-colors"
                  >
                    <Sparkles className="w-3 h-3" /> AI Guide
                  </button>
                  {value && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(value);
                        toast.success(`${section.label} copied!`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium transition-colors"
                >
                  {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showPreview ? 'Edit' : 'Preview'}
                </button>
              </div>

              {showPreview ? (
                <div className="min-h-[140px] bg-[var(--surface-0)] border border-[var(--border-subtle)] rounded-xl p-4 text-sm text-[var(--text-primary)] font-poppins leading-relaxed whitespace-pre-wrap">
                  {value || (
                    <span className="text-[var(--text-muted)] italic">Nothing written yet...</span>
                  )}
                </div>
              ) : (
                <textarea
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder={section.placeholder}
                  rows={8}
                  className="w-full bg-[var(--surface-0)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl p-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors font-mono leading-relaxed resize-y min-h-[140px]"
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const PaperWritingStudio = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [paper, setPaper] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const storageKey = `paper_writing_${id}`;
  const [content, setContent] = useState<Record<string, string>>({});
  const [aiModalSection, setAiModalSection] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const {
          data: { user },
        } = await turso.auth.getUser();
        if (!user) {
          navigate('/auth');
          return;
        }

        const { data: papers } = await turso.from('research_papers').select('*').eq('id', id);
        if (!papers || papers.length === 0) {
          navigate('/app/research');
          return;
        }
        setPaper(papers[0]);

        const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
        if (Object.keys(stored).length > 0) {
          setContent(stored);
        } else {
          const initial: Record<string, string> = {};
          SECTIONS.forEach((s) => {
            initial[s.key] = '';
          });
          if (
            papers[0].abstract &&
            papers[0].abstract !== 'In-progress research project started on UniMind.'
          ) {
            initial.abstract = papers[0].abstract;
          }
          setContent(initial);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load writing studio');
      } finally {
        setIsLoading(false);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate]);

  const handleSectionChange = useCallback(
    (key: string, value: string) => {
      setContent((prev) => {
        const updated = { ...prev, [key]: value };
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          localStorage.setItem(storageKey, JSON.stringify(updated));
          setLastSaved(new Date());
        }, 800);
        return updated;
      });
    },
    [storageKey]
  );

  const saveToDb = async () => {
    setIsSaving(true);
    try {
      const abstractText = content.abstract || '';
      await turso.from('research_papers').update({ abstract: abstractText }).eq('id', id);
      localStorage.setItem(storageKey, JSON.stringify(content));
      setLastSaved(new Date());
      toast.success('Paper saved successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save paper');
    } finally {
      setIsSaving(false);
    }
  };

  const exportPaper = () => {
    const lines: string[] = [
      paper?.title?.toUpperCase() || 'RESEARCH PAPER',
      paper?.authors ? `\nAuthors: ${paper.authors}` : '',
      `Exported from UniMind — ${new Date().toLocaleDateString()}`,
      '═'.repeat(70),
      '',
      ...SECTIONS.flatMap((sec) => [
        '─'.repeat(70),
        sec.label.toUpperCase(),
        '─'.repeat(70),
        content[sec.key] || '(Not written yet)',
        '',
      ]),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(paper?.title || 'paper').replace(/\s+/g, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Paper exported!');
  };

  const totalWords = Object.values(content).join(' ').split(/\s+/).filter(Boolean).length;
  const completedSections = SECTIONS.filter(
    (s) => countWords(content[s.key] || '') >= s.wordTarget
  ).length;
  const overallPct = Math.round((completedSections / SECTIONS.length) * 100);
  const activeGuideSection = aiModalSection ? SECTIONS.find((s) => s.key === aiModalSection) : null;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-sm font-poppins text-[var(--text-muted)]">
          Loading Writing Studio...
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 md:p-6 lg:p-8 max-w-[1000px] mx-auto space-y-6 pb-20"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(`/app/research/${id}`)}
          className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-xs sm:text-sm font-medium font-poppins bg-[var(--surface-1)] hover:bg-[var(--surface-2)] px-4 py-2 rounded-xl border border-[var(--border-subtle)]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Project
        </button>
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <span className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider font-poppins">
            Paper Writing Studio
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <StatusPill label="Manuscript Studio" variant="primary" className="mb-2" />
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] font-outfit leading-tight tracking-tight">
              {paper?.title || 'Untitled Project'}
            </h1>
            {lastSaved && (
              <p className="text-xs text-[var(--text-muted)] font-poppins mt-1 inline-flex items-center gap-1 tabular-nums">
                <Save className="w-3 h-3" /> Auto-saved {lastSaved.toLocaleTimeString()}
              </p>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={saveToDb}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Paper
            </button>
            <button
              type="button"
              onClick={exportPaper}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export .txt
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <MetricCard
            label="Total Words"
            value={<AnimatedCounter value={totalWords} /> as unknown as number}
            icon={<Type className="w-4 h-4" />}
          />
          <MetricCard
            label="Sections Done"
            value={`${completedSections} / ${SECTIONS.length}`}
            icon={<CheckCircle2 className="w-4 h-4" />}
          />
          <MetricCard
            label="Est. Pages"
            value={<AnimatedCounter value={Math.max(1, Math.round(totalWords / 275))} prefix="~" /> as unknown as number}
            icon={<FileText className="w-4 h-4" />}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5 text-xs">
            <span className="text-[var(--text-muted)]">Overall Paper Progress</span>
            <span className="font-semibold text-primary tabular-nums">{overallPct}%</span>
          </div>
          <div className="h-2 bg-[var(--surface-2)] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              animate={{ width: `${overallPct}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((sec) => {
          const wc = countWords(content[sec.key] || '');
          const done = wc >= sec.wordTarget;
          return (
            <button
              key={sec.key}
              type="button"
              onClick={() => {
                document
                  .getElementById(`section-${sec.key}`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                done
                  ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                  : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {done && <CheckCircle2 className="w-3 h-3" />}
              {sec.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {SECTIONS.map((sec) => (
          <div key={sec.key} id={`section-${sec.key}`}>
            <SectionEditor
              section={sec}
              value={content[sec.key] || ''}
              onChange={(val) => handleSectionChange(sec.key, val)}
              onAiSuggest={(key) => setAiModalSection(key)}
            />
          </div>
        ))}
      </div>

      <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl px-5 py-3 shadow-xl">
        <div className="text-xs text-[var(--text-muted)] tabular-nums">
          <span className="font-semibold text-[var(--text-primary)]">
            {totalWords.toLocaleString()}
          </span>{' '}
          words ·{' '}
          <span className="font-semibold text-primary">
            {completedSections}/{SECTIONS.length}
          </span>{' '}
          sections complete
          {lastSaved && <span className="ml-2">· Saved {lastSaved.toLocaleTimeString()}</span>}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={saveToDb}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
            Save
          </button>
          <button
            type="button"
            onClick={exportPaper}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium transition-colors"
          >
            <Download className="w-3 h-3" /> Export
          </button>
        </div>
      </div>

      <SpringModal
        isOpen={Boolean(aiModalSection)}
        onClose={() => setAiModalSection(null)}
        size="md"
        title={`AI Writing Guide — ${activeGuideSection?.label || ''}`}
        subtitle="Structured academic guidance for this section"
      >
        <div className="space-y-5 font-poppins">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {aiModalSection ? AI_SUGGESTIONS[aiModalSection] || '' : ''}
          </p>
          <div className="flex gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                if (aiModalSection) {
                  handleSectionChange(aiModalSection, AI_SUGGESTIONS[aiModalSection] || '');
                  toast.success('Suggestion inserted!');
                }
                setAiModalSection(null);
              }}
              className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors"
            >
              Insert as Draft
            </button>
            <button
              type="button"
              onClick={() => setAiModalSection(null)}
              className="flex-1 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </SpringModal>
    </motion.div>
  );
};
