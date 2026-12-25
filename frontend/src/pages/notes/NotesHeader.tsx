import { useState, useEffect } from 'react';
import { StickyNote, Plus, FolderPlus } from 'lucide-react';
import { CreateNoteModal } from './CreateNoteModal';
import { CreateFolderModal } from './CreateFolderModal';
import { FolderBreadcrumbs, BreadcrumbItem } from './FolderBreadcrumbs';
import { NotesFilter } from './NotesFilter';
import { useTopBarContext } from '../../contexts/TopBarContext';

interface NotesHeaderProps {
  onNoteCreated: (newNoteId?: string | number) => void;
  currentFolderId: string | null;
  breadcrumbs: BreadcrumbItem[];
  onNavigate: (id: string | null) => void;
  filterActive: boolean;
  setFilterActive: (val: boolean) => void;
  viewMode: 'list' | 'grid';
  setViewMode: (val: 'list' | 'grid') => void;
  sortBy?: 'date' | 'name' | 'pages';
  setSortBy?: (val: 'date' | 'name' | 'pages') => void;
  communityId?: string;
  hideTopBarContext?: boolean;
}

export const NotesHeader = ({
  onNoteCreated,
  currentFolderId,
  breadcrumbs,
  onNavigate,
  filterActive,
  setFilterActive,
  viewMode,
  setViewMode,
  sortBy,
  setSortBy,
  communityId,
  hideTopBarContext
}: NotesHeaderProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    if (hideTopBarContext) return;
    setLeftContent(
      <div className="flex items-center gap-3 min-w-0 overflow-hidden">
        {!currentFolderId && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex w-9 h-9 rounded-xl bg-amber-500/12 border border-amber-500/25 items-center justify-center text-amber-600 dark:text-amber-400">
              <StickyNote className="w-4.5 h-4.5" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                UniNote
              </h1>
              <p className="text-[11px] text-[var(--text-muted)] hidden md:block">
                Organize, share, and enhance your notes with AI
              </p>
            </div>
          </div>
        )}
        <div className={`${!currentFolderId ? 'hidden sm:flex pl-3 border-l border-[var(--border-subtle)]' : 'flex'} items-center h-9 min-w-0 overflow-x-auto scrollbar-none`}>
          <FolderBreadcrumbs items={breadcrumbs} onNavigate={onNavigate} />
        </div>
      </div>
    );
    return () => setLeftContent(null);
  }, [currentFolderId, breadcrumbs, onNavigate, setLeftContent, hideTopBarContext]);

  return (
    <>
      {/* Desktop toolbar */}
      <div className="hidden sm:flex items-center justify-between mb-5 gap-4">
        <div className="flex-1 min-w-0">
          {currentFolderId && (
            <div className="flex items-center h-9 min-w-0 overflow-x-auto scrollbar-none">
              <FolderBreadcrumbs items={breadcrumbs} onNavigate={onNavigate} />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NotesFilter
            filterActive={filterActive}
            setFilterActive={setFilterActive}
            viewMode={viewMode}
            setViewMode={setViewMode}
            sortBy={sortBy}
            setSortBy={setSortBy}
          />

          <div className="w-px h-5 bg-[var(--border-subtle)] mx-0.5" />

          <button
            type="button"
            onClick={() => setIsFolderModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            New Folder
          </button>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 h-9 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Note
          </button>
        </div>
      </div>

      {/* Mobile toolbar — clean floating bar */}
      <div className="sm:hidden mb-4 sticky top-2 z-40 glass-floating border-[var(--border-subtle)] rounded-xl p-1.5 flex items-center justify-between w-full shadow-sm gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsFolderModalOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 transition-colors"
            title="New Folder"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-3 h-9 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Note
          </button>
        </div>

        <div className="flex-1 flex justify-end">
          <NotesFilter
            filterActive={filterActive}
            setFilterActive={setFilterActive}
            viewMode={viewMode}
            setViewMode={setViewMode}
            sortBy={sortBy}
            setSortBy={setSortBy}
          />
        </div>
      </div>

      <CreateNoteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={onNoteCreated}
        currentFolderId={currentFolderId}
        communityId={communityId}
      />

      <CreateFolderModal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        onCreated={onNoteCreated}
        parentFolderId={currentFolderId}
        communityId={communityId}
      />
    </>
  );
};
