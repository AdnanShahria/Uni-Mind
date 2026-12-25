import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { turso } from '../utils/tursoClient';
import {
  Settings,
  User,
  RefreshCw,
  Bell,
  Lock,
  Palette,
  Globe,
  Database,
  Monitor,
  Shield,
  Key,
  Mail,
  HardDrive,
  Heart,
  MessageSquare,
  Share2,
  TrendingUp,
  ChevronRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTopBarContext } from '../contexts/TopBarContext';
import { AnimatedCounter } from '../components/libraries/bencho/AnimatedCounter';
import { StatusPill } from '../components/libraries/transitions/StatusPill';

const settingSections = [
  {
    title: 'Preferences',
    hubPath: '/app/settings/preferences',
    items: [
      {
        id: 'appearance',
        path: '/app/settings/appearance',
        icon: Palette,
        label: 'Appearance',
        desc: 'Theme, font size, and display preferences',
        color: 'text-purple-500',
      },
      {
        id: 'notifications',
        path: '/app/settings/notifications',
        icon: Bell,
        label: 'Notifications',
        desc: 'Configure push and email notifications',
        color: 'text-rose-500',
      },
      {
        id: 'language',
        path: '/app/settings/language',
        icon: Globe,
        label: 'Language & Region',
        desc: 'Set your language and timezone',
        color: 'text-teal-500',
      },
      {
        id: 'accessibility',
        path: '/app/settings/accessibility',
        icon: Monitor,
        label: 'Accessibility',
        desc: 'Screen reader and motion preferences',
        color: 'text-orange-500',
      },
    ],
  },
  {
    title: 'Data & Storage',
    hubPath: '/app/settings/data-storage',
    items: [
      {
        id: 'data',
        path: '/app/settings/data',
        icon: Database,
        label: 'Data Management',
        desc: 'Export or reset your academic data',
        color: 'text-indigo-500',
      },
      {
        id: 'storage',
        path: '/app/settings/storage',
        icon: HardDrive,
        label: 'Storage Usage',
        desc: 'Review content size and quotas',
        color: 'text-cyan-500',
      },
      {
        id: 'privacy',
        path: '/app/settings/privacy',
        icon: Shield,
        label: 'Privacy',
        desc: 'Control who can see your profile and notes',
        color: 'text-emerald-500',
      },
    ],
  },
];

export const SettingsPage = () => {
  const [userProfile, setUserProfile] = useState<any>(null);
  const [postStats, setPostStats] = useState({ posts: 0, likes: 0, comments: 0, shares: 0 });
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between gap-3 w-full pr-2">
        <div className="flex items-center gap-2 min-w-0">
          <Settings className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
          <h1 className="text-lg sm:text-xl font-semibold font-outfit text-[var(--text-primary)] tracking-tight truncate">
            Settings
          </h1>
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [setLeftContent]);

  useEffect(() => {
    const fetchUserAndStats = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        try {
          const token = localStorage.getItem('unimind_token');
          const headers: Record<string, string> = {};
          if (token) headers['Authorization'] = `Bearer ${token}`;

          const res = await fetch('/api/settings/summary', { headers });
          const json = await res.json().catch(() => ({}));
          if (!res.ok || json.error) {
            console.error('Failed to load settings summary:', json.error || res.status);
            return;
          }

          const summary = json.data || json;
          const profileData = summary.profile || summary.user || null;
          const counts = summary.counts || summary.stats || summary;

          let graduations: string[] = [];
          if (Array.isArray(profileData?.graduations)) {
            graduations = profileData.graduations;
          } else if (typeof profileData?.graduations === 'string' && profileData.graduations.trim()) {
            try {
              const parsed = JSON.parse(profileData.graduations);
              graduations = Array.isArray(parsed) ? parsed : [];
            } catch {
              graduations = [];
            }
          }

          setUserProfile({
            id: user.id,
            name: profileData?.name || user.user_metadata?.name || 'Scholar',
            email: profileData?.email || user.email,
            session: profileData?.session || user.user_metadata?.session || 'No Session Set',
            initial: (profileData?.name || user.user_metadata?.name || 'S')[0].toUpperCase(),
            role: profileData?.role || user.user_metadata?.role || 'Academic',
            bio: profileData?.bio,
            relationship_status: profileData?.relationship_status,
            graduations,
          });

          setPostStats({
            posts: Number(counts?.posts ?? counts?.post_count ?? 0),
            likes: Number(counts?.likes ?? counts?.like_count ?? 0),
            comments: Number(counts?.comments ?? counts?.comment_count ?? 0),
            shares: Number(counts?.shares ?? counts?.share_count ?? 0),
          });
        } catch (err) {
          console.error('Error loading settings summary:', err);
        }
      }
    };
    fetchUserAndStats();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 pb-12"
    >
      {/* Apple-style Account Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center gap-5"
      >
        <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-white text-xl font-bold font-outfit shrink-0">
          {userProfile?.initial || 'S'}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-[var(--text-primary)] font-outfit truncate">
              {userProfile?.name || 'Scholar'}
            </p>
            <StatusPill label={userProfile?.role || 'Academic'} variant="primary" />
          </div>
          <p className="text-xs text-[var(--text-muted)] font-poppins mt-0.5 truncate">
            {userProfile?.email || 'scholar@university.edu'}
          </p>
          {userProfile?.bio && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-poppins mt-2 italic">
              &ldquo;{userProfile.bio}&rdquo;
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-2.5">
            {userProfile?.relationship_status && (
              <StatusPill label={userProfile.relationship_status} variant="info" />
            )}
            {Array.isArray(userProfile?.graduations) &&
              userProfile.graduations.map((grad: string, i: number) => (
                <StatusPill key={i} label={grad} variant="success" />
              ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 shrink-0 w-full md:w-auto">
          {[
            { to: '/app/settings/profile', icon: User, label: 'Profile', color: 'text-primary' },
            { to: '/app/settings/email', icon: Mail, label: 'Email', color: 'text-cyan-500' },
            { to: '/app/settings/password', icon: Lock, label: 'Password', color: 'text-emerald-500' },
            { to: '/app/settings/api-keys', icon: Key, label: 'API Keys', color: 'text-amber-500' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center gap-2 px-3 py-2 bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] rounded-xl transition-colors"
            >
              <item.icon className={`w-3.5 h-3.5 ${item.color} shrink-0`} />
              <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Activity Dashboard */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <h3 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider font-poppins mb-2.5 px-1 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-primary" /> Activity Overview
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/app/settings/my-posts', label: 'Posts', value: postStats.posts, icon: TrendingUp, color: 'text-primary' },
            { to: '/app/settings/my-likes', label: 'Likes', value: postStats.likes, icon: Heart, color: 'text-rose-500' },
            { to: '/app/settings/my-comments', label: 'Comments', value: postStats.comments, icon: MessageSquare, color: 'text-cyan-500' },
            { to: '/app/settings/my-shares', label: 'Shares', value: postStats.shares, icon: Share2, color: 'text-emerald-500' },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-4 flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {card.label}
                </span>
                <card.icon className={`w-3.5 h-3.5 ${card.color}`} />
              </div>
              <div className="flex items-end justify-between">
                <AnimatedCounter
                  value={card.value}
                  className="text-2xl font-semibold text-[var(--text-primary)] font-outfit"
                />
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Grouped Settings Lists */}
      {settingSections.map((section, si) => (
        <motion.div
          key={section.title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + si * 0.04 }}
        >
          <div className="flex items-center justify-between px-1 mb-2">
            <h3 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider font-poppins">
              {section.title}
            </h3>
            <Link
              to={section.hubPath}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {section.items.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                className="group flex items-center gap-3.5 px-4 py-3.5 hover:bg-[var(--surface-2)]/60 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <item.icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] font-poppins truncate">
                    {item.label}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] font-poppins truncate mt-0.5">
                    {item.desc}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </motion.div>
      ))}

      {/* Reset Zone */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
        className="rounded-2xl bg-[var(--surface-1)] border border-amber-500/25 p-5"
      >
        <h3 className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider font-poppins mb-3">
          Reset Zone
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)] font-poppins">
              Reset Account Content
            </p>
            <p className="text-xs text-[var(--text-muted)] font-poppins mt-0.5">
              Clear your posts, notes, and comments — your account stays safe.
            </p>
          </div>
          <Link
            to="/app/settings/data"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/12 border border-amber-500/25 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold font-poppins transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
};
