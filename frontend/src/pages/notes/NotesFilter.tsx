import { motion, AnimatePresence } from 'framer-motion';
import { Filter, Grid3X3, List, ArrowDownUp, Check } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { fadeIn } from './data';

interface NotesFilterProps {
  filterActive: boolean;
  setFilterActive: (val: boolean) => void;
  viewMode: 'list' | 'grid';
  setViewMode: (val: 'list' | 'grid') => void;
  sortBy?: 'date' | 'name' | 'pages';
  setSortBy?: (val: 'date' | 'name' | 'pages') => void;
}

export const NotesFilter = ({
  filterActive,
  setFilterActive,
  viewMode,
  setViewMode,
  sortBy,
  setSortBy,
}: NotesFilterProps) => {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <motion.div variants={fadeIn} className="flex items-center gap-1.5 sm:gap-2">
      {setSortBy && sortBy && (
        <div className="relative" ref={sortRef}>
          <button
            type="button"
            onClick={() => setIsSortOpen(!isSortOpen)}
            className={`h-9 px-2.5 rounded-xl flex items-center gap-1.5 transition-colors border ${
              isSortOpen
                ? 'bg-primary/12 text-primary border-primary/30'
                : 'bg-[var(--surface-1)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Sort Notes"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            <span className="text-xs font-medium hidden sm:inline">
              {sortBy === 'date' ? 'Date' : sortBy === 'name' ? 'Name' : 'Size'}
            </span>
          </button>

          <AnimatePresence>
            {isSortOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-full mt-2 w-44 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden z-50 py-1"
              >
                {[
                  { id: 'date', label: 'Last Modified' },
                  { id: 'name', label: 'Alphabetical' },
                  { id: 'pages', label: 'Document Size' }
                ].map(option => (
                  <button
                    type="button"
                    key={option.id}
                    onClick={() => { setSortBy(option.id as any); setIsSortOpen(false); }}
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs text-left hover:bg-[var(--surface-2)] transition-colors"
                  >
                    <span className={sortBy === option.id ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-secondary)]'}>
                      {option.label}
                    </span>
                    {sortBy === option.id && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <button
        type="button"
        onClick={() => setFilterActive(!filterActive)}
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors border ${
          filterActive
            ? 'bg-primary/12 border-primary/30 text-primary'
            : 'bg-[var(--surface-1)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
        title="Filter Notes"
      >
        <Filter className="w-3.5 h-3.5" />
      </button>

      <div className="flex items-center p-0.5 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl">
        <button
          type="button"
          onClick={() => setViewMode('grid')}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
            viewMode === 'grid'
              ? 'bg-[var(--surface-1)] text-[var(--text-primary)] shadow-sm border border-[var(--border-strong)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          title="Grid View"
        >
          <Grid3X3 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
            viewMode === 'list'
              ? 'bg-[var(--surface-1)] text-[var(--text-primary)] shadow-sm border border-[var(--border-strong)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          title="List View"
        >
          <List className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
};
