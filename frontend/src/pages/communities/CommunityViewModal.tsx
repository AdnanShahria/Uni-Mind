import { motion } from 'framer-motion';
import { MessageSquare, Users, Volume2, Send, ShieldAlert, Sparkles, Loader2, BookOpen, GraduationCap } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { turso } from '../../utils/tursoClient';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

interface CommunityViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  community: any;
}

export const CommunityViewModal = ({ isOpen, onClose, community }: CommunityViewModalProps) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'about' | 'members'>('feed');
  const [posts, setPosts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  const fetchPosts = async () => {
    if (!community?.id) return;
    setLoadingPosts(true);
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/dynamic/posts?eq_community_id=${community.id}&order=created_at&dir=desc`, { headers });
      const json = await res.json();
      if (json.success) {
        const rawPosts = json.data || [];
        const usersMap: Record<string, any> = {};
        try {
          const usersRes = await fetch('/api/dynamic/users', { headers });
          const usersJson = await usersRes.json();
          if (usersJson.success && usersJson.data) {
            usersJson.data.forEach((u: any) => { usersMap[u.id] = u; });
          }
        } catch { /* ignore */ }
        setPosts(rawPosts.map((p: any) => {
          const author = usersMap[p.author_id];
          return { ...p, author_name: author?.name || 'Scholar', author_avatar: author?.avatar_url || null };
        }));
      }
    } catch (err) {
      console.error('Failed to fetch community posts:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const fetchMembers = async () => {
    if (!community?.id) return;
    setLoadingMembers(true);
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/dynamic/community_members?eq_community_id=${community.id}`, { headers });
      const json = await res.json();
      if (json.success) {
        const rawMembers = json.data || [];
        const usersMap: Record<string, any> = {};
        try {
          const usersRes = await fetch('/api/dynamic/users', { headers });
          const usersJson = await usersRes.json();
          if (usersJson.success && usersJson.data) {
            usersJson.data.forEach((u: any) => { usersMap[u.id] = u; });
          }
        } catch { /* ignore */ }
        setMembers(rawMembers.map((m: any) => {
          const u = usersMap[m.user_id];
          return { ...m, name: u?.name || 'Scholar', avatar_url: u?.avatar_url || null, major: u?.major || '', institution: u?.institution || '' };
        }));
      }
    } catch (err) {
      console.error('Failed to fetch community members:', err);
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    if (isOpen && community?.id) {
      fetchPosts();
      fetchMembers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, community?.id]);

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim()) return;

    setIsSubmittingPost(true);
    try {
      const { data: userData } = await turso.auth.getUser();
      if (!userData.user) {
        toast.error('Please login first to post.');
        setIsSubmittingPost(false);
        return;
      }

      const { error } = await turso.from('posts').insert({
        content: newPostContent.trim(),
        community_id: community.id,
        type: 'text'
      });

      if (error) {
        toast.error('Failed to publish post.');
        console.error(error);
      } else {
        toast.success('Published successfully to community feed!');
        setNewPostContent('');
        await fetchPosts();
      }
    } catch (err) {
      console.error(err);
      toast.error('An unexpected error occurred.');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  return (
    <SpringModal
      isOpen={Boolean(isOpen && community)}
      onClose={onClose}
      title={community?.name || 'Community'}
      subtitle={community ? `${community.type} · ${community.members} Members · ${posts.length} Posts` : ''}
      size="xl"
    >
      {community && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-2xl shrink-0">
                {community.icon}
              </div>
              <StatusPill label={community.type} variant="primary" />
            </div>
            <SlidingTabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: 'feed', label: 'Feed', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { id: 'about', label: 'About', icon: <Volume2 className="w-3.5 h-3.5" /> },
                { id: 'members', label: 'Members', icon: <Users className="w-3.5 h-3.5" />, badge: members.length },
              ]}
            />
          </div>

          {activeTab === 'feed' && (
            <div className="space-y-5">
              <form
                onSubmit={handlePostSubmit}
                className="bg-[var(--surface-2)]/70 border border-[var(--border-subtle)] rounded-2xl p-4"
              >
                <textarea
                  placeholder="Share an interesting paper, note, or start an academic discussion..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  rows={2}
                  className="w-full bg-transparent resize-none border-none outline-none text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]"
                />
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 mt-2">
                  <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    Markdown supported
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmittingPost || !newPostContent.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {isSubmittingPost ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    {isSubmittingPost ? 'Posting...' : 'Publish'}
                  </button>
                </div>
              </form>

              {loadingPosts ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                </div>
              ) : posts.length === 0 ? (
                <EmptyState
                  icon={<MessageSquare className="w-5 h-5" />}
                  title="No discussions yet"
                  description="Be the first to start a conversation in this group."
                />
              ) : (
                <div className="space-y-3">
                  {posts.map((post) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-4"
                    >
                      <div className="flex items-center gap-3 mb-2.5">
                        <div className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold uppercase overflow-hidden">
                          {post.author_avatar ? (
                            <img src={post.author_avatar} alt={post.author_name} className="w-full h-full object-cover" />
                          ) : (
                            (post.author_name || 'S').substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-primary)]">{post.author_name || 'Scholar'}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {new Date(post.created_at).toLocaleDateString(undefined, {
                              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                        {post.content}
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-4">
                <div className="bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary" />
                    About this Space
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {community.description}
                  </p>
                </div>

                <div className="bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    Community Guidelines
                  </h3>
                  <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      Be respectful and give constructive feedback professionally.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      Keep threads academic and related to the community theme.
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      Avoid spamming materials or copying unverified resources.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] rounded-2xl p-5 h-fit">
                <h4 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                  Group Details
                </h4>
                <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Access</span>
                    <span className="capitalize font-medium text-[var(--text-primary)]">{community.visibility}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Category</span>
                    <span className="font-medium text-[var(--text-primary)]">{community.type}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Role</span>
                    <StatusPill label={community.myRole || 'Member'} variant="primary" className="capitalize py-0" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'members' && (
            loadingMembers ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {members.map((member) => (
                  <div
                    key={member.user_id}
                    className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-2xl p-3.5 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-semibold uppercase text-xs overflow-hidden shrink-0">
                      {member.avatar_url ? (
                        <img src={member.avatar_url} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        member.name.substring(0, 2)
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{member.name}</p>
                        <StatusPill
                          label={member.role}
                          variant={member.role === 'owner' ? 'info' : member.role === 'moderator' ? 'primary' : 'neutral'}
                          className="capitalize py-0"
                        />
                      </div>
                      {member.major && (
                        <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1 mt-0.5 truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                          {member.major}
                        </p>
                      )}
                      {member.institution && (
                        <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 truncate">
                          <BookOpen className="w-3 h-3 shrink-0" />
                          {member.institution}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </SpringModal>
  );
};
