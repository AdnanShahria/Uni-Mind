import { motion } from 'framer-motion';
import { Sparkles, BookOpen, Zap, Users, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SpotlightBentoCard } from '../../components/libraries/obsidian/SpotlightBentoCard';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';
import { EmptyState } from '../../components/base/EmptyState';

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const iconMap: Record<string, any> = {
  BookOpen,
  Zap,
  Users,
};

export const AISuggestions = ({ suggestions }: { suggestions: any[] }) => {
  const navigate = useNavigate();

  return (
    <motion.div variants={fadeIn}>
      <SpotlightBentoCard>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-poppins flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI Suggestions
          </h3>
          <StatusPill label="Smart" variant="primary" dot />
        </div>

        <div className="p-3 space-y-2">
          {suggestions.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-5 h-5" />}
              title="All caught up"
              description="New personalized study recommendations will appear here as you upload notes and tasks."
            />
          ) : (
            suggestions.map((item, i) => {
              const Icon = iconMap[item.icon] || Sparkles;
              return (
                <motion.button
                  key={item.id || i}
                  type="button"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.25 }}
                  onClick={() => navigate(item.path)}
                  className="w-full text-left p-3 rounded-xl bg-[var(--surface-2)]/70 hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] hover:border-primary/30 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group/item flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-semibold text-[var(--text-primary)] font-poppins leading-snug truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] font-poppins mt-0.5 leading-tight truncate">
                        {item.reason}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/10 group-hover/item:bg-primary group-hover/item:text-white px-2.5 py-1.5 rounded-lg transition-colors font-poppins border border-primary/20">
                    <span className="hidden sm:inline">{item.action}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </motion.button>
              );
            })
          )}
        </div>
      </SpotlightBentoCard>
    </motion.div>
  );
};
