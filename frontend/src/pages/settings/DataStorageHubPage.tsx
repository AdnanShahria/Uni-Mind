import { motion } from 'framer-motion';
import { Database, HardDrive, Shield, ChevronRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

const dataGroups = [
  {
    label: 'Your Data',
    path: '/app/settings/data',
    icon: Database,
    accentColor: 'text-indigo-500',
    title: 'Data Management',
    desc: 'Export your posts, notes, and profile data — or reset your content.',
    badges: ['JSON Export', 'Reset Content'],
  },
  {
    label: 'Storage',
    path: '/app/settings/storage',
    icon: HardDrive,
    accentColor: 'text-cyan-500',
    title: 'Storage Usage',
    desc: 'Review what content is using space across posts, notes, and comments.',
    badges: ['10 GB Quota', 'Cleanup'],
  },
  {
    label: 'Privacy & Visibility',
    path: '/app/settings/privacy',
    icon: Shield,
    accentColor: 'text-emerald-500',
    title: 'Privacy',
    desc: 'Control who can view your profile, send messages, and discover you.',
    badges: ['Public', 'Connections', 'Private'],
  },
];

export const DataStorageHubPage = () => {
  return (
    <SettingsPageLayout
      title="Data & Storage"
      icon={<Database className="w-5 h-5 text-indigo-500" />}
    >
      <div className="max-w-2xl space-y-4">
        <p className="text-xs sm:text-sm text-[var(--text-muted)] px-1">
          Manage your data, monitor storage, and control your privacy settings.
        </p>

        {dataGroups.map((item, gi) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: gi * 0.05 }}
            >
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-2 px-1">
                {item.label}
              </p>
              <Link
                to={item.path}
                className="group flex items-center gap-4 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-5 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <Icon className={`w-5 h-5 ${item.accentColor}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)] font-outfit">
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                  <div className="flex gap-1.5 mt-2.5 flex-wrap">
                    {item.badges.map((b) => (
                      <StatusPill key={b} label={b} variant="neutral" />
                    ))}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </motion.div>
          );
        })}

        <div className="rounded-2xl bg-[var(--surface-1)] border border-amber-500/25 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4 text-amber-500" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Reset Zone</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Clear your content while keeping your account safe.
              </p>
            </div>
          </div>
          <Link
            to="/app/settings/data"
            className="px-3.5 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/25 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold transition-colors"
          >
            Manage
          </Link>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
