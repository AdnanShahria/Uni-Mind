import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { ResearchHeader } from './ResearchHeader';
import { ResearchPapersList } from './ResearchPapersList';
import { CollaboratorsList } from './CollaboratorsList';
import { ResearchStats } from './ResearchStats';
import { PaperSearch } from './PaperSearch';
import { SlidingTabs } from '../../components/libraries/transitions/SlidingTabs';
import { toast } from 'react-hot-toast';

export const ResearchPage = () => {
  const [userName, setUserName] = useState('Scholar');
  const [userId, setUserId] = useState<string | null>(null);
  const [dbPapers, setDbPapers] = useState<any[]>([]);
  const [dbCollaborators, setDbCollaborators] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'library' | 'search'>('library');

  const loadPapers = async (currentUserId: string) => {
    const { data: userPapers } = await turso
      .from('research_papers')
      .select('*')
      .eq('user_id', currentUserId)
      .order('created_at', { ascending: false });

    if (userPapers) {
      setDbPapers(
        userPapers.map((p: any) => ({
          id: p.id,
          title: p.title,
          authors: p.authors || 'Unknown',
          journal: p.journal || 'Preprint',
          year: p.year || new Date(p.created_at).getFullYear().toString(),
          citations: p.citations || 0,
          status: p.status,
          color:
            p.status === 'completed'
              ? 'text-emerald-500'
              : p.status === 'reading'
              ? 'text-blue-500'
              : p.status === 'writing'
              ? 'text-purple-500'
              : 'text-amber-500',
          abstract: p.abstract,
        }))
      );
    }
  };

  const handleCreateProject = async (title: string) => {
    if (!userId) {
      toast.error('Please login first');
      return;
    }
    const { error } = await turso.from('research_papers').insert({
      user_id: userId,
      title: title,
      authors: userName,
      status: 'writing',
      abstract: 'In-progress research project started on UniMind.',
    });

    if (error) {
      toast.error('Failed to create research project.');
      console.error(error);
    } else {
      toast.success('Research project started successfully!');
      await loadPapers(userId);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        setUserId(user.id);
        setUserName(user.user_metadata?.name?.split(' ')[0] || 'Scholar');

        await loadPapers(user.id);

        const { data: collaborators } = await turso
          .from('research_collaborators')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (collaborators) {
          setDbCollaborators(
            collaborators.map((c: any) => ({
              id: c.id,
              name: c.name,
              role: c.role,
              avatar: c.avatar || c.name.substring(0, 2).toUpperCase(),
              color: c.color || 'from-emerald-500 to-teal-500',
            }))
          );
        }
      }
    };

    if (activeTab === 'library') {
      fetchData();
    } else if (!userId) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto min-h-[calc(100vh-56px)] md:min-h-[calc(100vh-64px)] flex flex-col"
    >
      <div className="shrink-0 mb-6">
        <ResearchHeader userName={userName} onSubmit={handleCreateProject} />

        <div className="flex items-center justify-between flex-wrap gap-3">
          <SlidingTabs<'library' | 'search'>
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              {
                id: 'library',
                label: 'My Library',
                icon: <BookOpen className="w-3.5 h-3.5" />,
                badge: dbPapers.length,
              },
              {
                id: 'search',
                label: 'Discover Papers',
                icon: <Search className="w-3.5 h-3.5" />,
              },
            ]}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {activeTab === 'library' ? (
            <ResearchPapersList displayPapers={dbPapers} />
          ) : (
            <PaperSearch userId={userId} />
          )}

          <div className="space-y-4">
            <ResearchStats papers={dbPapers} />
            <CollaboratorsList collaborators={dbCollaborators} />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
