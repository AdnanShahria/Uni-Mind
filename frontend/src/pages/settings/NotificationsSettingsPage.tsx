import { useState, useEffect } from 'react';
import { Bell, CheckCircle, Moon, Volume2, VolumeX } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { LiquidToggle } from '../../components/libraries/bencho/LiquidToggle';

interface Prefs {
  push_notifs: boolean;
  email_notifs: boolean;
  notif_sound: boolean;
  notif_likes: boolean;
  notif_comments: boolean;
  notif_messages: boolean;
  notif_community: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
}

const defaultPrefs: Prefs = {
  push_notifs: true,
  email_notifs: true,
  notif_sound: true,
  notif_likes: true,
  notif_comments: true,
  notif_messages: true,
  notif_community: true,
  quiet_hours_start: '22:00',
  quiet_hours_end: '08:00',
};

export const NotificationsSettingsPage = () => {
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [userId, setUserId] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data } = await turso
          .from('user_preferences')
          .select(
            'push_notifs, email_notifs, notif_sound, notif_likes, notif_comments, notif_messages, notif_community, quiet_hours_start, quiet_hours_end'
          )
          .eq('user_id', user.id)
          .single();
        if (data) {
          setPrefs({ ...defaultPrefs, ...data });
        }
      }
    };
    fetch();
  }, []);

  const update = (key: keyof Prefs, val: any) => {
    setPrefs((p) => ({ ...p, [key]: val }));
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await turso
      .from('user_preferences')
      .upsert({ user_id: userId, ...prefs }, { onConflict: 'user_id' });
    setSaving(false);
    setShowSaved(true);
    setTimeout(() => setShowSaved(false), 2500);
  };

  const notifCategories = [
    { key: 'notif_likes' as keyof Prefs, label: 'Likes', desc: 'When someone likes your posts' },
    {
      key: 'notif_comments' as keyof Prefs,
      label: 'Comments',
      desc: 'When someone comments on your posts',
    },
    {
      key: 'notif_messages' as keyof Prefs,
      label: 'Direct Messages',
      desc: 'When you receive a new message',
    },
    {
      key: 'notif_community' as keyof Prefs,
      label: 'Community Updates',
      desc: 'Activity in your communities',
    },
  ];

  return (
    <SettingsPageLayout
      title="Notifications"
      icon={<Bell className="w-5 h-5 text-rose-500" />}
      headerAction={
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold font-poppins transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          {saving ? (
            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <CheckCircle className="w-3.5 h-3.5" />
          )}
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      }
    >
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
        <div className="flex-1 w-full flex flex-col gap-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Global Notifications
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Master switches for all notification channels
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              {[
                {
                  key: 'push_notifs' as keyof Prefs,
                  label: 'Push Notifications',
                  desc: 'In-app and browser push alerts',
                  icon: Bell,
                },
                {
                  key: 'email_notifs' as keyof Prefs,
                  label: 'Email Digests',
                  desc: 'Daily summary emails to your inbox',
                  icon: Bell,
                },
                {
                  key: 'notif_sound' as keyof Prefs,
                  label: 'Notification Sound',
                  desc: 'Play a subtle chime for new alerts',
                  icon: prefs.notif_sound ? Volume2 : VolumeX,
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {item.label}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{item.desc}</p>
                    </div>
                  </div>
                  <LiquidToggle
                    checked={Boolean(prefs[item.key])}
                    onChange={(val) => update(item.key, val)}
                    ariaLabel={item.label}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
              <Moon className="w-4 h-4 text-primary" /> Quiet Hours
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Pause all notifications during scheduled focus or sleep hours
            </p>
            <div className="flex items-center gap-4 flex-wrap">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold block mb-1.5">
                  From
                </label>
                <input
                  type="time"
                  value={prefs.quiet_hours_start}
                  onChange={(e) => update('quiet_hours_start', e.target.value)}
                  className="bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2 text-sm text-[var(--text-primary)] outline-none transition-colors tabular-nums"
                />
              </div>
              <span className="text-xs text-[var(--text-muted)] mt-5">to</span>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold block mb-1.5">
                  Until
                </label>
                <input
                  type="time"
                  value={prefs.quiet_hours_end}
                  onChange={(e) => update('quiet_hours_end', e.target.value)}
                  className="bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-3.5 py-2 text-sm text-[var(--text-primary)] outline-none transition-colors tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Notification Categories
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Control which activities trigger alerts
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              {notifCategories.map((cat) => (
                <div
                  key={cat.key}
                  className={`flex items-center justify-between gap-4 py-3.5 ${
                    !prefs.push_notifs ? 'opacity-50' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{cat.label}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{cat.desc}</p>
                  </div>
                  <LiquidToggle
                    checked={Boolean(prefs[cat.key])}
                    disabled={!prefs.push_notifs}
                    onChange={(val) => update(cat.key, val)}
                    ariaLabel={cat.label}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showSaved && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed bottom-8 right-8 z-50 bg-[var(--surface-1)] text-emerald-600 dark:text-emerald-400 px-4 py-2.5 rounded-xl text-xs font-semibold font-poppins flex items-center gap-2 border border-emerald-500/30 shadow-lg"
          >
            <CheckCircle className="w-4 h-4" /> Notification preferences saved!
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsPageLayout>
  );
};
