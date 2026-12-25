import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { turso } from '../../utils/tursoClient';
import { CommunitiesHeader } from './CommunitiesHeader';
import { CommunitiesFilter } from './CommunitiesFilter';
import { CommunitiesGrid } from './CommunitiesGrid';
import { CreateCommunityModal } from './CreateCommunityModal';
import { toast } from 'react-hot-toast';

export const CommunitiesPage = () => {
  const [dbCommunities, setDbCommunities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  const fetchCommunities = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('unimind_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/communities/list', { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        throw new Error(json.error || `Failed to load communities (${res.status})`);
      }

      const data: any[] = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.communities)
          ? json.communities
          : Array.isArray(json)
            ? json
            : [];

      setDbCommunities(data.map((c: any, i: number) => {
        const colors = [
          { color: 'from-blue-500/15 to-cyan-500/10', border: 'border-blue-500/20', icon: '⚛️' },
          { color: 'from-purple-500/15 to-violet-500/10', border: 'border-purple-500/20', icon: '🤖' },
          { color: 'from-emerald-500/15 to-teal-500/10', border: 'border-emerald-500/20', icon: '💻' },
          { color: 'from-amber-500/15 to-orange-500/10', border: 'border-amber-500/20', icon: '📐' }
        ];
        const style = colors[i % colors.length];

        const membersCount = Number(c.members_count ?? c.membersCount ?? 0);
        const postsCount = Number(c.posts_count ?? c.postsCount ?? 0);
        const myRole = c.my_role ?? c.myRole ?? null;

        return {
          id: c.id,
          name: c.name,
          type: c.type,
          description: c.description || 'Welcome to our collaborative academic space! Share research, materials, and discuss homework here.',
          visibility: c.visibility || 'public',
          logo_url: c.logo_url || null,
          uni_name: c.uni_name || null,
          sessions: c.sessions || null,
          myRole,
          members: membersCount,
          posts: postsCount.toString(),
          active: membersCount > 0 ? Math.max(1, Math.floor(membersCount / 3)) : 0,
          color: style.color,
          border: style.border,
          icon: c.type === 'Batch' ? '💻' : c.type === 'Research Group' ? '🔬' : style.icon,
        };
      }));
    } catch (err) {
      console.error('Error loading communities:', err);
      toast.error('Failed to load communities');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoin = async (communityId: string) => {
    const { data: { user } } = await turso.auth.getUser();
    if (!user) {
      toast.error('Please login first to join communities.');
      return;
    }

    const { error } = await turso.from('community_members').insert({
      community_id: communityId,
      user_id: user.id,
      role: 'member'
    });

    if (error) {
      toast.error('Failed to join community.');
      console.error(error);
    } else {
      toast.success('Successfully joined the community!');
      await fetchCommunities();
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  let displayCommunities = dbCommunities;

  if (filter !== 'All') {
    displayCommunities = displayCommunities.filter(c => c.type.includes(filter) || c.type === filter);
  }

  if (searchQuery.trim() !== '') {
    displayCommunities = displayCommunities.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-6 lg:p-8 xl:px-10 w-full"
    >
      <CommunitiesHeader onOpenSearch={() => setIsSearchModalOpen(true)} />
      <CommunitiesFilter
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filter={filter}
        setFilter={setFilter}
        onCreateCommunity={() => setIsCreateModalOpen(true)}
        isSearchModalOpen={isSearchModalOpen}
        setIsSearchModalOpen={setIsSearchModalOpen}
      />
      <CommunitiesGrid
        displayCommunities={displayCommunities}
        isLoading={isLoading}
        onJoin={handleJoin}
        onCreateCommunity={() => setIsCreateModalOpen(true)}
      />

      <CreateCommunityModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </motion.div>
  );
};
