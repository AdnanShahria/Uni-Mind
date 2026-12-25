import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { turso } from '../../utils/tursoClient';
import { PostCard } from '../../components/feed/PostCard';
import {
  UserPlus,
  UserCheck,
  ArrowLeft,
  Users,
  FileText,
  Building2,
} from 'lucide-react';
import { MagneticButton } from '../../components/libraries/obsidian/MagneticButton';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { MetricCard } from '../../components/base/MetricCard';
import { EmptyState } from '../../components/base/EmptyState';
import { SkeletonLoader } from '../../components/base/SkeletonLoader';

export const ProfilePage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchData = async () => {
    const {
      data: { user },
    } = await turso.auth.getUser();
    setCurrentUser(user);

    if (!id) return;

    const { data: userData } = await turso
      .from('users')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (userData) {
      setProfileUser(userData);
    } else {
      setProfileUser({
        id,
        name: 'Unknown Scholar',
        role: 'Academic',
        institution: 'University',
      });
    }

    const { data: postsData } = await turso
      .from('posts')
      .select('*, users(name, role)')
      .eq('author_id', id)
      .order('created_at', { ascending: false });
    if (postsData) setPosts(postsData);

    if (user && user.id !== id) {
      const { data: conn } = await turso
        .from('connections')
        .select('*')
        .eq('user_id', user.id)
        .eq('friend_id', id)
        .maybeSingle();
      setIsFollowing(!!conn);
    }

    const { count } = await turso
      .from('connections')
      .select('*', { count: 'exact', head: true })
      .eq('friend_id', id);
    setFollowersCount(count || 0);
  };

  const handleFollow = async () => {
    if (!currentUser) return;
    if (isFollowing) {
      await turso
        .from('connections')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('friend_id', id);
      setIsFollowing(false);
      setFollowersCount((prev) => Math.max(0, prev - 1));
    } else {
      await turso
        .from('connections')
        .insert([{ user_id: currentUser.id, friend_id: id, status: 'accepted' }]);
      setIsFollowing(true);
      setFollowersCount((prev) => prev + 1);
    }
  };

  if (!profileUser) {
    return (
      <div className="max-w-[1000px] mx-auto p-4 md:p-6 lg:p-8">
        <SkeletonLoader variant="page" lines={4} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[1000px] mx-auto p-4 md:p-6 lg:p-8"
    >
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-5 transition-colors font-poppins text-sm font-medium"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Profile Header */}
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden mb-6">
        <div className="h-28 sm:h-32 bg-gradient-to-r from-primary/15 via-primary/5 to-[var(--surface-2)] border-b border-[var(--border-subtle)]" />

        <div className="px-6 sm:px-8 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 sm:-mt-12">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-3xl sm:text-4xl font-bold font-outfit border-4 border-[var(--surface-1)] shadow-sm shrink-0 overflow-hidden">
                {profileUser.avatar_url ? (
                  <img
                    src={profileUser.avatar_url}
                    alt={profileUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profileUser.name?.[0] || 'U'
                )}
              </div>

              <div className="pt-1 sm:pb-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] font-outfit tracking-tight truncate">
                    {profileUser.name}
                  </h1>
                  <StatusPill
                    label={profileUser.role || 'Academic'}
                    variant="primary"
                  />
                </div>
                <p className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] font-poppins mt-1">
                  <Building2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  {profileUser.institution || 'Global Academic Network'}
                </p>
              </div>
            </div>

            {currentUser && currentUser.id !== id && (
              <MagneticButton
                onClick={handleFollow}
                variant={isFollowing ? 'secondary' : 'primary'}
                className="self-start sm:self-end shrink-0"
              >
                {isFollowing ? (
                  <UserCheck className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {isFollowing ? 'Following' : 'Follow'}
              </MagneticButton>
            )}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <MetricCard
          label="Followers"
          value={followersCount}
          icon={<Users className="w-5 h-5" />}
        />
        <MetricCard
          label="Posts"
          value={posts.length}
          icon={<FileText className="w-5 h-5" />}
        />
      </div>

      {/* User's Posts */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
          Scholarly Contributions
        </h2>
        {posts.length === 0 ? (
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] border-dashed">
            <EmptyState
              icon={<FileText className="w-5 h-5" />}
              title="No posts yet"
              description="When this scholar publishes notes, updates, or research insights, they will appear here."
            />
          </div>
        ) : (
          posts.map((post, i) => (
            <PostCard
              key={post.id}
              post={post}
              index={i}
              currentUser={currentUser}
            />
          ))
        )}
      </div>
    </motion.div>
  );
};
