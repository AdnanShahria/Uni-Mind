import { motion } from 'framer-motion';
import {
  Palette,
  Bell,
  Globe,
  Monitor,
  ChevronRight,
  Sun,
  Accessibility,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { StatusPill } from '../../components/libraries/transitions/StatusPill';

const preferenceGroups = [
  {
    label: 'Display',
    path: '/app/settings/appearance',
    icon: Palette,
    accentColor: 'text-purple-500',
    title: 'Appearance',
    desc: 'Theme, font size, accent color, and display density',
    badges: ['Themes', 'Font Size'],
  },
  {
    label: 'Alerts & Communication',
    path: '/app/settings/notifications',
    icon: Bell,
    accentColor: 'text-rose-500',
    title: 'Notifications',
    desc: 'Push alerts, email digests, quiet hours, and sounds',
    badges: ['Push', 'Email', 'Quiet Hours'],
  },
  {
    label: 'Localization',
    path: '/app/settings/language',
    icon: Globe,
    accentColor: 'text-teal-500',
    title: 'Language & Region',
    desc: 'Display language, timezone, date and number formats',
    badges: ['Language', 'Timezone'],
  },
  {
    label: 'Accessibility',
    path: '/app/settings/accessibility',
    icon: Monitor,
    accentColor: 'text-orange-500',
    title: 'Accessibility',
    desc: 'Screen reader support, reduced motion, and contrast',
    badges: ['Motion', 'Contrast', 'Shortcuts'],
  },
];

export const PreferencesHubPage = () => {
  return (
    <SettingsPageLayout title="Preferences" icon={<Sun className="w-5 h-5 text-amber-500" />}>
      <div className="max-w-2xl space-y-4">
        <p className="text-xs sm:text-sm text-[var(--text-muted)] px-1">
          Customize how UniMind looks, sounds, and behaves for you.
        </p>

        {preferenceGroups.map((item, gi) => {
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
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{item.desc}</p>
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

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
            <Accessibility className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">Accessibility First</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
              UniMind works seamlessly with screen readers and keyboard-only navigation.
            </p>
          </div>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
