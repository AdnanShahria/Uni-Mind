import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Tag,
  Link2,
  FileText,
  Sparkles,
  Download,
  Shield,
  TrendingUp,
  Clock,
  BookMarked,
  AlertTriangle,
  Loader2,
  Copy,
  ChevronDown,
  ChevronUp,
  Activity,
  Target,
  BarChart3,
  Globe,
  Hash,
} from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { MetricCard } from '../../components/base/MetricCard';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { StatusPill, type StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import toast from 'react-hot-toast';

interface Milestone {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
}

interface ActivityLog {
  id: string;
  action: string;
  timestamp: string;
  category: 'status' | 'note' | 'milestone' | 'reference' | 'system';
}

interface Reference {
  id: string;
  title: string;
  authors: string;
  doi: string;
  year: string;
  url: string;
}

interface ComplianceItem {
  id: string;
  label: string;
  checked: boolean;
  severity: 'low' | 'medium' | 'high';
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const CATEGORY_VARIANT: Record<ActivityLog['category'], StatusPillVariant> = {
  status: 'info',
  note: 'warning',
  milestone: 'success',
  reference: 'primary',
  system: 'neutral',
};

const DEFAULT_MILESTONES: Omit<Milestone, 'id'>[] = [
  { label: 'Literature Review', completed: false },
  { label: 'Research Question & Hypothesis', completed: false },
  { label: 'Methodology Design', completed: false },
  { label: 'Data Collection / Experiment', completed: false },
  { label: 'Data Analysis', completed: false },
  { label: 'Draft Writing', completed: false },
  { label: 'Peer Review / Revision', completed: false },
  { label: 'Final Submission', completed: false },
];

const DEFAULT_COMPLIANCE: Omit<ComplianceItem, 'id'>[] = [
  { label: 'IRB / Ethics Committee Approval', checked: false, severity: 'high' },
  { label: 'Informed Consent (if human subjects)', checked: false, severity: 'high' },
  { label: 'Data Privacy & GDPR Compliance', checked: false, severity: 'high' },
  { label: 'Conflict of Interest Declared', checked: false, severity: 'medium' },
  { label: 'Funding Source Disclosed', checked: false, severity: 'medium' },
  { label: 'Open Access / Licensing Decision Made', checked: false, severity: 'low' },
  { label: 'Data Repository Submission Planned', checked: false, severity: 'low' },
];

const SectionCard = ({
  title,
  icon,
  children,
  defaultOpen = true,
  accent = 'text-primary',
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  accent?: string;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--surface-2)]/60 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className={accent}>{icon}</span>
          <span className="text-sm font-semibold text-[var(--text-primary)] font-outfit">
            {title}
          </span>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-4 border-t border-[var(--border-subtle)]">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const ResearchAuditPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [paper, setPaper] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLog[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  const [references, setReferences] = useState<Reference[]>([]);
  const [newRef, setNewRef] = useState<Omit<Reference, 'id'>>({
    title: '',
    authors: '',
    doi: '',
    year: '',
    url: '',
  });
  const [showRefForm, setShowRefForm] = useState(false);

  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [aiSummary, setAiSummary] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [wordCount, setWordCount] = useState(0);

  const storageKey = `audit_${id}`;

  const persistState = useCallback(
    (update: Record<string, any>) => {
      try {
        const existing = JSON.parse(localStorage.getItem(storageKey) || '{}');
        localStorage.setItem(storageKey, JSON.stringify({ ...existing, ...update }));
      } catch {
        // ignore
      }
    },
    [storageKey]
  );

  const addLog = useCallback(
    (action: string, category: ActivityLog['category']) => {
      const entry: ActivityLog = {
        id: crypto.randomUUID(),
        action,
        timestamp: new Date().toISOString(),
        category,
      };
      setActivityLog((prev) => {
        const updated = [entry, ...prev].slice(0, 50);
        persistState({ activityLog: updated });
        return updated;
      });
    },
    [persistState]
  );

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

        setMilestones(
          stored.milestones ?? DEFAULT_MILESTONES.map((m) => ({ ...m, id: crypto.randomUUID() }))
        );
        setActivityLog(
          stored.activityLog ?? [
            {
              id: crypto.randomUUID(),
              action: 'Research project created on UniMind',
              timestamp: papers[0].created_at || new Date().toISOString(),
              category: 'system' as const,
            },
          ]
        );
        setTags(stored.tags ?? []);
        setReferences(stored.references ?? []);
        setCompliance(
          stored.compliance ?? DEFAULT_COMPLIANCE.map((c) => ({ ...c, id: crypto.randomUUID() }))
        );
        setAiSummary(stored.aiSummary ?? '');

        const wsKey = `paper_writing_${id}`;
        const wsData = JSON.parse(localStorage.getItem(wsKey) || '{}');
        const totalWords = Object.values(wsData as Record<string, string>)
          .join(' ')
          .split(/\s+/)
          .filter(Boolean).length;
        setWordCount(totalWords);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load audit data');
      } finally {
        setIsLoading(false);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate]);

  const toggleMilestone = (milId: string) => {
    setMilestones((prev) => {
      const updated = prev.map((m) => {
        if (m.id !== milId) return m;
        const completed = !m.completed;
        if (completed) addLog(`Milestone completed: "${m.label}"`, 'milestone');
        return { ...m, completed, completedAt: completed ? new Date().toISOString() : undefined };
      });
      persistState({ milestones: updated });
      return updated;
    });
  };

  const addMilestone = () => {
    const label = prompt('Enter milestone name:');
    if (!label?.trim()) return;
    const m: Milestone = { id: crypto.randomUUID(), label: label.trim(), completed: false };
    setMilestones((prev) => {
      const updated = [...prev, m];
      persistState({ milestones: updated });
      return updated;
    });
    addLog(`Milestone added: "${label.trim()}"`, 'milestone');
  };

  const deleteMilestone = (milId: string) => {
    setMilestones((prev) => {
      const updated = prev.filter((m) => m.id !== milId);
      persistState({ milestones: updated });
      return updated;
    });
  };

  const completedCount = milestones.filter((m) => m.completed).length;
  const progressPct =
    milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const addTag = () => {
    if (!newTag.trim() || tags.includes(newTag.trim())) return;
    const updated = [...tags, newTag.trim()];
    setTags(updated);
    persistState({ tags: updated });
    setNewTag('');
    addLog(`Keyword tag added: "${newTag.trim()}"`, 'system');
  };

  const removeTag = (tag: string) => {
    const updated = tags.filter((t) => t !== tag);
    setTags(updated);
    persistState({ tags: updated });
  };

  const addReference = () => {
    if (!newRef.title.trim()) {
      toast.error('Title is required');
      return;
    }
    const ref: Reference = { ...newRef, id: crypto.randomUUID() };
    const updated = [...references, ref];
    setReferences(updated);
    persistState({ references: updated });
    setNewRef({ title: '', authors: '', doi: '', year: '', url: '' });
    setShowRefForm(false);
    addLog(`Reference added: "${ref.title}"`, 'reference');
    toast.success('Reference saved!');
  };

  const deleteReference = (refId: string) => {
    const updated = references.filter((r) => r.id !== refId);
    setReferences(updated);
    persistState({ references: updated });
    addLog('Reference removed', 'reference');
  };

  const copyRefAPA = (ref: Reference) => {
    const citation = `${ref.authors} (${ref.year}). ${ref.title}. ${
      ref.doi ? `https://doi.org/${ref.doi}` : ref.url
    }`;
    navigator.clipboard.writeText(citation);
    toast.success('APA citation copied!');
  };

  const toggleCompliance = (cId: string) => {
    setCompliance((prev) => {
      const updated = prev.map((c) => (c.id === cId ? { ...c, checked: !c.checked } : c));
      persistState({ compliance: updated });
      return updated;
    });
  };

  const complianceScore = Math.round(
    (compliance.filter((c) => c.checked).length / (compliance.length || 1)) * 100
  );

  const generateAISummary = () => {
    setAiGenerating(true);
    setTimeout(() => {
      const completed = milestones.filter((m) => m.completed).map((m) => m.label);
      const pending = milestones.filter((m) => !m.completed).map((m) => m.label);
      const summary = `AI Audit Summary — ${paper?.title || 'Research Project'}

Progress Assessment: ${progressPct}% complete (${completedCount}/${milestones.length} milestones).

Completed Phases: ${completed.length > 0 ? completed.join(', ') : 'None yet'}.

Pending Phases: ${pending.length > 0 ? pending.join(', ') : 'All phases complete — ready for submission!'}.

References Catalogued: ${references.length} sources tracked. ${
        references.length < 5
          ? 'Consider expanding your literature base.'
          : 'Strong citation foundation established.'
      }

Compliance Score: ${complianceScore}% (${compliance.filter((c) => c.checked).length}/${
        compliance.length
      } items cleared). ${
        complianceScore < 60
          ? 'Several compliance items require attention before submission.'
          : 'Compliance posture is solid.'
      }

Keywords: ${
        tags.length > 0 ? tags.join(', ') : 'No keywords tagged yet — add keywords for discoverability.'
      }

Recommendation: ${
        progressPct < 50
          ? 'Focus on completing early-stage milestones and validating your hypothesis before data collection.'
          : progressPct < 80
          ? 'Strong momentum. Prioritize analysis and begin drafting key sections.'
          : 'Near completion. Initiate peer review and finalize remaining compliance checks.'
      }`;
      setAiSummary(summary);
      persistState({ aiSummary: summary });
      setAiGenerating(false);
      addLog('AI Audit Summary generated', 'system');
      toast.success('AI Summary ready!');
    }, 1200);
  };

  const impactScore = Math.min(
    100,
    Math.round(
      progressPct * 0.4 +
        Math.min(references.length * 5, 25) +
        complianceScore * 0.2 +
        tags.length * 2 +
        (wordCount > 500 ? 15 : wordCount > 100 ? 8 : 0)
    )
  );

  const exportAudit = () => {
    const lines: string[] = [
      'RESEARCH AUDIT REPORT',
      `Generated by UniMind — ${new Date().toLocaleDateString()}`,
      '─'.repeat(60),
      '',
      `PROJECT: ${paper?.title || 'Untitled'}`,
      `STATUS: ${paper?.status?.replace('_', ' ').toUpperCase() || 'N/A'}`,
      `STARTED: ${paper?.created_at ? new Date(paper.created_at).toLocaleDateString() : 'N/A'}`,
      '',
      `PROGRESS: ${progressPct}% (${completedCount}/${milestones.length} milestones)`,
      `IMPACT SCORE: ${impactScore}/100`,
      `COMPLIANCE: ${complianceScore}%`,
      `WORD COUNT: ${wordCount}`,
      '',
      '─'.repeat(60),
      'MILESTONES',
      '─'.repeat(60),
      ...milestones.map(
        (m) =>
          `[${m.completed ? '✓' : ' '}] ${m.label}${m.completedAt ? ` — ${formatTime(m.completedAt)}` : ''}`
      ),
      '',
      '─'.repeat(60),
      'KEYWORDS / TAGS',
      '─'.repeat(60),
      tags.length > 0 ? tags.join(', ') : '(none)',
      '',
      '─'.repeat(60),
      `REFERENCES (${references.length})`,
      '─'.repeat(60),
      ...references.map(
        (r, i) =>
          `[${i + 1}] ${r.authors} (${r.year}). ${r.title}.${r.doi ? ` DOI: ${r.doi}` : ''}${
            r.url ? ` URL: ${r.url}` : ''
          }`
      ),
      '',
      '─'.repeat(60),
      'COMPLIANCE CHECKLIST',
      '─'.repeat(60),
      ...compliance.map((c) => `[${c.checked ? '✓' : ' '}] [${c.severity.toUpperCase()}] ${c.label}`),
      '',
      '─'.repeat(60),
      'ACTIVITY LOG',
      '─'.repeat(60),
      ...activityLog.map((a) => `${formatTime(a.timestamp)} — [${a.category.toUpperCase()}] ${a.action}`),
      '',
      aiSummary ? `${'─'.repeat(60)}\n${aiSummary}` : '',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_${(paper?.title || 'research').replace(/\s+/g, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Audit report exported!');
    addLog('Audit report exported', 'system');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-sm font-poppins text-[var(--text-muted)]">
          Loading Research Audit...
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6 pb-16"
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
          <Activity className="w-4 h-4 text-primary" />
          <span className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider font-poppins">
            Research Audit File
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <StatusPill label="Audit File" variant="primary" className="mb-2" />
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text-primary)] font-outfit leading-tight tracking-tight">
              {paper?.title || 'Untitled Project'}
            </h1>
            <p className="text-[var(--text-muted)] text-xs sm:text-sm font-poppins mt-1">
              {paper?.authors} · Started{' '}
              {paper?.created_at ? new Date(paper.created_at).toLocaleDateString() : 'N/A'}
            </p>
          </div>
          <button
            type="button"
            onClick={exportAudit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold font-poppins transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Audit Report
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard
            label="Progress"
            value={<AnimatedCounter value={progressPct} suffix="%" /> as unknown as number}
            icon={<Target className="w-4 h-4" />}
          />
          <MetricCard
            label="References"
            value={<AnimatedCounter value={references.length} /> as unknown as number}
            icon={<BookMarked className="w-4 h-4" />}
          />
          <MetricCard
            label="Compliance"
            value={<AnimatedCounter value={complianceScore} suffix="%" /> as unknown as number}
            icon={<Shield className="w-4 h-4" />}
          />
          <MetricCard
            label="Impact Score"
            value={<AnimatedCounter value={impactScore} suffix="/100" /> as unknown as number}
            icon={<TrendingUp className="w-4 h-4" />}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <SectionCard
            title="Research Milestones"
            icon={<Target className="w-4 h-4" />}
            accent="text-emerald-500"
          >
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5 text-xs">
                <span className="text-[var(--text-muted)] tabular-nums">
                  {completedCount} / {milestones.length} complete
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 bg-[var(--surface-2)] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-emerald-500 rounded-full"
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border-subtle)] group"
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestone(m.id)}
                    className="shrink-0"
                    aria-label={m.completed ? `Uncheck ${m.label}` : `Complete ${m.label}`}
                  >
                    {m.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--text-muted)] group-hover:text-primary transition-colors" />
                    )}
                  </button>
                  <span
                    className={`flex-1 text-xs sm:text-[13px] font-poppins font-medium ${
                      m.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {m.label}
                  </span>
                  {m.completedAt && (
                    <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                      {formatTime(m.completedAt)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteMilestone(m.id)}
                    aria-label={`Delete ${m.label}`}
                    className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-rose-500 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addMilestone}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Milestone
            </button>
          </SectionCard>

          <SectionCard
            title="Keyword Tags"
            icon={<Hash className="w-4 h-4" />}
            accent="text-amber-500"
            defaultOpen={false}
          >
            <div className="flex flex-wrap gap-2 mb-3">
              <AnimatePresence>
                {tags.map((tag) => (
                  <motion.span
                    key={tag}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    <Tag className="w-3 h-3 text-amber-500" />
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-[var(--text-muted)] hover:text-rose-500 transition-colors ml-0.5"
                    >
                      ×
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
              {tags.length === 0 && (
                <p className="text-[var(--text-muted)] text-xs">
                  No tags yet. Add keywords to improve discoverability.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. machine learning, NLP..."
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTag()}
                className="flex-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
              <button
                type="button"
                onClick={addTag}
                aria-label="Add tag"
                className="px-3 bg-primary hover:bg-primary/90 rounded-xl text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </SectionCard>

          <SectionCard
            title={`Reference Manager (${references.length})`}
            icon={<BookMarked className="w-4 h-4" />}
            accent="text-purple-500"
            defaultOpen={false}
          >
            <div className="space-y-2 mb-3">
              {references.length === 0 && (
                <p className="text-[var(--text-muted)] text-xs py-2">
                  No references added yet. Track your sources here.
                </p>
              )}
              {references.map((ref, i) => (
                <div
                  key={ref.id}
                  className="p-3 rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border-subtle)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                        [{i + 1}] {ref.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {ref.authors} {ref.year ? `· ${ref.year}` : ''}
                      </p>
                      {(ref.doi || ref.url) && (
                        <a
                          href={ref.doi ? `https://doi.org/${ref.doi}` : ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline mt-1"
                        >
                          <Globe className="w-3 h-3" />
                          {ref.doi ? `DOI: ${ref.doi}` : ref.url}
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyRefAPA(ref)}
                        className="p-1.5 text-[var(--text-muted)] hover:text-primary rounded-lg hover:bg-[var(--surface-1)] transition-colors"
                        title="Copy APA"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReference(ref.id)}
                        className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {showRefForm ? (
              <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                {[
                  { key: 'title', placeholder: 'Paper title *' },
                  { key: 'authors', placeholder: 'Author(s)' },
                  { key: 'year', placeholder: 'Year' },
                  { key: 'doi', placeholder: 'DOI (e.g. 10.1000/xyz)' },
                  { key: 'url', placeholder: 'URL (if no DOI)' },
                ].map(({ key, placeholder }) => (
                  <input
                    key={key}
                    type="text"
                    placeholder={placeholder}
                    value={(newRef as any)[key]}
                    onChange={(e) => setNewRef((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                  />
                ))}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={addReference}
                    className="flex-1 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors"
                  >
                    Save Reference
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRefForm(false)}
                    className="flex-1 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowRefForm(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Reference
              </button>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard
            title="Activity Log"
            icon={<Clock className="w-4 h-4" />}
            accent="text-primary"
          >
            <div className="space-y-2.5 max-h-64 overflow-y-auto custom-scrollbar pr-1">
              {activityLog.length === 0 && (
                <p className="text-[var(--text-muted)] text-xs">No activity yet.</p>
              )}
              {activityLog.map((log) => (
                <div key={log.id} className="flex items-start gap-2.5">
                  <StatusPill
                    label={log.category}
                    variant={CATEGORY_VARIANT[log.category]}
                    className="mt-0.5 capitalize"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--text-primary)] leading-snug">{log.action}</p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {formatTime(log.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Research Compliance Checklist"
            icon={<Shield className="w-4 h-4" />}
            accent="text-rose-500"
            defaultOpen={false}
          >
            <div className="flex items-center justify-between mb-3 text-xs">
              <span className="text-[var(--text-muted)] tabular-nums">
                {compliance.filter((c) => c.checked).length}/{compliance.length} cleared
              </span>
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                  complianceScore >= 70
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {complianceScore >= 70 ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {complianceScore}% compliant
              </span>
            </div>
            <div className="space-y-2">
              {compliance.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    toggleCompliance(item.id);
                    addLog(
                      `Compliance item ${item.checked ? 'unchecked' : 'checked'}: "${item.label}"`,
                      'system'
                    );
                  }}
                  className="w-full text-left flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
                >
                  {item.checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  )}
                  <span
                    className={`flex-1 text-xs font-medium ${
                      item.checked
                        ? 'text-[var(--text-muted)] line-through'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </span>
                  <StatusPill
                    label={item.severity}
                    variant={
                      item.severity === 'high'
                        ? 'danger'
                        : item.severity === 'medium'
                        ? 'warning'
                        : 'neutral'
                    }
                    className="capitalize"
                  />
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Impact Score Estimator"
            icon={<BarChart3 className="w-4 h-4" />}
            accent="text-primary"
            defaultOpen={false}
          >
            <div className="flex flex-col items-center py-4">
              <div className="relative w-28 h-28">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    className="stroke-[var(--surface-2)]"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke={
                      impactScore >= 70 ? '#10b981' : impactScore >= 40 ? '#f59e0b' : '#f43f5e'
                    }
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${impactScore * 2.638} 263.8`}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                    {impactScore}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">/100</span>
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-3 text-center">
                {impactScore >= 70
                  ? 'Strong research impact potential'
                  : impactScore >= 40
                  ? 'Moderate — keep building references & milestones'
                  : 'Early stage — complete more phases to raise score'}
              </p>
            </div>
            <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
              {[
                { label: 'Milestone Progress', value: progressPct, color: 'bg-emerald-500', weight: '40%' },
                { label: 'References', value: Math.min(references.length * 5, 25), color: 'bg-purple-500', weight: '25%' },
                { label: 'Compliance', value: complianceScore * 0.2, color: 'bg-rose-500', weight: '20%' },
                { label: 'Keywords & Content', value: Math.min(tags.length * 2 + (wordCount > 500 ? 15 : 0), 15), color: 'bg-amber-500', weight: '15%' },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between mb-1">
                    <span>{bar.label}</span>
                    <span className="text-[var(--text-muted)] tabular-nums">{bar.weight}</span>
                  </div>
                  <div className="h-1.5 bg-[var(--surface-2)] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${bar.color} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(100, bar.value)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Writing Stats"
            icon={<FileText className="w-4 h-4" />}
            accent="text-cyan-500"
            defaultOpen={false}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3 text-center">
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-medium">
                  Total Words
                </p>
                <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  {wordCount.toLocaleString()}
                </p>
              </div>
              <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3 text-center">
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mb-1 font-medium">
                  Est. Pages
                </p>
                <p className="text-2xl font-bold text-primary tabular-nums">
                  {Math.max(1, Math.round(wordCount / 275))}
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-3">
              Stats sync automatically from the Paper Writing Studio.
            </p>
          </SectionCard>
        </div>
      </div>

      <SectionCard
        title="AI Audit Summary Generator"
        icon={<Sparkles className="w-4 h-4" />}
        accent="text-primary"
        defaultOpen={false}
      >
        {aiSummary ? (
          <div className="space-y-3">
            <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-4 text-xs sm:text-sm text-[var(--text-secondary)] font-poppins leading-relaxed whitespace-pre-line">
              {aiSummary}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(aiSummary);
                  toast.success('Copied!');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium transition-colors"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Summary
              </button>
              <button
                type="button"
                onClick={() => {
                  setAiSummary('');
                  persistState({ aiSummary: '' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-rose-500 text-xs font-medium transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
              <button
                type="button"
                onClick={generateAISummary}
                disabled={aiGenerating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/15 border border-primary/25 text-primary text-xs font-semibold transition-colors"
              >
                {aiGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Regenerate
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed mb-4 max-w-xl mx-auto">
              Generate a structured audit summary based on your milestones, references, compliance
              status, and activity log.
            </p>
            <button
              type="button"
              onClick={generateAISummary}
              disabled={aiGenerating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {aiGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generating Summary...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Generate AI Audit Summary
                </>
              )}
            </button>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="External Resources & Links"
        icon={<Link2 className="w-4 h-4" />}
        accent="text-cyan-500"
        defaultOpen={false}
      >
        <ExternalLinksWidget
          addLog={addLog}
          persistState={persistState}
          storageKey={storageKey}
        />
      </SectionCard>
    </motion.div>
  );
};

const ExternalLinksWidget = ({
  addLog,
  persistState,
  storageKey,
}: {
  addLog: (action: string, cat: ActivityLog['category']) => void;
  persistState: (update: Record<string, any>) => void;
  storageKey: string;
}) => {
  const [links, setLinks] = useState<{ id: string; label: string; url: string }[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return stored.externalLinks ?? [];
    } catch {
      return [];
    }
  });
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const addLink = () => {
    if (!newUrl.trim()) {
      toast.error('URL is required');
      return;
    }
    const updated = [...links, { id: crypto.randomUUID(), label: newLabel || newUrl, url: newUrl }];
    setLinks(updated);
    persistState({ externalLinks: updated });
    setNewLabel('');
    setNewUrl('');
    addLog(`External link added: "${newLabel || newUrl}"`, 'reference');
  };

  const removeLink = (id: string) => {
    const updated = links.filter((l) => l.id !== id);
    setLinks(updated);
    persistState({ externalLinks: updated });
  };

  return (
    <div className="space-y-2">
      {links.length === 0 && (
        <p className="text-[var(--text-muted)] text-xs py-1">No external links added yet.</p>
      )}
      {links.map((link) => (
        <div
          key={link.id}
          className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border-subtle)] group"
        >
          <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
          <a
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="flex-1 text-xs text-primary hover:underline truncate"
          >
            {link.label}
          </a>
          <button
            type="button"
            onClick={() => removeLink(link.id)}
            aria-label={`Remove ${link.label}`}
            className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-rose-500 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <input
          type="text"
          placeholder="Label (optional)"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          className="sm:w-36 bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />
        <input
          type="url"
          placeholder="https://..."
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addLink()}
          className="flex-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />
        <button
          type="button"
          onClick={addLink}
          aria-label="Add external link"
          className="px-3 py-2 bg-primary hover:bg-primary/90 rounded-xl text-white transition-colors inline-flex items-center justify-center"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
