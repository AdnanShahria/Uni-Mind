import { useState, useEffect, useCallback } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Users,
  Award,
  Clock,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authHeaders } from '../../utils/aiClient';
import { turso } from '../../utils/tursoClient';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

const PRESETS = [15, 25, 45, 60];

const CAMPUS_ROOMS = [
  { id: 'silent-library', name: 'Silent Library', vibe: 'Deep Solo Focus', participants: 42, color: 'text-indigo-500' },
  { id: 'buet-cse-sprint', name: 'CSE Exam Sprint', vibe: 'Past Papers & Proofs', participants: 28, color: 'text-emerald-500' },
  { id: 'late-night-lab', name: 'Midnight Study Lab', vibe: 'Lo-Fi Ambient', participants: 19, color: 'text-amber-500' },
  { id: 'thesis-writing', name: 'Thesis Writing Hall', vibe: 'Research & Drafting', participants: 14, color: 'text-cyan-500' },
];

export const FocusStudioPage = () => {
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(CAMPUS_ROOMS[0].name);
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLogging, setIsLogging] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sessionsRes, tasksRes] = await Promise.all([
        fetch('/api/study-sessions', { headers: authHeaders() }).catch(() => null),
        turso.from('tasks').select('*'),
      ]);
      if (sessionsRes && sessionsRes.ok) {
        const json = await sessionsRes.json().catch(() => ({}));
        const list = Array.isArray(json?.data?.sessions)
          ? json.data.sessions
          : Array.isArray(json?.data)
            ? json.data
            : [];
        setSessions(list);
      }
      if (Array.isArray(tasksRes?.data)) {
        setTasks(tasksRes.data.filter((t: any) => String(t.status || '').toLowerCase() !== 'completed'));
      }
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      toast.success('Focus session complete! Claim your XP below.');
      return;
    }
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [isRunning, secondsLeft]);

  const handleSelectPreset = (mins: number) => {
    setIsRunning(false);
    setDurationMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(durationMinutes * 60);
  };

  const handleLogSession = async () => {
    if (isLogging) return;
    setIsLogging(true);
    try {
      const res = await fetch('/api/study-sessions', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          duration_minutes: durationMinutes,
          task_id: selectedTaskId || undefined,
          room_name: selectedRoom,
          completed: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) throw new Error(json.error || 'Failed to log session');
      const xpEarned = Number(json?.data?.xp_earned ?? durationMinutes * 2);
      toast.success(`Logged ${durationMinutes} min focus session · +${xpEarned} XP!`);
      setIsRunning(false);
      setSecondsLeft(durationMinutes * 60);
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Could not log session');
    } finally {
      setIsLogging(false);
    }
  };

  const totalMinutes = sessions.reduce((acc, s) => acc + Number(s.duration_minutes || 0), 0);
  const totalXp = sessions.reduce((acc, s) => acc + Number(s.xp_earned ?? Number(s.duration_minutes || 0) * 2), 0);

  const progress = 1 - secondsLeft / (durationMinutes * 60);
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6 font-poppins">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            <Timer className="w-4 h-4" />
            <span>Deep Work Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
            Focus Studio
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Run distraction-free study blocks, join campus rooms, and earn XP for every logged minute.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-xs">
            <span className="text-[var(--text-muted)] mr-1.5">Focused</span>
            <span className="font-semibold text-[var(--text-primary)]">
              <AnimatedCounter value={totalMinutes} suffix="m" />
            </span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-xs">
            <span className="text-[var(--text-muted)] mr-1.5">Focus XP</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              <AnimatedCounter value={totalXp} prefix="+" />
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Timer Panel */}
        <div className="lg:col-span-7 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 sm:p-8 flex flex-col items-center justify-between gap-6">
          {/* Presets */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PRESETS.map((m) => (
              <button
                key={m}
                onClick={() => handleSelectPreset(m)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                  durationMinutes === m
                    ? 'bg-primary text-white border-primary'
                    : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          {/* Radial SVG Timer Ring */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <svg viewBox="0 0 260 260" className="w-full h-full -rotate-90">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-[var(--surface-2)]"
                strokeWidth="12"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="rgb(99, 102, 241)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear motion-reduce:transition-none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <StatusPill label={selectedRoom} variant="info" dot className="mb-2" />
              <span className="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                {minsDisplay}:{secsDisplay}
              </span>
              <span className="text-xs text-[var(--text-muted)] mt-2">
                {isRunning ? 'Deep focus active' : secondsLeft === 0 ? 'Session complete' : 'Ready to focus'}
              </span>
            </div>
          </div>

          {/* Task Link Dropdown */}
          <div className="w-full max-w-sm">
            <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1.5 text-center">
              Link to Planner Task (optional)
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] outline-none focus:border-primary"
            >
              <option value="">Free study session (no task linked)</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-colors"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : 'Start Focus'}
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--border-strong)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            <button
              onClick={handleLogSession}
              disabled={isLogging}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isLogging ? 'Logging...' : 'Log & Claim XP'}
            </button>
          </div>
        </div>

        {/* Right: Campus Rooms & Session History */}
        <div className="lg:col-span-5 space-y-5">
          {/* Campus Rooms */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Active Campus Study Rooms
              </h2>
              <StatusPill label="Live" variant="success" dot />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {CAMPUS_ROOMS.map((room) => {
                const active = selectedRoom === room.name;
                return (
                  <TactileCard
                    key={room.id}
                    onClick={() => setSelectedRoom(room.name)}
                    className={`p-3.5 ${
                      active ? 'border-primary ring-1 ring-primary/30 bg-[var(--surface-2)]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BookOpen className={`w-4 h-4 shrink-0 ${room.color}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {room.name}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {room.vibe}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums shrink-0 inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {room.participants}
                      </span>
                    </div>
                  </TactileCard>
                );
              })}
            </div>
          </div>

          {/* Recent Completed Sessions */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-amber-500" />
              Recent Completed Sessions
            </h2>
            {sessions.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="w-5 h-5" />}
                title="No sessions logged yet"
                description="Complete a focus timer block and click Log & Claim XP to track your deep work."
              />
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                {sessions.slice(0, 10).map((s, idx) => (
                  <div
                    key={s.id || idx}
                    className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {s.room_name || 'Focus Session'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {s.duration_minutes} min
                        {s.created_at
                          ? ` · ${new Date(s.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                          : ''}
                      </p>
                    </div>
                    <StatusPill
                      label={`+${s.xp_earned ?? Number(s.duration_minutes || 0) * 2} XP`}
                      variant="success"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
