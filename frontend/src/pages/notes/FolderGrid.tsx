import { motion } from 'framer-motion';
import { FolderOpen } from 'lucide-react';
import { FolderType } from './types';
import { fadeIn } from './data';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';

interface FolderGridProps {
  folders: FolderType[];
  onFolderClick: (folderId: string) => void;
}

export const FolderGrid = ({ folders, onFolderClick }: FolderGridProps) => {
  return (
    <motion.div variants={fadeIn} className="mb-7">
      <h3 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3 px-1">
        Folders
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {folders.map((folder, i) => (
          <motion.div
            key={folder.id || folder.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: Math.min(i * 0.04, 0.2) }}
          >
            <TactileCard
              onClick={() => onFolderClick(folder.id)}
              className="px-3.5 sm:px-4 py-3.5 flex flex-row items-center gap-3"
            >
              <div className={`p-2 sm:p-2.5 rounded-xl bg-gradient-to-br ${folder.color} border ${folder.borderColor} shrink-0 text-[var(--text-primary)]`}>
                <FolderOpen className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                  {folder.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums truncate">
                  {folder.count} {folder.count === 1 ? 'item' : 'items'}
                </p>
              </div>
            </TactileCard>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
