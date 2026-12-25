import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { EmptyState } from '../../components/base/EmptyState';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';
import { StatusPill, type StatusPillVariant } from '../../components/libraries/transitions/StatusPill';
import { Share2, Search, X, Calendar, User } from 'lucide-react';

interface SharedPost {
  id: string;
  share_note: string | null;
  created_at: string;
  post_id: string;
  posts: {
    id: string;
    title: string | null;
    content: string;
    type: string;
    author_id: string;
    users: {
      name: string;
    } | null;
  } | null;
}

const TYPE_VARIANT: Record<string, StatusPillVariant> = {
  text: 'primary',
  image: 'info',
  document: 'warning',
  poll: 'success',
};

export const MySharesPage = () => {
  const [shares, setShares] = useState<SharedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [unsharingId, setUnsharingId] = useState<string | null>(null);

  const fetchShares = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await turso.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await turso
      .from('post_shares')
      .select(
        `id, share_note, created_at, post_id, posts ( id, title, content, type, author_id, users ( name ) )`
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    setShares((data as any) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchShares();
  }, [fetchShares]);

  const handleUnshare = async (shareId: string) => {
    setUnsharingId(shareId);
    await turso.from('post_shares').delete().eq('id', shareId);
    setShares((prev) => prev.filter((s) => s.id !== shareId));
    setUnsharingId(null);
  };

  const filtered = shares.filter((s) => {
    const text = (s.posts?.title || s.posts?.content || '').toLowerCase();
    return (
      text.includes(search.toLowerCase()) ||
      (s.share_note || '').toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <SettingsPageLayout
      title="Posts I've Shared"
      icon={<Share2 className="w-5 h-5 text-emerald-500" />}
    >
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 flex items-center gap-4">
        <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-500 shrink-0">
          <Share2 className="w-5 h-5" />
        </div>
        <div>
          <AnimatedCounter
            value={shares.length}
            className="text-2xl font-bold text-[var(--text-primary)] font-outfit"
          />
          <p className="text-xs text-[var(--text-muted)]">Posts you&apos;ve shared</p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search shared posts..."
          className="w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <span className="w-7 h-7 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Share2 className="w-5 h-5" />}
          title={shares.length === 0 ? 'No shared posts yet' : 'No matching shares'}
          description={
            shares.length === 0
              ? 'Posts you reshare with your network will be tracked here.'
              : 'Try a different search keyword.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((share, i) => (
            <motion.div
              key={share.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.2) }}
              className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-4 sm:p-5 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {share.posts?.type && (
                      <StatusPill
                        label={share.posts.type.toUpperCase()}
                        variant={TYPE_VARIANT[share.posts.type] || 'neutral'}
                      />
                    )}
                    <span className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1">
                      <User className="w-3 h-3" /> {share.posts?.users?.name || 'Unknown'}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 ml-auto tabular-nums">
                      <Calendar className="w-3 h-3" />
                      Shared{' '}
                      {new Date(share.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  {share.posts?.title && (
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1 truncate">
                      {share.posts.title}
                    </h4>
                  )}
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2">
                    {share.posts?.content}
                  </p>

                  {share.share_note && (
                    <div className="mt-2.5 p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold uppercase tracking-wide mb-0.5">
                        Your note
                      </p>
                      <p className="text-xs text-[var(--text-primary)]">{share.share_note}</p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleUnshare(share.id)}
                  disabled={unsharingId === share.id}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors border border-rose-500/20 disabled:opacity-50"
                >
                  {unsharingId === share.id ? (
                    <span className="w-3 h-3 border border-rose-500/30 border-t-rose-500 rounded-full animate-spin" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  Unshare
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </SettingsPageLayout>
  );
};
