import { ChevronRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';

export interface BreadcrumbItem {
  id: string | null;
  name: string;
}

interface FolderBreadcrumbsProps {
  items: BreadcrumbItem[];
  onNavigate: (id: string | null) => void;
}

export const FolderBreadcrumbs = ({ items, onNavigate }: FolderBreadcrumbsProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
    >
      <button
        type="button"
        onClick={() => onNavigate(null)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
      >
        <Home className="w-3.5 h-3.5 shrink-0" />
        <span className="text-xs font-medium hidden sm:inline">Home</span>
      </button>

      {items.map((item, idx) => (
        <div key={item.id} className="flex items-center gap-1.5 shrink-0">
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          <button
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`px-2.5 py-1.5 rounded-lg border transition-colors text-xs font-medium ${
              idx === items.length - 1
                ? 'bg-primary/12 border-primary/30 text-primary font-semibold'
                : 'bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.name}
          </button>
        </div>
      ))}
    </motion.div>
  );
};
