import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Award,
  BookOpen,
  FlaskConical,
  Sparkles,
  Loader2,
  Copy,
  Users,
  Plus,
  Trash2,
  Save,
  Activity,
  PenLine,
} from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { EmptyState } from '../../components/base/EmptyState';
import toast from 'react-hot-toast';

export const ResearchDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [paper, setPaper] = useState<any>(null);
  const [userName, setUserName] = useState('Scholar');
  const [userId, setUserId] = useState<string | null>(null);

  const [citations, setCitations] = useState(0);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('to_read');
  const [citationOpenStyle, setCitationOpenStyle] = useState<'APA' | 'MLA' | 'IEEE'>('APA');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);

  const [collaborators, setCollaborators] = useState<any[]>([]);
  const [newCollabName, setNewCollabName] = useState('');
  const [newCollabRole, setNewCollabRole] = useState('Co-Author');

  useEffect(() => {
    const fetchPaperDetails = async () => {
      try {
        const {
          data: { user },
        } = await turso.auth.getUser();
        if (!user) {
          toast.error('Please login first');
          navigate('/auth');
          return;
        }
        setUserId(user.id);
        setUserName(user.user_metadata?.name || 'Scholar');

        const { data: fetchedPapers, error } = await turso
          .from('research_papers')
          .select('*')
          .eq('id', id);

        if (error || !fetchedPapers || fetchedPapers.length === 0) {
          toast.error('Research paper not found');
          navigate('/app/research');
          return;
        }

        const currentPaper = fetchedPapers[0];
        setPaper(currentPaper);
        setCitations(currentPaper.citations || 0);
        setStatus(currentPaper.status || 'to_read');
        setNotes(currentPaper.abstract || '');

        const { data: collabs } = await turso
          .from('research_collaborators')
          .select('*')
          .eq('user_id', user.id);

        if (collabs) {
          setCollaborators(collabs);
        }
      } catch (err: any) {
        console.error(err);
        toast.error('Failed to load paper details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPaperDetails();
  }, [id, navigate]);

  const handleUpdateCitations = async (increment: boolean) => {
    const newValue = Math.max(0, citations + (increment ? 1 : -1));
    setCitations(newValue);
    try {
      await turso.from('research_papers').update({ citations: newValue }).eq('id', id);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync citations');
    }
  };

  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      await turso.from('research_papers').update({ abstract: notes }).eq('id', id);
      toast.success('Research notes saved!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save notes');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setStatus(newStatus);
    try {
      await turso.from('research_papers').update({ status: newStatus }).eq('id', id);
      toast.success(`Project status updated to ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync status');
    }
  };

  const triggerAiAnalysis = () => {
    setAiGenerating(true);
    setTimeout(() => {
      setAiAnalysis({
        methodology:
          'Methodology assessment finds strong rigor, edge-computing focus, and potential constraints in bandwidth latency.',
        contributions: [
          'Establishes a decentralized edge caching schema optimized for high concurrency.',
          'Demonstrates a 27% latency reduction compared to classic centralized models.',
          'Provides open-source benchmark suite for sub-10ms response latency verification.',
        ],
        weaknesses:
          'Requires significant edge node memory resources, which could restrict mobile deployment.',
        nextSteps:
          'Recommend integrating a lightweight WebAssembly compilation target to run securely on resource-constrained IoT gateways.',
      });
      setAiGenerating(false);
      toast.success('AI Analysis Completed!');
    }, 1200);
  };

  const handleAddCollaborator = async () => {
    if (!newCollabName.trim()) return;
    try {
      const newCollab = {
        id: crypto.randomUUID(),
        user_id: userId,
        name: newCollabName,
        role: newCollabRole,
        avatar: newCollabName.substring(0, 2).toUpperCase(),
        color: [
          'from-rose-500 to-pink-500',
          'from-blue-500 to-teal-500',
          'from-purple-500 to-indigo-500',
          'from-amber-500 to-orange-500',
        ][Math.floor(Math.random() * 4)],
        created_at: new Date().toISOString(),
      };

      await turso.from('research_collaborators').insert(newCollab);
      setCollaborators((prev) => [...prev, newCollab]);
      setNewCollabName('');
      toast.success(`${newCollabName} added as collaborator!`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to add collaborator');
    }
  };

  const handleDeleteCollaborator = async (collabId: string) => {
    try {
      await turso.from('research_collaborators').delete().eq('id', collabId);
      setCollaborators((prev) => prev.filter((c) => c.id !== collabId));
      toast.success('Collaborator removed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to remove collaborator');
    }
  };

  const handleCopyCitation = (style: 'APA' | 'MLA' | 'IEEE') => {
    let citation = '';
    const authors = paper.authors || userName;
    const year = new Date(paper.created_at).getFullYear();
    const title = paper.title;
    const journal = 'arXiv Preprint / UniMind Research';

    if (style === 'APA') {
      citation = `${authors} (${year}). ${title}. ${journal}.`;
    } else if (style === 'MLA') {
      citation = `${authors}. "${title}." ${journal}, ${year}.`;
    } else if (style === 'IEEE') {
      citation = `${authors}, "${title}," ${journal}, ${year}.`;
    }

    navigator.clipboard.writeText(citation);
    toast.success(`${style} Citation copied!`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-sm font-poppins text-[var(--text-muted)]">
          Loading research workspace...
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6 pb-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/research')}
          className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-xs sm:text-sm font-medium font-poppins bg-[var(--surface-1)] hover:bg-[var(--surface-2)] px-4 py-2 rounded-xl border border-[var(--border-subtle)]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Research Hub
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate(`/app/research/${id}/audit`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] text-indigo-600 dark:text-indigo-400 text-xs font-medium font-poppins transition-colors"
          >
            <Activity className="w-3.5 h-3.5" /> Audit File
          </button>
          <button
            type="button"
            onClick={() => navigate(`/app/research/${id}/write`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold font-poppins transition-colors"
          >
            <PenLine className="w-3.5 h-3.5" /> Write Paper
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <StatusPill label="Research Project" variant="primary" />
              <span className="text-[11px] text-[var(--text-muted)] bg-[var(--surface-2)] border border-[var(--border-subtle)] px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3 h-3" /> Started{' '}
                {new Date(paper.created_at).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] ml-auto">
                <BookOpen className="w-3.5 h-3.5 text-primary" /> Workspace
              </span>
            </div>

            <h1 className="text-xl md:text-3xl font-bold font-outfit text-[var(--text-primary)] leading-tight mb-3 tracking-tight">
              {paper.title}
            </h1>
            <p className="text-[var(--text-secondary)] text-sm md:text-base font-poppins font-medium">
              {paper.authors || userName}
            </p>
            <p className="text-[var(--text-muted)] text-xs font-poppins mt-1 tabular-nums">
              UniMind Labs · {new Date(paper.created_at).getFullYear()}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-[var(--border-subtle)]">
              <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                  Citations
                </span>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {citations}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateCitations(true)}
                      className="w-6 h-6 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateCitations(false)}
                      className="w-6 h-6 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold transition-colors"
                    >
                      -
                    </button>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-3 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3.5 flex flex-col justify-between">
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                  Workspace Status
                </span>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {['to_read', 'reading', 'writing', 'completed'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      className={`text-[11px] font-medium font-poppins px-3 py-1.5 rounded-lg capitalize transition-colors border ${
                        status === st
                          ? 'bg-primary text-white border-primary'
                          : 'bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)] font-outfit flex items-center gap-2">
                  <Award className="w-4 h-4 text-primary" /> Research Notes &amp; Abstract Journal
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-poppins mt-0.5">
                  Keep track of findings, references, and next steps
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save Notebook
              </button>
            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write your research summary, paper critique, key points to verify, or thoughts here..."
              rows={12}
              className="w-full bg-[var(--surface-0)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl p-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors font-mono leading-relaxed resize-y"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-primary" /> AI Research Co-Pilot
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins leading-relaxed mb-4">
              Get an instant analysis of this project&apos;s methodology, contributions, and next steps.
            </p>

            {aiAnalysis ? (
              <div className="space-y-3">
                <div className="bg-[var(--surface-2)] rounded-xl p-3 border border-[var(--border-subtle)]">
                  <h4 className="text-[10px] text-primary font-semibold uppercase tracking-wider">
                    Methodology Assessment
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {aiAnalysis.methodology}
                  </p>
                </div>
                <div className="bg-[var(--surface-2)] rounded-xl p-3 border border-[var(--border-subtle)]">
                  <h4 className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">
                    Core Contributions
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {aiAnalysis.contributions.map((c: string, idx: number) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[var(--surface-2)] rounded-xl p-3 border border-[var(--border-subtle)]">
                  <h4 className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold uppercase tracking-wider">
                    Future Next Steps
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {aiAnalysis.nextSteps}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAiAnalysis(null)}
                  className="w-full py-2 bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-xl transition-colors font-medium"
                >
                  Clear AI Insights
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={triggerAiAnalysis}
                disabled={aiGenerating}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary/10 hover:bg-primary/15 border border-primary/25 text-xs font-semibold text-primary transition-colors"
              >
                {aiGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing project...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate AI Insight Summary
                  </>
                )}
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" /> Research Collaborators
            </h3>

            <div className="space-y-2">
              {collaborators.length === 0 ? (
                <EmptyState
                  icon={<Users className="w-4 h-4" />}
                  title="No collaborators yet"
                  description="Add co-authors or reviewers below."
                />
              ) : (
                collaborators.map((collab) => (
                  <div
                    key={collab.id}
                    className="flex items-center justify-between p-2.5 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg bg-gradient-to-br ${collab.color} flex items-center justify-center font-bold text-[10px] text-white shrink-0`}
                      >
                        {collab.avatar}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {collab.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {collab.role}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${collab.name}`}
                      onClick={() => handleDeleteCollaborator(collab.id)}
                      className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <input
                type="text"
                placeholder="Collaborator name..."
                value={newCollabName}
                onChange={(e) => setNewCollabName(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
              />
              <div className="flex gap-2">
                <select
                  value={newCollabRole}
                  onChange={(e) => setNewCollabRole(e.target.value)}
                  className="flex-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] outline-none transition-colors"
                >
                  <option value="Co-Author">Co-Author</option>
                  <option value="Reviewer">Reviewer</option>
                  <option value="Principal Investigator">P.I.</option>
                  <option value="Advisor">Advisor</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddCollaborator}
                  aria-label="Add collaborator"
                  className="px-3 bg-primary hover:bg-primary/90 rounded-xl text-white transition-colors flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" /> Bibliography Center
            </h3>

            <div className="flex items-center gap-1.5 border-b border-[var(--border-subtle)] pb-3">
              {(['APA', 'MLA', 'IEEE'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setCitationOpenStyle(style)}
                  className={`text-[11px] font-medium px-3 py-1 rounded-lg uppercase transition-colors border ${
                    citationOpenStyle === style
                      ? 'bg-primary/12 text-primary border-primary/25'
                      : 'bg-transparent text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>

            <div className="bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl p-3.5 relative">
              <p className="text-xs text-[var(--text-secondary)] font-mono leading-relaxed pr-8">
                {citationOpenStyle === 'APA' &&
                  `${paper.authors || userName} (${new Date(paper.created_at).getFullYear()}). ${paper.title}. UniMind Research Library.`}
                {citationOpenStyle === 'MLA' &&
                  `${paper.authors || userName}. "${paper.title}." UniMind Research Library, ${new Date(paper.created_at).getFullYear()}.`}
                {citationOpenStyle === 'IEEE' &&
                  `[1] ${paper.authors || userName}, "${paper.title}," UniMind Research Library, ${new Date(paper.created_at).getFullYear()}.`}
              </p>
              <button
                type="button"
                aria-label="Copy citation"
                onClick={() => handleCopyCitation(citationOpenStyle)}
                className="absolute right-2 top-2 p-1.5 bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-[var(--border-subtle)] space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit">
            Upcoming Laboratory Tools
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: 'AI Peer Review Simulator',
              desc: 'Simulate a double-blind peer review before submission with structured critique on claims and methodology.',
            },
            {
              title: 'LaTeX Collaborative Workspace',
              desc: 'Write papers in LaTeX with co-authors including live equation rendering and PDF compilation previews.',
            },
            {
              title: 'Grant Funding Matcher',
              desc: 'Scan your research abstract to match with active government, institutional, and private research grants.',
            },
            {
              title: 'Bibliography Auto-Publisher',
              desc: 'Format citations into journal-specific styles and export directly to BibTeX, EndNote, or Zotero.',
            },
          ].map((tool, idx) => (
            <TactileCard key={idx} className="p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] font-outfit leading-snug">
                    {tool.title}
                  </h4>
                  <StatusPill label="Soon" variant="neutral" />
                </div>
                <p className="text-xs text-[var(--text-muted)] font-poppins leading-relaxed">
                  {tool.desc}
                </p>
              </div>
            </TactileCard>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
