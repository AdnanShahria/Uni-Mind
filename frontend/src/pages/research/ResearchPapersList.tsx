import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  TrendingUp,
  Sparkles,
  Loader2,
  Copy,
  ChevronDown,
  Activity,
  PenLine,
  BookOpen,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { callAI } from '../../utils/aiClient';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill, type StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';

const STATUS_VARIANT: Record<string, StatusPillVariant> = {
  completed: 'success',
  reading: 'info',
  writing: 'primary',
};

export const ResearchPapersList = ({ displayPapers }: { displayPapers: any[] }) => {
  const [summarizingId, setSummarizingId] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [citationOpenId, setCitationOpenId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'All' | 'Reading' | 'Writing' | 'Completed'>('All');

  const filteredPapers = displayPapers.filter((paper) => {
    if (activeFilter === 'All') return true;
    return paper.status?.toLowerCase() === activeFilter.toLowerCase();
  });

  const handleSummarize = async (paper: any) => {
    if (summaries[paper.id]) {
      const newSummaries = { ...summaries };
      delete newSummaries[paper.id];
      setSummaries(newSummaries);
      return;
    }

    if (!paper.abstract) {
      toast.error('No abstract available to summarize.');
      return;
    }

    setSummarizingId(paper.id);
    try {
      const summary = await callAI(
        [
          {
            role: 'system',
            content:
              'You are an expert research assistant. Read the following paper abstract and provide a concise, 3-bullet-point summary of the core findings or contributions. Keep it very short and easy to read.',
          },
          { role: 'user', content: `Title: ${paper.title}\n\nAbstract: ${paper.abstract}` },
        ],
        {
          groqModel: 'llama-3.3-70b-versatile',
          temperature: 0.3,
          max_tokens: 300,
        }
      );

      setSummaries((prev) => ({ ...prev, [paper.id]: summary }));
    } catch (error) {
      console.error(error);
      toast.error('Failed to summarize paper. Please try again.');
    } finally {
      setSummarizingId(null);
    }
  };

  const handleCopyCitation = (paper: any, style: 'APA' | 'MLA' | 'IEEE') => {
    let citation = '';
    const authors = paper.authors;
    const year = paper.year;
    const title = paper.title;
    const journal = paper.journal || 'arXiv Preprint';

    if (style === 'APA') {
      citation = `${authors} (${year}). ${title}. ${journal}.`;
    } else if (style === 'MLA') {
      citation = `${authors}. "${title}." ${journal}, ${year}.`;
    } else if (style === 'IEEE') {
      citation = `${authors}, "${title}," ${journal}, ${year}.`;
    }

    navigator.clipboard.writeText(citation);
    toast.success(`${style} Citation copied!`);
    setCitationOpenId(null);
  };

  return (
    <div className="lg:col-span-2 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-primary shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
            My Library
          </h3>
        </div>

        <SlidingTabs<'All' | 'Reading' | 'Writing' | 'Completed'>
          activeTab={activeFilter}
          onChange={setActiveFilter}
          tabs={[
            { id: 'All', label: 'All' },
            { id: 'Reading', label: 'Reading' },
            { id: 'Writing', label: 'Writing' },
            { id: 'Completed', label: 'Completed' },
          ]}
        />
      </div>

      <div className="p-4 space-y-3">
        {filteredPapers.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="No papers found"
            description="Create a new research project or switch to Discover Papers to save papers from arXiv."
          />
        ) : (
          filteredPapers.map((paper, i) => {
            const statusKey = (paper.status || 'reading').toLowerCase();
            const statusLabel = statusKey.replace('_', ' ');
            const formattedStatus = statusLabel.charAt(0).toUpperCase() + statusLabel.slice(1);

            return (
              <motion.div
                key={paper.id || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.25) }}
              >
                <TactileCard className="p-4 sm:p-5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/app/research/${paper.id}`}
                        className="text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] font-outfit hover:text-primary transition-colors block leading-snug"
                      >
                        {paper.title}
                      </Link>
                      <p className="text-xs text-[var(--text-secondary)] font-poppins mt-1.5">
                        {paper.authors}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 tabular-nums">
                        {paper.journal} · {paper.year}
                      </p>

                      <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
                        <StatusPill
                          label={formattedStatus}
                          variant={STATUS_VARIANT[statusKey] || 'warning'}
                          dot
                        />
                        <span className="text-[11px] text-[var(--text-muted)] font-poppins inline-flex items-center gap-1 tabular-nums">
                          <TrendingUp className="w-3.5 h-3.5" /> {paper.citations} citations
                        </span>

                        <button
                          type="button"
                          onClick={() => handleSummarize(paper)}
                          disabled={summarizingId === paper.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors border ${
                            summaries[paper.id]
                              ? 'bg-primary/12 text-primary border-primary/30'
                              : 'bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {summarizingId === paper.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          {summaries[paper.id] ? 'Hide Summary' : 'AI Summarize'}
                        </button>
                      </div>

                      <AnimatePresence>
                        {summaries[paper.id] && (
                          <motion.div
                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                            animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="bg-[var(--surface-1)] border border-primary/25 rounded-xl p-4">
                              <div className="flex items-center gap-1.5 mb-2">
                                <Sparkles className="w-3.5 h-3.5 text-primary" />
                                <h4 className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                                  AI Summary
                                </h4>
                              </div>
                              <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] font-poppins leading-relaxed whitespace-pre-wrap">
                                {summaries[paper.id]}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <div className="flex gap-1.5">
                        <Link
                          to={`/app/research/${paper.id}/audit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-indigo-500/35 text-indigo-600 dark:text-indigo-400 text-[11px] font-medium transition-colors"
                          title="Open Audit File"
                        >
                          <Activity className="w-3 h-3" /> Audit
                        </Link>
                        <Link
                          to={`/app/research/${paper.id}/write`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-primary/35 text-primary text-[11px] font-medium transition-colors"
                          title="Open Writing Studio"
                        >
                          <PenLine className="w-3 h-3" /> Write
                        </Link>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setCitationOpenId(citationOpenId === paper.id ? null : paper.id)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-[11px] font-medium"
                        >
                          <Copy className="w-3 h-3" />
                          Cite
                          <ChevronDown className="w-3 h-3" />
                        </button>

                        <AnimatePresence>
                          {citationOpenId === paper.id && (
                            <>
                              <div
                                className="fixed inset-0 z-20"
                                onClick={() => setCitationOpenId(null)}
                              />
                              <motion.div
                                initial={{ opacity: 0, y: 4, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                                className="absolute right-0 top-full mt-1 w-32 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden z-30 py-1"
                              >
                                {(['APA', 'MLA', 'IEEE'] as const).map((style) => (
                                  <button
                                    key={style}
                                    type="button"
                                    onClick={() => handleCopyCitation(paper, style)}
                                    className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                                  >
                                    {style} Format
                                  </button>
                                ))}
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </TactileCard>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};
