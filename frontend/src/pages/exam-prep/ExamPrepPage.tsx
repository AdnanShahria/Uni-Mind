import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Sparkles,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Target,
  BarChart3,
  ArrowRight,
  Loader2,
  Play,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authHeaders } from '../../utils/aiClient';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

interface ExamTopic {
  topic: string;
  frequency?: number;
  weight?: number;
  appearances?: number;
  priority?: string;
}

interface Prediction {
  topic?: string;
  question: string;
  confidence?: number;
  priority?: string;
  marks?: number;
}

interface MockQuestion {
  id?: string;
  topic?: string;
  question: string;
  options: string[];
  correct_index?: number;
  correctIndex?: number;
  answer?: string | number;
  explanation?: string;
}

const parseJsonField = (val: any, fallback: any = []) => {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

const formatTimer = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const ExamPrepPage = () => {
  const navigate = useNavigate();
  const [papers, setPapers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPaper, setSelectedPaper] = useState<any | null>(null);
  const [analysis, setAnalysis] = useState<{ topics: ExamTopic[]; predictions: Prediction[] }>({
    topics: [],
    predictions: [],
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Add Paper Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPaper, setNewPaper] = useState({
    course_code: '',
    title: '',
    term: 'Final 2025',
    institution: 'BUET',
    raw_text: '',
  });
  const [isSavingPaper, setIsSavingPaper] = useState(false);

  // Mock Exam state
  const [mockOpen, setMockOpen] = useState(false);
  const [mockLoading, setMockLoading] = useState(false);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(300);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    score: number;
    total: number;
    xp: number;
    weakTopics: string[];
  } | null>(null);

  const hydrateAnalysis = useCallback((paper: any) => {
    const rawTopics = parseJsonField(
      paper?.topic_matrix || paper?.topics || paper?.analysis?.topics,
      []
    );
    const rawPreds = parseJsonField(
      paper?.predictions || paper?.predicted_questions || paper?.analysis?.predictions,
      []
    );
    setAnalysis({
      topics: Array.isArray(rawTopics) ? rawTopics : [],
      predictions: Array.isArray(rawPreds) ? rawPreds : [],
    });
  }, []);

  const fetchPapers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/exam-prep/papers', { headers: authHeaders() });
      const json = await res.json().catch(() => ({}));
      const list = Array.isArray(json?.data) ? json.data : [];
      setPapers(list);
      if (list.length > 0) {
        setSelectedPaper((prev: any) => {
          const match = prev ? list.find((p: any) => p.id === prev.id) : null;
          const next = match || list[0];
          hydrateAnalysis(next);
          return next;
        });
      }
    } catch {
      toast.error('Could not load past papers library');
    } finally {
      setLoading(false);
    }
  }, [hydrateAnalysis]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  // Mock Exam Countdown
  useEffect(() => {
    if (!mockOpen || quizSubmitted || mockLoading || questions.length === 0) return;
    if (timeLeft <= 0) {
      handleSubmitMock();
      return;
    }
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockOpen, quizSubmitted, mockLoading, questions.length, timeLeft]);

  const handleSelectPaper = (paper: any) => {
    setSelectedPaper(paper);
    hydrateAnalysis(paper);
  };

  const handleAnalyzePaper = async (paper?: any) => {
    const target = paper || selectedPaper;
    if (!target) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/exam-prep/analyze', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          paper_id: target.id,
          course_code: target.course_code,
          title: target.title,
          raw_text: target.raw_text || '',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Analysis failed');
      const data = json.data || json;
      const topics = parseJsonField(data.topics || data.topic_matrix, []);
      const predictions = parseJsonField(data.predictions || data.predicted_questions, []);
      setAnalysis({
        topics: Array.isArray(topics) ? topics : [],
        predictions: Array.isArray(predictions) ? predictions : [],
      });
      toast.success('Topic matrix & exam predictions refreshed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to analyze paper');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCreateAndAnalyze = async () => {
    if (!newPaper.course_code.trim() || !newPaper.title.trim()) {
      toast.error('Course code and title are required');
      return;
    }
    setIsSavingPaper(true);
    try {
      const res = await fetch('/api/exam-prep/papers', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(newPaper),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Could not save paper');
      const created = json.data || newPaper;
      setIsAddModalOpen(false);
      setNewPaper({ course_code: '', title: '', term: 'Final 2025', institution: 'BUET', raw_text: '' });
      await fetchPapers();
      if (created?.id) {
        setSelectedPaper(created);
        await handleAnalyzePaper(created);
      }
      toast.success('Past paper added and analyzed!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to add paper');
    } finally {
      setIsSavingPaper(false);
    }
  };

  const handleStartMockExam = async () => {
    setMockOpen(true);
    setMockLoading(true);
    setQuizSubmitted(false);
    setQuizResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setTimeLeft(300);

    try {
      const res = await fetch('/api/exam-prep/mock-exam', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          paper_id: selectedPaper?.id,
          course_code: selectedPaper?.course_code || 'CSE',
          topic: analysis.topics[0]?.topic || selectedPaper?.title || 'Core Concepts',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Could not generate mock exam');
      const list = Array.isArray(json.data?.questions)
        ? json.data.questions
        : Array.isArray(json.questions)
          ? json.questions
          : Array.isArray(json.data)
            ? json.data
            : [];
      setQuestions(list.slice(0, 5));
    } catch (err: any) {
      toast.error(err.message || 'Failed to start mock exam');
      setMockOpen(false);
    } finally {
      setMockLoading(false);
    }
  };

  const getCorrectIndex = (q: MockQuestion): number => {
    if (typeof q.correct_index === 'number') return q.correct_index;
    if (typeof q.correctIndex === 'number') return q.correctIndex;
    if (typeof q.answer === 'number') return q.answer;
    if (typeof q.answer === 'string' && Array.isArray(q.options)) {
      const idx = q.options.findIndex((o) => o === q.answer);
      if (idx >= 0) return idx;
    }
    return 0;
  };

  const handleSubmitMock = async () => {
    if (quizSubmitted || questions.length === 0) return;
    let score = 0;
    const weakSet = new Set<string>();
    questions.forEach((q, idx) => {
      const correct = getCorrectIndex(q);
      if (answers[idx] === correct) {
        score += 1;
      } else if (q.topic) {
        weakSet.add(q.topic);
      }
    });
    const weakTopics = Array.from(weakSet);
    setQuizSubmitted(true);

    let xpEarned = score * 20 + 15;
    try {
      const res = await fetch('/api/analytics/quiz-attempt', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          course_code: selectedPaper?.course_code || 'GENERAL',
          topic: analysis.topics[0]?.topic || selectedPaper?.title || 'Mixed Review',
          score,
          total_questions: questions.length,
          weak_topics: weakTopics,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.data?.xp_earned) xpEarned = Number(json.data.xp_earned);
      toast.success(`Quiz recorded! +${xpEarned} XP`);
    } catch {
      toast.error('Score computed locally (sync pending)');
    }

    setQuizResult({ score, total: questions.length, xp: xpEarned, weakTopics });
  };

  if (loading) {
    return <SkeletonLoader variant="page" lines={6} />;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-poppins">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            <Target className="w-4 h-4" />
            <span>AI Exam Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
            Past-Paper & Exam Predictor
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Discover high-yield exam topics, predicted questions, and practice with timed mock exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs sm:text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add / Analyze Paper
          </button>
          <button
            onClick={handleStartMockExam}
            disabled={!selectedPaper}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            Start Timed Mock Exam
          </button>
        </div>
      </div>

      {papers.length === 0 ? (
        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-8">
          <EmptyState
            icon={<FileText className="w-6 h-6" />}
            title="No past papers yet"
            description="Paste or upload a past exam paper to generate a topic frequency matrix and predicted questions."
            action={
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Add First Paper
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Past Papers Library */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
              Past Papers Library ({papers.length})
            </h2>
            <div className="space-y-2.5">
              {papers.map((paper) => {
                const isSelected = selectedPaper?.id === paper.id;
                return (
                  <TactileCard
                    key={paper.id}
                    onClick={() => handleSelectPaper(paper)}
                    className={`p-4 ${
                      isSelected
                        ? 'border-primary ring-1 ring-primary/30 bg-[var(--surface-2)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <StatusPill
                        label={paper.course_code || 'COURSE'}
                        variant={isSelected ? 'primary' : 'neutral'}
                      />
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {paper.term || paper.year || 'Archive'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {paper.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      {paper.institution || 'University Archive'}
                    </p>
                  </TactileCard>
                );
              })}
            </div>
          </div>

          {/* Right: Topic Matrix & Predictions */}
          <div className="lg:col-span-8 space-y-5">
            {selectedPaper && (
              <>
                <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <StatusPill label={selectedPaper.course_code || 'EXAM'} variant="primary" />
                      <StatusPill label={selectedPaper.institution || 'BUET'} variant="neutral" />
                    </div>
                    <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                      {selectedPaper.title}
                    </h2>
                  </div>
                  <button
                    onClick={() => handleAnalyzePaper(selectedPaper)}
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--border-strong)] border border-[var(--border-subtle)] text-xs sm:text-sm font-medium text-[var(--text-primary)] transition-colors shrink-0 disabled:opacity-60"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-primary" />
                    )}
                    {isAnalyzing ? 'Analyzing...' : 'Re-Run AI Analysis'}
                  </button>
                </div>

                {/* Topic Frequency Matrix */}
                <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      Topic Frequency Matrix
                    </h3>
                    <span className="text-xs text-[var(--text-muted)]">
                      Weighted by exam appearances
                    </span>
                  </div>

                  {analysis.topics.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4">
                      Click "Re-Run AI Analysis" to extract weighted topics for this paper.
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {analysis.topics.map((t, idx) => {
                        const pct = Math.min(
                          100,
                          Math.max(8, Number(t.frequency ?? t.weight ?? 60 - idx * 8))
                        );
                        const priorityVariant =
                          String(t.priority || '').toLowerCase() === 'high' || pct >= 75
                            ? 'danger'
                            : pct >= 50
                              ? 'warning'
                              : 'info';
                        return (
                          <div key={`${t.topic}-${idx}`} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                              <span className="font-medium text-[var(--text-primary)] truncate">
                                {t.topic}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                {t.appearances !== undefined && (
                                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                    {t.appearances}× seen
                                  </span>
                                )}
                                <StatusPill label={`${pct}%`} variant={priorityVariant} />
                              </div>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.5, delay: idx * 0.05 }}
                                className={`h-full rounded-full ${
                                  pct >= 75
                                    ? 'bg-rose-500'
                                    : pct >= 50
                                      ? 'bg-amber-500'
                                      : 'bg-primary'
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* High-Probability Predictions */}
                <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      High-Probability Exam Predictions
                    </h3>
                    <span className="text-xs text-[var(--text-muted)]">
                      {analysis.predictions.length} predicted questions
                    </span>
                  </div>

                  {analysis.predictions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4">
                      Run AI analysis to generate predicted question stems with confidence scores.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {analysis.predictions.map((pred, idx) => {
                        const conf = Number(pred.confidence ?? 82);
                        const prio = String(pred.priority || (conf >= 80 ? 'High' : 'Medium'));
                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {pred.topic && <StatusPill label={pred.topic} variant="neutral" />}
                                <StatusPill
                                  label={`${prio} Priority`}
                                  variant={prio.toLowerCase() === 'high' ? 'danger' : 'warning'}
                                  dot
                                />
                              </div>
                              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {conf}% likelihood
                              </span>
                            </div>
                            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                              {pred.question}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Add / Analyze Past Paper Modal */}
      <SpringModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add & Analyze Past Paper"
        subtitle="Paste question text or enter course metadata to generate exam predictions."
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Course Code
              </label>
              <input
                type="text"
                value={newPaper.course_code}
                onChange={(e) => setNewPaper((p) => ({ ...p, course_code: e.target.value }))}
                placeholder="e.g. CSE 204"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Term / Year
              </label>
              <input
                type="text"
                value={newPaper.term}
                onChange={(e) => setNewPaper((p) => ({ ...p, term: e.target.value }))}
                placeholder="e.g. Final 2025"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Paper Title
              </label>
              <input
                type="text"
                value={newPaper.title}
                onChange={(e) => setNewPaper((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Data Structures & Algorithms Final"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Institution
              </label>
              <input
                type="text"
                value={newPaper.institution}
                onChange={(e) => setNewPaper((p) => ({ ...p, institution: e.target.value }))}
                placeholder="BUET"
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Past Exam Questions / Syllabus Excerpt
            </label>
            <textarea
              rows={5}
              value={newPaper.raw_text}
              onChange={(e) => setNewPaper((p) => ({ ...p, raw_text: e.target.value }))}
              placeholder="Paste questions, topics, or syllabus text here for AI frequency analysis..."
              className="w-full p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary text-sm text-[var(--text-primary)] outline-none resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-[var(--surface-2)] text-sm font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateAndAnalyze}
              disabled={isSavingPaper}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {isSavingPaper && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSavingPaper ? 'Saving & Analyzing...' : 'Save & Analyze'}
            </button>
          </div>
        </div>
      </SpringModal>

      {/* Interactive Timed Mock Exam Modal */}
      <SpringModal
        isOpen={mockOpen}
        onClose={() => setMockOpen(false)}
        title={`Timed Mock Exam · ${selectedPaper?.course_code || 'Review'}`}
        subtitle={
          quizSubmitted
            ? 'Review your results and detailed explanations'
            : 'Answer all 5 high-probability questions before time expires'
        }
        size="xl"
      >
        {mockLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Generating your 5-question mock exam...
            </p>
          </div>
        ) : quizSubmitted && quizResult ? (
          <div className="space-y-6">
            <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border-subtle)] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                  <Award className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                    Score: {quizResult.score} / {quizResult.total}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                    Accuracy: {Math.round((quizResult.score / quizResult.total) * 100)}% ·{' '}
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      +{quizResult.xp} XP earned
                    </span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setMockOpen(false);
                  navigate('/app/analytics');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-medium hover:bg-primary/90"
              >
                View Analytics
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const chosen = answers[idx];
                const correct = getCorrectIndex(q);
                const isRight = chosen === correct;
                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border space-y-2 ${
                      isRight
                        ? 'bg-emerald-500/8 border-emerald-500/25'
                        : 'bg-rose-500/8 border-rose-500/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {idx + 1}. {q.question}
                      </p>
                      {isRight ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Correct answer:{' '}
                      <strong className="text-[var(--text-primary)]">{q.options?.[correct]}</strong>
                      {chosen !== undefined && !isRight && (
                        <>
                          {' '}
                          · Your choice:{' '}
                          <span className="text-rose-500">{q.options?.[chosen]}</span>
                        </>
                      )}
                    </p>
                    {q.explanation && (
                      <p className="text-xs text-[var(--text-primary)]/90 pt-1 leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : questions.length > 0 ? (
          <div className="space-y-5">
            {/* Progress & Timer */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                {questions[currentIdx]?.topic && (
                  <StatusPill label={questions[currentIdx].topic!} variant="info" />
                )}
              </div>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tabular-nums border ${
                  timeLeft < 60
                    ? 'bg-rose-500/12 text-rose-500 border-rose-500/25'
                    : 'bg-[var(--surface-2)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(timeLeft)}
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              />
            </div>

            {/* Active Question */}
            <div className="space-y-4 py-2">
              <h3 className="text-base sm:text-lg font-medium text-[var(--text-primary)] leading-snug">
                {questions[currentIdx].question}
              </h3>

              <div className="space-y-2.5">
                {(questions[currentIdx].options || []).map((opt, optIdx) => {
                  const selected = answers[currentIdx] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))
                      }
                      className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all flex items-center gap-3 ${
                        selected
                          ? 'bg-primary/12 border-primary text-[var(--text-primary)] font-medium'
                          : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 border ${
                          selected
                            ? 'bg-primary text-white border-primary'
                            : 'bg-[var(--surface-1)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-4 py-2 rounded-xl bg-[var(--surface-2)] text-xs sm:text-sm font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                Previous
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs sm:text-sm font-medium hover:bg-primary/90"
                >
                  Next Question
                </button>
              ) : (
                <button
                  onClick={handleSubmitMock}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium"
                >
                  Submit Exam
                </button>
              )}
            </div>
          </div>
        ) : (
          <EmptyState
            title="No questions returned"
            description="Please close this modal and try starting the mock exam again."
          />
        )}
      </SpringModal>
    </div>
  );
};
