import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Brain,
  Flame,
  Layers,
  Award,
  AlertTriangle,
  ArrowRight,
  RotateCw,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authHeaders } from '../../utils/aiClient';
import { turso } from '../../utils/tursoClient';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { FlipFlashcard } from '../../components/libraries/bencho/FlipFlashcard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

interface MasteryCourse {
  course_code: string;
  topic?: string;
  mastery: number;
  attempts?: number;
}

interface WeakTopic {
  topic: string;
  course_code?: string;
  score?: number;
  severity?: 'high' | 'medium' | 'low';
}

interface ReviewCard {
  id: string;
  question: string;
  answer: string;
  interval_days?: number;
  ease_factor?: number;
  due_date?: string;
}

export const AnalyticsPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    masteryAvg: 0,
    dueCount: 0,
    totalXp: 0,
    streak: 0,
  });
  const [courses, setCourses] = useState<MasteryCourse[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [heatmap, setHeatmap] = useState<{ date: string; minutes: number }[]>([]);

  // SM-2 Review Deck
  const [deck, setDeck] = useState<ReviewCard[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [isRating, setIsRating] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/analytics/mastery', { headers: authHeaders() });
      const json = await res.json().catch(() => ({}));
      const data = json?.data || json || {};

      const rawCourses = Array.isArray(data.courseMastery)
        ? data.courseMastery
        : Array.isArray(data.courses)
          ? data.courses
          : [];
      const courseList: MasteryCourse[] = rawCourses.map((c: any) => ({
        course_code: c.course_code || c.course || c.topic || 'General',
        topic: c.topic,
        mastery: Math.min(100, Math.max(0, Number(c.mastery ?? c.avg_score ?? c.score ?? 0))),
        attempts: Number(c.attempts || 0),
      }));

      const rawWeak = Array.isArray(data.weakTopics)
        ? data.weakTopics
        : Array.isArray(data.weak_topics)
          ? data.weak_topics
          : [];
      const weakList: WeakTopic[] = rawWeak.map((w: any) => {
        if (typeof w === 'string') return { topic: w, severity: 'medium' as const };
        const s = Number(w.score ?? w.accuracy ?? w.mastery ?? 45);
        return {
          topic: w.topic || w.name || 'Core Topic',
          course_code: w.course_code || w.course,
          score: s,
          severity: w.severity || (s < 50 ? 'high' : s < 70 ? 'medium' : 'low'),
        };
      });

      // Normalize 12-week heatmap (84 days)
      const heatMapRaw: Record<string, number> = {};
      if (Array.isArray(data.heatmap)) {
        data.heatmap.forEach((entry: any) => {
          const d = String(entry.date || '').slice(0, 10);
          if (d) heatMapRaw[d] = Number(entry.minutes ?? entry.count ?? entry.value ?? 0);
        });
      }
      const days: { date: string; minutes: number }[] = [];
      for (let i = 83; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const key = dt.toISOString().slice(0, 10);
        days.push({ date: key, minutes: heatMapRaw[key] || 0 });
      }

      // Flashcards due for SM-2 review
      let cards: ReviewCard[] = Array.isArray(data.dueCards)
        ? data.dueCards
        : Array.isArray(data.due_flashcards)
          ? data.due_flashcards
          : Array.isArray(data.flashcards)
            ? data.flashcards
            : [];
      if (cards.length === 0) {
        const { data: fcRows } = await turso.from('flashcards').select('*');
        if (Array.isArray(fcRows)) cards = fcRows.slice(0, 12);
      }

      const avg =
        data.mastery_avg !== undefined
          ? Number(data.mastery_avg)
          : courseList.length > 0
            ? Math.round(courseList.reduce((acc, c) => acc + c.mastery, 0) / courseList.length)
            : 0;

      setCourses(courseList);
      setWeakTopics(weakList);
      setHeatmap(days);
      setDeck(cards);
      setSummary({
        masteryAvg: Math.round(avg),
        dueCount: Number(data.flashcardSummary?.due ?? data.due_count ?? cards.length),
        totalXp: Number(data.xp ?? data.total_xp ?? data.knowledge_score ?? 0),
        streak: Number(data.study_streak ?? data.streak ?? 0),
      });
    } catch {
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleRateCard = async (quality: 0 | 3 | 4 | 5) => {
    const card = deck[cardIdx];
    if (!card || isRating) return;
    setIsRating(true);
    try {
      const res = await fetch('/api/flashcards/review', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ id: card.id, quality }),
      });
      const json = await res.json().catch(() => ({}));
      const nextInterval = json?.data?.interval_days ?? (quality === 0 ? 1 : quality === 3 ? 2 : quality === 4 ? 6 : 12);
      const xpGain = quality === 0 ? 2 : quality === 3 ? 5 : quality === 4 ? 8 : 12;

      setSummary((prev) => ({
        ...prev,
        totalXp: prev.totalXp + xpGain,
        dueCount: Math.max(0, prev.dueCount - 1),
      }));
      setDeck((prev) =>
        prev.map((c, i) => (i === cardIdx ? { ...c, interval_days: nextInterval } : c))
      );
      toast.success(
        `Scheduled in ${nextInterval}d · +${xpGain} XP`,
        { duration: 1800 }
      );
      setFlipped(false);
      setCardIdx((prev) => prev + 1);
    } catch {
      toast.error('Could not save review');
    } finally {
      setIsRating(false);
    }
  };

  // SVG Radar math (up to 6 axes)
  const radarData = useMemo(() => {
    const slice = courses.slice(0, 6);
    if (slice.length < 3) return null;
    const cx = 130;
    const cy = 120;
    const rMax = 80;
    const angleStep = (Math.PI * 2) / slice.length;
    const pts = slice.map((c, i) => {
      const angle = -Math.PI / 2 + i * angleStep;
      const ratio = c.mastery / 100;
      return {
        label: c.course_code,
        value: c.mastery,
        x: cx + Math.cos(angle) * rMax * ratio,
        y: cy + Math.sin(angle) * rMax * ratio,
        ax: cx + Math.cos(angle) * rMax,
        ay: cy + Math.sin(angle) * rMax,
        lx: cx + Math.cos(angle) * (rMax + 22),
        ly: cy + Math.sin(angle) * (rMax + 22),
      };
    });
    return { cx, cy, rMax, angleStep, pts };
  }, [courses]);

  const currentCard = deck[cardIdx];

  if (loading) {
    return <SkeletonLoader variant="page" lines={6} />;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-poppins">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
          <BarChart3 className="w-4 h-4" />
          <span>Knowledge Analytics & SM-2</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
          Mastery & Retention
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
          Track topic mastery, eliminate weak spots with AI Tutor, and review flashcards on schedule.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Mastery Average</span>
            <Brain className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1.5">
            <AnimatedCounter value={summary.masteryAvg} suffix="%" />
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Due Flashcards</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1.5">
            <AnimatedCounter value={summary.dueCount} />
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total XP</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1.5">
            <AnimatedCounter value={summary.totalXp} />
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Study Streak</span>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1.5">
            <AnimatedCounter value={summary.streak} suffix="d" />
          </p>
        </div>
      </div>

      {/* Mastery Radar + Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
            Mastery Radar
          </h2>
          {radarData ? (
            <div className="flex-1 flex items-center justify-center">
              <svg viewBox="0 0 260 240" className="w-full max-w-[280px] h-auto">
                {[0.25, 0.5, 0.75, 1].map((scale) => {
                  const poly = radarData.pts
                    .map((_, i) => {
                      const angle = -Math.PI / 2 + i * radarData.angleStep;
                      return `${radarData.cx + Math.cos(angle) * radarData.rMax * scale},${
                        radarData.cy + Math.sin(angle) * radarData.rMax * scale
                      }`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={scale}
                      points={poly}
                      fill="none"
                      stroke="currentColor"
                      className="text-[var(--border-subtle)]"
                      strokeWidth="1"
                    />
                  );
                })}
                {radarData.pts.map((p, i) => (
                  <line
                    key={`axis-${i}`}
                    x1={radarData.cx}
                    y1={radarData.cy}
                    x2={p.ax}
                    y2={p.ay}
                    stroke="currentColor"
                    className="text-[var(--border-subtle)]"
                  />
                ))}
                <polygon
                  points={radarData.pts.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="rgb(99, 102, 241)"
                  fillOpacity="0.25"
                  stroke="rgb(99, 102, 241)"
                  strokeWidth="2"
                />
                {radarData.pts.map((p, i) => (
                  <g key={`lbl-${i}`}>
                    <circle cx={p.x} cy={p.y} r="3.5" fill="rgb(99, 102, 241)" />
                    <text
                      x={p.lx}
                      y={p.ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-[var(--text-muted)] text-[10px] font-medium"
                    >
                      {p.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          ) : (
            <EmptyState
              icon={<Brain className="w-5 h-5" />}
              title="Complete quizzes to unlock radar"
              description="Attempt mock exams in Exam Prep across at least 3 courses to visualize your mastery polygon."
            />
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
            Course & Topic Mastery
          </h2>
          {courses.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="w-5 h-5" />}
              title="No mastery scores recorded"
              description="Take a mock exam to start measuring course-level mastery."
            />
          ) : (
            <div className="space-y-4">
              {courses.map((c, idx) => (
                <div key={`${c.course_code}-${idx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[var(--text-primary)]">
                      {c.course_code}
                      {c.topic ? <span className="text-[var(--text-muted)]"> · {c.topic}</span> : null}
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {c.mastery}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        c.mastery >= 80
                          ? 'bg-emerald-500'
                          : c.mastery >= 60
                            ? 'bg-primary'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(4, c.mastery)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Weak Topics + SM-2 Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weak Topic Detector */}
        <div className="lg:col-span-5 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Weak Topic Detector
          </h2>
          {weakTopics.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
              title="No weak topics detected"
              description="Great consistency! Keep taking mock exams to surface blind spots early."
            />
          ) : (
            <div className="space-y-3">
              {weakTopics.map((wt, idx) => (
                <div
                  key={`${wt.topic}-${idx}`}
                  className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {wt.topic}
                      </p>
                      {wt.course_code && (
                        <p className="text-[11px] text-[var(--text-muted)]">{wt.course_code}</p>
                      )}
                    </div>
                    <StatusPill
                      label={wt.severity === 'high' ? 'Needs Focus' : wt.severity === 'medium' ? 'Review' : 'Polish'}
                      variant={wt.severity === 'high' ? 'danger' : wt.severity === 'medium' ? 'warning' : 'info'}
                      dot
                    />
                  </div>
                  <button
                    onClick={() =>
                      navigate('/app/ai', {
                        state: {
                          initialPrompt: `Help me master "${wt.topic}"${wt.course_code ? ` for ${wt.course_code}` : ''}. Explain the core intuition step-by-step and quiz me with 2 practice questions.`,
                        },
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary/12 hover:bg-primary/20 text-primary text-xs font-semibold transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Practice with AI Tutor
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SM-2 Spaced Repetition Deck */}
        <div className="lg:col-span-7 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              SM-2 Spaced Repetition Deck
            </h2>
            {deck.length > 0 && cardIdx < deck.length && (
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                Card {cardIdx + 1} / {deck.length}
              </span>
            )}
          </div>

          {!currentCard ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6 text-emerald-500" />}
              title={deck.length === 0 ? 'No flashcards in queue' : 'All caught up!'}
              description={
                deck.length === 0
                  ? 'Generate flashcards inside any Note Workspace to start SM-2 spaced repetition.'
                  : 'You reviewed every due card in this session. Great retention work!'
              }
              action={
                deck.length > 0 ? (
                  <button
                    onClick={() => {
                      setCardIdx(0);
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Review Again
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <FlipFlashcard
                flipped={flipped}
                onToggle={() => setFlipped((f) => !f)}
                className="min-h-[220px]"
                front={
                  <div className="text-center space-y-3 py-6">
                    <StatusPill label="Question · Tap to Flip" variant="primary" />
                    <p className="text-base sm:text-lg font-medium text-[var(--text-primary)] leading-relaxed">
                      {currentCard.question}
                    </p>
                  </div>
                }
                back={
                  <div className="text-center space-y-3 py-6">
                    <StatusPill label="Answer" variant="success" />
                    <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                      {currentCard.answer}
                    </p>
                  </div>
                }
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Again', sub: '1d', quality: 0 as const, cls: 'bg-rose-500/12 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/25' },
                  { label: 'Hard', sub: '2d', quality: 3 as const, cls: 'bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/25' },
                  { label: 'Good', sub: '6d', quality: 4 as const, cls: 'bg-primary/12 hover:bg-primary/20 text-primary border-primary/25' },
                  { label: 'Easy', sub: '12d', quality: 5 as const, cls: 'bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/25' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={isRating}
                    onClick={() => handleRateCard(btn.quality)}
                    className={`py-2.5 px-3 rounded-xl border text-center transition-colors disabled:opacity-50 ${btn.cls}`}
                  >
                    <span className="block text-xs font-semibold">{btn.label}</span>
                    <span className="block text-[10px] opacity-80">{btn.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 12-Week Study Consistency Heatmap */}
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              12-Week Study Consistency
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Hover any square to inspect daily focus minutes
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <span>Less</span>
            <span className="w-3 h-3 rounded bg-[var(--surface-2)] border border-[var(--border-subtle)]" />
            <span className="w-3 h-3 rounded bg-primary/25" />
            <span className="w-3 h-3 rounded bg-primary/55" />
            <span className="w-3 h-3 rounded bg-primary" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
            {heatmap.map((day) => {
              const level =
                day.minutes === 0
                  ? 'bg-[var(--surface-2)] border-[var(--border-subtle)]'
                  : day.minutes < 25
                    ? 'bg-primary/25 border-primary/25'
                    : day.minutes < 60
                      ? 'bg-primary/55 border-primary/40'
                      : 'bg-primary border-primary';
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.minutes} min focused`}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-[4px] border transition-transform hover:scale-110 ${level}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
