import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { ReactNode, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTopBarContext } from '../../contexts/TopBarContext';

interface SettingsPageLayoutProps {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  headerAction?: ReactNode;
}

export const SettingsPageLayout = ({
  title,
  icon,
  children,
  headerAction,
}: SettingsPageLayoutProps) => {
  const { setLeftContent } = useTopBarContext();

  useEffect(() => {
    setLeftContent(
      <div className="flex items-center justify-between gap-3 w-full pr-2 sm:pr-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/app/settings"
            aria-label="Back to Settings"
            className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center hover:border-[var(--border-strong)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-lg sm:text-xl font-semibold font-outfit text-[var(--text-primary)] tracking-tight flex items-center gap-2 truncate">
            {icon}
            <span className="truncate">{title}</span>
          </h1>
        </div>
        {headerAction && <div className="flex items-center shrink-0">{headerAction}</div>}
      </div>
    );
    return () => setLeftContent(null);
  }, [title, icon, headerAction, setLeftContent]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto flex flex-col min-h-full w-full"
    >
      <div className="flex flex-col gap-6 pb-12">{children}</div>
    </motion.div>
  );
};
