import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Bot,
  GraduationCap,
  ShieldCheck,
  Clock,
  FileText,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Users,
  Activity,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { SlidingTabs } from './libraries/transitions/SlidingTabs';
import { StatusPill } from './libraries/transitions/StatusPill';

type PreviewTab = 'dashboard' | 'tutor' | 'exam' | 'admin';

const PREVIEW_TABS: { id: PreviewTab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
  { id: 'tutor', label: 'AI Tutor', icon: <Bot className="w-3.5 h-3.5" /> },
  { id: 'exam', label: 'Exam Predictor', icon: <GraduationCap className="w-3.5 h-3.5" /> },
  { id: 'admin', label: 'Admin Console', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
];

export const MockInnerView = () => {
  const [activeTab, setActiveTab] = useState<PreviewTab>('dashboard');

  return (
    <div className="w-full min-h-[500px] sm:min-h-[540px] bg-[#080D18] text-slate-100 flex flex-col font-poppins">
      {/* Top Interactive Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/[0.08] bg-[#0C1322]">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="UniMind" className="w-6 h-6" />
          <div>
            <span className="text-sm font-semibold text-white">Uni-Mind Workspace</span>
            <span className="ml-2 hidden md:inline">
              <StatusPill label="Interactive Preview" variant="primary" dot />
            </span>
          </div>
        </div>

        <SlidingTabs<PreviewTab>
          tabs={PREVIEW_TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          className="bg-[#11192C] border-white/[0.08]"
        />
      </div>

      {/* Live Preview Panel Body */}
      <div className="flex-1 p-5 sm:p-7 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-semibold text-white">
                    Good evening, Adnan
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400">
                    3 exams tracked • 14-day deep work streak active
                  </p>
                </div>
                <StatusPill label="Focus Score: 92%" variant="success" dot />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Focus Hours (7d)', value: '24.5h', delta: '+18% vs last week', icon: Clock, color: 'text-emerald-400' },
                  { label: 'Indexed Notes', value: '48', delta: '+6 synthesized', icon: FileText, color: 'text-blue-400' },
                  { label: 'Mastery Index', value: '94.2%', delta: '+4.8% trend', icon: TrendingUp, color: 'text-purple-400' },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-400">{m.label}</span>
                      <m.icon className={`w-4 h-4 ${m.color}`} />
                    </div>
                    <p className="text-2xl font-semibold text-white tabular-nums">{m.value}</p>
                    <p className="text-[11px] text-emerald-400 mt-1">{m.delta}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Active Course Readiness</span>
                    <span className="text-[11px] text-slate-400">Updated just now</span>
                  </div>
                  {[
                    { name: 'Algorithms & Complexity', pct: 88, bar: 'bg-blue-500' },
                    { name: 'Machine Learning Systems', pct: 74, bar: 'bg-purple-500' },
                    { name: 'Operating Systems Kernel', pct: 91, bar: 'bg-emerald-500' },
                  ].map((c) => (
                    <div key={c.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-200">{c.name}</span>
                        <span className="text-slate-400 tabular-nums">{c.pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                        <div className={`h-full rounded-full ${c.bar}`} style={{ width: `${c.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 space-y-3">
                  <span className="text-sm font-semibold text-white block">Today's AI Study Queue</span>
                  {[
                    { title: 'Review Dijkstra vs Bellman-Ford', meta: '12 flashcards due', status: 'High Yield' },
                    { title: 'Run Midterm Probability Mock', meta: '2025 pattern matched', status: 'Ready' },
                    { title: 'Audit Neural Pruning Paper', meta: '2 citations flagged', status: 'Queued' },
                  ].map((task) => (
                    <div
                      key={task.title}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#141E35] border border-white/[0.06]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-100 truncate">{task.title}</p>
                        <p className="text-[11px] text-slate-400">{task.meta}</p>
                      </div>
                      <StatusPill
                        label={task.status}
                        variant={task.status === 'High Yield' ? 'warning' : task.status === 'Ready' ? 'success' : 'neutral'}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tutor' && (
            <motion.div
              key="tutor"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full"
            >
              <div className="lg:col-span-8 rounded-xl bg-[#0F1729] border border-white/[0.08] p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">UniTutor • RAG Context Active</p>
                      <p className="text-[11px] text-slate-400">Grounded in 4 lecture PDFs + past exams</p>
                    </div>
                  </div>
                  <StatusPill label="Socratic Mode" variant="primary" />
                </div>

                <div className="space-y-3 text-xs sm:text-[13px] leading-relaxed">
                  <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-sm bg-blue-600/20 border border-blue-500/30 px-4 py-2.5 text-slate-100">
                    Why does FlashAttention reduce HBM memory traffic compared to standard scaled dot-product attention?
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-[#141E35] border border-white/[0.08] px-4 py-3 text-slate-200 space-y-2">
                    <p>
                      Standard attention materializes the full <span className="font-mono text-cyan-300">N × N</span> attention matrix in slow HBM between <span className="font-mono text-blue-300">QKᵀ</span>, softmax, and <span className="font-mono text-blue-300">PV</span>.
                    </p>
                    <p className="text-slate-300">
                      FlashAttention tiles <span className="font-mono text-cyan-300">Q, K, V</span> into fast on-chip SRAM and uses online softmax rescaling, reducing HBM reads/writes from O(N²) to O(N²d / M).
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <StatusPill label="Source: Lecture_07.pdf p.14" variant="info" />
                      <StatusPill label="Confidence: 96%" variant="success" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Generated Study Actions
                </p>
                {[
                  { title: 'Create 8 Flashcards', desc: 'Memory hierarchy & tiling math' },
                  { title: 'Quiz Me (Exam Style)', desc: '3 derivation questions' },
                  { title: 'Add to Weak Topics', desc: 'Syncs with Exam Predictor' },
                ].map((act) => (
                  <div
                    key={act.title}
                    className="p-3 rounded-lg bg-[#141E35] border border-white/[0.06] flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-medium text-white">{act.title}</p>
                      <p className="text-[11px] text-slate-400">{act.desc}</p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'exam' && (
            <motion.div
              key="exam"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    CS-401 Exam Predictor Report
                  </h3>
                  <p className="text-xs text-slate-400">
                    Analyzed 6 past midterm papers (2019–2025)
                  </p>
                </div>
                <StatusPill label="High-Confidence Forecast" variant="warning" dot />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { topic: 'Dynamic Programming', prob: 94, marks: '20–25 pts', trend: 'Appeared 6/6 yrs', badge: 'danger' as const, label: 'Must Master' },
                  { topic: 'Graph Shortest Paths', prob: 82, marks: '15 pts', trend: 'Appeared 5/6 yrs', badge: 'warning' as const, label: 'Very Likely' },
                  { topic: 'NP-Completeness Proofs', prob: 67, marks: '10–15 pts', trend: 'Appeared 4/6 yrs', badge: 'info' as const, label: 'Likely' },
                ].map((item) => (
                  <div
                    key={item.topic}
                    className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-white">{item.topic}</h4>
                      <StatusPill label={item.label} variant={item.badge} />
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-semibold text-white tabular-nums">{item.prob}%</span>
                      <span className="text-xs text-slate-400">probability</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                        style={{ width: `${item.prob}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                      <span>{item.marks}</span>
                      <span>{item.trend}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-white">
                      Generated Mock Midterm Ready (5 Questions • 90 mins)
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Weighted strictly by historical frequency and your weak-spot telemetry.
                    </p>
                  </div>
                </div>
                <StatusPill label="Instant Grading" variant="success" />
              </div>
            </motion.div>
          )}

          {activeTab === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">Admin Command Center</h3>
                  <p className="text-xs text-slate-400">
                    Platform telemetry, role governance, and live broadcasts
                  </p>
                </div>
                <StatusPill label="All Systems Operational" variant="success" dot />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Active Scholars', value: '1,284', icon: Users, color: 'text-cyan-400' },
                  { label: 'AI Requests (24h)', value: '18,920', icon: Activity, color: 'text-emerald-400' },
                  { label: 'Pending Reviews', value: '7', icon: AlertTriangle, color: 'text-amber-400' },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-xl bg-[#0F1729] border border-white/[0.08] p-4 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs text-slate-400">{k.label}</p>
                      <p className="text-2xl font-semibold text-white tabular-nums mt-1">{k.value}</p>
                    </div>
                    <k.icon className={`w-5 h-5 ${k.color}`} />
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#0F1729] border border-white/[0.08] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/[0.06] text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex justify-between">
                  <span>Recent Audit Log</span>
                  <span>Status</span>
                </div>
                {[
                  { event: 'Broadcast banner published: "Finals Week AI Boost"', actor: 'admin@unimind.edu', variant: 'info' as const, state: 'Live' },
                  { event: 'Approved institution: MIT CSAIL Research Node', actor: 'admin@unimind.edu', variant: 'success' as const, state: 'Approved' },
                  { event: 'Rate-limit anomaly auto-mitigated (edge)', actor: 'system-guard', variant: 'warning' as const, state: 'Resolved' },
                ].map((row) => (
                  <div
                    key={row.event}
                    className="px-4 py-3 border-b border-white/[0.05] last:border-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-slate-100 truncate">{row.event}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{row.actor}</p>
                    </div>
                    <StatusPill label={row.state} variant={row.variant} />
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
