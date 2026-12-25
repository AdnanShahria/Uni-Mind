import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, ExternalLink, Plus, Compass } from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';
import { EmptyState } from '../../components/base/EmptyState';
import toast from 'react-hot-toast';

export const PaperSearch = ({ userId }: { userId: string | null }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch(
        `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=10`
      );
      const text = await res.text();
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(text, 'text/xml');
      const entries = Array.from(xmlDoc.getElementsByTagName('entry'));

      const parsedResults = entries.map((entry) => {
        const idNode = entry.getElementsByTagName('id')[0];
        const titleNode = entry.getElementsByTagName('title')[0];
        const summaryNode = entry.getElementsByTagName('summary')[0];
        const publishedNode = entry.getElementsByTagName('published')[0];
        const authorNodes = Array.from(entry.getElementsByTagName('author'));

        const authors = authorNodes
          .map((a) => a.getElementsByTagName('name')[0]?.textContent)
          .join(', ');

        return {
          id: idNode?.textContent || Math.random().toString(),
          title: titleNode?.textContent?.replace(/\n/g, ' ').trim() || 'Untitled',
          abstract: summaryNode?.textContent?.trim() || 'No abstract available.',
          authors: authors || 'Unknown Authors',
          year:
            publishedNode?.textContent?.substring(0, 4) ||
            new Date().getFullYear().toString(),
          link: idNode?.textContent || '#',
        };
      });
      setResults(parsedResults);
    } catch (error) {
      console.error(error);
      toast.error('Failed to search arXiv');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (paper: any) => {
    if (!userId) {
      toast.error('You must be logged in to save papers');
      return;
    }
    setSavingId(paper.id);
    try {
      await turso.from('research_papers').insert([
        {
          user_id: userId,
          title: paper.title,
          authors: paper.authors,
          status: 'reading',
          url: paper.link,
          abstract: paper.abstract,
        },
      ]);
      toast.success('Paper saved to your library!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to save paper');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="lg:col-span-2 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] flex flex-col">
      <div className="px-5 py-4 border-b border-[var(--border-subtle)]">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search arXiv papers (e.g. 'Machine Learning', 'Transformers')..."
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors font-poppins"
            />
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={isLoading || !query.trim()}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
          >
            Search
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] gap-2.5">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-xs font-poppins">Searching arXiv...</span>
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Compass className="w-5 h-5" />}
            title="Discover academic literature"
            description="Enter a keyword, topic, or author name to search over 2 million preprints on arXiv."
          />
        ) : (
          results.map((paper, i) => (
            <motion.div
              key={paper.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.25) }}
            >
              <TactileCard className="p-4 sm:p-5 bg-[var(--surface-0)]/50 dark:bg-[var(--surface-2)]/40">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <a
                      href={paper.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm sm:text-[15px] font-semibold text-[var(--text-primary)] font-outfit hover:text-primary transition-colors inline-flex items-center gap-1.5 leading-snug"
                    >
                      <span>{paper.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    </a>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-poppins mt-1.5">
                      {paper.authors}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] font-poppins mt-0.5 tabular-nums">
                      arXiv · {paper.year}
                    </p>

                    <div className="mt-3 bg-[var(--surface-1)] rounded-xl p-3 border border-[var(--border-subtle)]">
                      <p className="text-xs text-[var(--text-secondary)] font-poppins leading-relaxed line-clamp-3">
                        {paper.abstract}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSave(paper)}
                    disabled={savingId === paper.id}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 bg-primary/10 hover:bg-primary/15 border border-primary/25 rounded-xl text-xs font-semibold text-primary transition-colors disabled:opacity-50"
                  >
                    {savingId === paper.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    Save
                  </button>
                </div>
              </TactileCard>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};
