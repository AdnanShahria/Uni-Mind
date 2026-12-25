import { motion } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { turso } from '../../utils/tursoClient';
import { WelcomeHeader } from './WelcomeHeader';
import { StatsGrid } from './StatsGrid';
import { PinnedResources } from './PinnedResources';
import { AISuggestions } from './AISuggestions';
import { UpcomingSchedule } from './UpcomingSchedule';
import { QuickActions } from './QuickActions';
import {
  StickyNote,
  Brain,
  Flame,
  Users,
  FileText,
  MessageCircle,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } },
};

const ICON_MAP: Record<string, any> = {
  StickyNote,
  Brain,
  Flame,
  Users,
  FileText,
  MessageCircle,
};

export const DashboardPage = () => {
  const [userName, setUserName] = useState('Scholar');
  const [stats, setStats] = useState<any[]>([]);
  const [pinnedResources, setPinnedResources] = useState<any[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dismissedError, setDismissedError] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setDismissedError(false);

    try {
      const {
        data: { user },
      } = await turso.auth.getUser();

      if (!user) {
        setIsLoading(false);
        return;
      }

      setUserName(user.user_metadata?.name?.split(' ')[0] || 'Scholar');

      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/dashboard/data', { headers });
      if (!response.ok) {
        throw new Error(`Dashboard request failed (${response.status})`);
      }

      const json = await response.json();
      if (!json.success || !json.data) {
        throw new Error(json.error || 'Unable to load dashboard metrics.');
      }

      const {
        stats: rawStats,
        upcomingTasks: rawTasks,
        pinnedResources: rawResources,
        aiSuggestions: rawSuggestions,
      } = json.data;

      setStats(
        Array.isArray(rawStats)
          ? rawStats.map((s: any) => ({
              ...s,
              icon: ICON_MAP[s.icon] || StickyNote,
            }))
          : []
      );
      setUpcomingTasks(Array.isArray(rawTasks) ? rawTasks : []);
      setPinnedResources(Array.isArray(rawResources) ? rawResources : []);
      setAiSuggestions(Array.isArray(rawSuggestions) ? rawSuggestions : []);
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      setLoadError(
        err?.message || 'Could not sync your latest academic metrics. Showing defaults.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={stagger}
      className="px-4 pt-4 pb-10 md:px-6 md:pt-6 lg:px-10 lg:pt-8 xl:px-12 max-w-[1600px] mx-auto"
    >
      <WelcomeHeader userName={userName} />

      {loadError && !dismissedError && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-[var(--text-primary)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-poppins text-[var(--text-secondary)] truncate">
              {loadError}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchDashboardData}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
            <button
              type="button"
              onClick={() => setDismissedError(true)}
              aria-label="Dismiss alert"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-1)] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <StatsGrid
        stats={stats}
        isLoading={isLoading}
        onRetry={fetchDashboardData}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 flex flex-col gap-6">
          <PinnedResources resources={pinnedResources} isLoading={isLoading} />
          <QuickActions />
        </div>

        <div className="flex flex-col gap-6">
          <AISuggestions suggestions={aiSuggestions} />
          <UpcomingSchedule upcomingTasks={upcomingTasks} />
        </div>
      </div>
    </motion.div>
  );
};
