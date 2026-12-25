import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { turso } from '../../utils/tursoClient';
import { Podium } from './Podium';
import { RankList } from './RankList';
import { TrophyRoom } from './TrophyRoom';
import {
  Trophy,
  Users,
  Globe,
  Info,
  Search,
  Filter,
  BadgeCheck,
} from 'lucide-react';
import { useTopBarContext } from '../../contexts/TopBarContext';
import { SlidingTabs, SlidingTabItem } from '../../components/libraries/transitions/SlidingTabs';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';
import { EmptyState } from '../../components/base/EmptyState';

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } },
};

const LEADERBOARD_TABS: SlidingTabItem<'global' | 'university'>[] = [
  { id: 'global', label: 'Global', icon: <Globe className="w-3.5 h-3.5" /> },
  { id: 'university', label: 'My University', icon: <Users className="w-3.5 h-3.5" /> },
];

export const LeaderboardPage = () => {
  const [activeTab, setActiveTab] = useState<'global' | 'university'>('global');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    institution: '',
    major: '',
    session: '',
    search: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex flex-col pr-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
          <h1 className="text-lg sm:text-xl font-bold font-outfit text-[var(--text-primary)] tracking-tight truncate">
            Academic Leaderboard
          </h1>
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            aria-label="How knowledge score is calculated"
            className="p-1 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[var(--text-secondary)] font-poppins hidden md:block mt-0.5">
          Climb the ranks by contributing to communities and maintaining streaks.
        </p>
      </div>
    );
    return () => setLeftContent(null);
  }, [setLeftContent]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setIsLoading(true);
      try {
        let authUser = currentUser;
        if (!authUser) {
          const { data } = await turso.auth.getUser();
          authUser = data?.user;
          if (authUser) setCurrentUser(authUser);
        }

        let query = turso
          .from('users')
          .select(
            'id, name, knowledge_score, study_streak, badges, institution, major, session, verified_educator'
          );

        if (activeTab === 'university' && authUser?.user_metadata?.institution) {
          query = query.eq('institution', authUser.user_metadata.institution);
        } else if (filters.institution) {
          query = query.eq('institution', filters.institution);
        }

        if (filters.major) {
          query = query.eq('major', filters.major);
        }
        if (filters.session) {
          query = query.eq('session', filters.session);
        }
        if (filters.search) {
          query = query.ilike('name', filters.search);
        }

        const { data: topUsers } = await query
          .order('knowledge_score', { ascending: false })
          .limit(50);

        if (topUsers) {
          const formatted = topUsers.map((u: any, index: number) => {
            let badgesArr: any[] = [];
            try {
              badgesArr = Array.isArray(u.badges)
                ? u.badges
                : u.badges
                ? JSON.parse(u.badges)
                : [];
            } catch {
              badgesArr = [];
            }

            const streak = Number(u.study_streak || 0);
            const rank = index + 1;
            const trend: 'up' | 'down' | 'same' =
              rank === 1 ? 'up' : streak >= 7 || rank <= 3 ? 'up' : 'same';

            return {
              id: u.id,
              name: u.name?.split(' ')[0] || 'Scholar',
              fullName: u.name || 'Scholar',
              score: Number(u.knowledge_score || 0),
              streak,
              avatar: u.avatar_url || null,
              rank,
              trend,
              badges: badgesArr,
              verifiedEducator: Boolean(u.verified_educator),
              institution: u.institution || '',
            };
          });
          setUsers(formatted);
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, [activeTab, filters, currentUser]);

  const top3 = users.slice(0, 3);
  const others = users.slice(3);
  const myData = users.find((u) => u.id === currentUser?.id);
  const myBadges = myData?.badges || [];
  const verifiedEducators = users.filter((u) => u.verifiedEducator).slice(0, 4);

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={stagger}
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto min-h-screen"
    >
      {/* Controls Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <SlidingTabs
          tabs={LEADERBOARD_TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium font-poppins border transition-colors ${
            showFilters
              ? 'bg-primary/10 border-primary/30 text-primary'
              : 'bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
          }`}
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Filter Bar */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-6"
          >
            <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Search by name..."
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, search: e.target.value }))
                  }
                  className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary/50"
                />
              </div>
              {activeTab === 'global' && (
                <input
                  type="text"
                  placeholder="University / Institution"
                  value={filters.institution}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, institution: e.target.value }))
                  }
                  className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary/50"
                />
              )}
              <input
                type="text"
                placeholder="Subject / Major"
                value={filters.major}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, major: e.target.value }))
                }
                className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary/50"
              />
              <input
                type="text"
                placeholder="Session (e.g., 2023)"
                value={filters.session}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, session: e.target.value }))
                }
                className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-primary/50"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info Modal */}
      <SpringModal
        isOpen={showInfo}
        onClose={() => setShowInfo(false)}
        title="Score Calculation"
        subtitle="How your Uni-Mind Knowledge Score is determined."
        size="sm"
      >
        <div className="space-y-4 text-sm text-[var(--text-secondary)] font-poppins">
          <p>
            Your <strong className="text-[var(--text-primary)]">Knowledge Score</strong> reflects
            your academic contributions and consistency across the platform.
          </p>
          <ul className="list-disc pl-5 space-y-2 leading-relaxed">
            <li>
              <strong className="text-[var(--text-primary)]">Community Engagement:</strong>{' '}
              Answering questions and helping peers earns points based on upvotes.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Resource Sharing:</strong>{' '}
              Uploading high-quality notes and study materials boosts your score.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Study Streaks:</strong>{' '}
              Maintaining a daily study streak acts as a multiplier over time.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Badges:</strong> Earning
              achievements grants bonus points toward your standing.
            </li>
          </ul>
        </div>
      </SpringModal>

      {isLoading ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <SkeletonLoader variant="card" lines={5} className="h-72" />
            <SkeletonLoader variant="table" lines={6} />
          </div>
          <div className="xl:col-span-1">
            <SkeletonLoader variant="card" lines={6} className="h-80" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Main Leaderboard Column */}
          <div className="xl:col-span-2 space-y-6">
            {users.length === 0 ? (
              <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)]">
                <EmptyState
                  icon={<Trophy className="w-5 h-5" />}
                  title="No scholars match your filters"
                  description="Try clearing your search or switching back to the Global leaderboard."
                />
              </div>
            ) : (
              <>
                {top3.length > 0 && <Podium topUsers={top3} />}
                {others.length > 0 && (
                  <RankList users={others} currentUserId={currentUser?.id || ''} />
                )}
              </>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="xl:col-span-1 space-y-6">
            {verifiedEducators.length > 0 && (
              <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-3.5 font-poppins">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Verified Educators</span>
                </div>
                <div className="space-y-2.5">
                  {verifiedEducators.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] text-xs"
                    >
                      <div className="min-w-0">
                        <p className="text-[var(--text-primary)] font-semibold truncate flex items-center gap-1 font-poppins">
                          {u.fullName}
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate font-poppins">
                          {u.institution || 'Uni-Mind Faculty'}
                        </p>
                      </div>
                      <span className="text-[var(--text-primary)] font-semibold tabular-nums shrink-0 font-outfit">
                        {u.score.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="sticky top-6">
              <TrophyRoom earnedBadgeIds={myBadges} />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
