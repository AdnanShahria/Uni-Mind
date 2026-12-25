import { useState, useEffect } from 'react';
import { HardDrive, FileText, Image, BookOpen, Trash2, RefreshCw } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion } from 'framer-motion';
import { turso } from '../../utils/tursoClient';

interface StorageBreakdown {
  posts: number;
  notes: number;
  comments: number;
  total: number;
}

const MAX_GB = 10;
const GB = 1024 * 1024 * 1024;

const AnimatedBar = ({ pct, color, delay = 0 }: { pct: number; color: string; delay?: number }) => (
  <div className="w-full bg-[var(--surface-2)] rounded-full h-2 overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(pct, 100)}%` }}
      transition={{ duration: 0.9, delay, ease: 'easeOut' }}
      className={`h-full rounded-full ${color}`}
    />
  </div>
);

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / GB).toFixed(2)} GB`;
};

export const StorageUsagePage = () => {
  const [counts, setCounts] = useState({ posts: 0, notes: 0, comments: 0 });
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState<string | null>(null);

  const storage: StorageBreakdown = {
    posts: counts.posts * 2048,
    notes: counts.notes * 5120,
    comments: counts.comments * 512,
    total: counts.posts * 2048 + counts.notes * 5120 + counts.comments * 512,
  };
  const totalGb = storage.total / GB;
  const usedPct = (totalGb / MAX_GB) * 100;

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      const [postsRes, notesRes, commentsRes] = await Promise.all([
        turso.from('posts').select('*', { count: 'exact', head: true }).eq('author_id', user.id),
        turso.from('notes').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        turso
          .from('post_comments')
          .select('*', { count: 'exact', head: true })
          .eq('author_id', user.id),
      ]);
      setCounts({
        posts: postsRes.count || 0,
        notes: notesRes.count || 0,
        comments: commentsRes.count || 0,
      });
      setLoading(false);
    };
    fetch();
  }, []);

  const handleClean = async (type: 'posts' | 'notes' | 'comments') => {
    setCleaning(type);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (user) {
      if (type === 'posts') await turso.from('posts').delete().eq('author_id', user.id);
      if (type === 'notes') await turso.from('notes').delete().eq('user_id', user.id);
      if (type === 'comments') await turso.from('post_comments').delete().eq('author_id', user.id);
      setCounts((prev) => ({ ...prev, [type]: 0 }));
    }
    setCleaning(null);
  };

  const categories = [
    {
      key: 'posts' as const,
      label: 'Posts & Media',
      icon: Image,
      color: 'bg-primary',
      textColor: 'text-primary',
      bytes: storage.posts,
      count: counts.posts,
      unit: 'posts',
    },
    {
      key: 'notes' as const,
      label: 'Notes & Documents',
      icon: BookOpen,
      color: 'bg-purple-500',
      textColor: 'text-purple-500',
      bytes: storage.notes,
      count: counts.notes,
      unit: 'notes',
    },
    {
      key: 'comments' as const,
      label: 'Comments & Replies',
      icon: FileText,
      color: 'bg-teal-500',
      textColor: 'text-teal-500',
      bytes: storage.comments,
      count: counts.comments,
      unit: 'comments',
    },
  ];

  return (
    <SettingsPageLayout
      title="Storage Usage"
      icon={<HardDrive className="w-5 h-5 text-cyan-500" />}
    >
      <div className="max-w-2xl space-y-5">
        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-4">
            Total Storage
          </h3>
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <span className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-2.5 mb-3">
                <span className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] font-outfit tabular-nums">
                  {formatSize(storage.total)}
                </span>
                <span className="text-xs sm:text-sm text-[var(--text-muted)]">
                  of {MAX_GB} GB used
                </span>
              </div>
              <AnimatedBar
                pct={usedPct}
                color={
                  usedPct > 80 ? 'bg-rose-500' : usedPct > 60 ? 'bg-amber-500' : 'bg-primary'
                }
              />
              <div className="flex justify-between mt-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>{usedPct.toFixed(2)}% used</span>
                <span>{formatSize(MAX_GB * GB - storage.total)} free</span>
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          {categories.map((cat, i) => (
            <div
              key={cat.key}
              className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5"
            >
              <div className="flex items-center justify-between mb-3 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <cat.icon className={`w-4 h-4 ${cat.textColor}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {cat.label}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {cat.count} {cat.unit} · {formatSize(cat.bytes)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleClean(cat.key)}
                  disabled={cleaning === cat.key || cat.count === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors border border-rose-500/20 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                >
                  {cleaning === cat.key ? (
                    <span className="w-3 h-3 border border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                  Clear
                </button>
              </div>
              <AnimatedBar
                pct={storage.total > 0 ? (cat.bytes / storage.total) * 100 : 0}
                color={cat.color}
                delay={i * 0.1}
              />
              <p className="text-[11px] text-[var(--text-muted)] mt-1.5 tabular-nums">
                {storage.total > 0 ? ((cat.bytes / storage.total) * 100).toFixed(1) : '0'}% of your
                content
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-primary/25 p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                Free Tier — 10 GB
              </p>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                You&apos;re on the UniMind Free plan. Upgrade to Scholar Pro for 100 GB storage,
                priority sync, and advanced analytics.
              </p>
              <button
                type="button"
                className="mt-3 px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary text-xs font-semibold transition-colors border border-primary/25"
              >
                Upgrade to Pro →
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Storage Stats
        </button>
      </div>
    </SettingsPageLayout>
  );
};
