import { useState, useEffect } from 'react';
import { Monitor, CheckCircle, Eye, Zap, Keyboard } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { LiquidToggle } from '../../components/libraries/bencho/LiquidToggle';

interface A11yPrefs {
  reduce_motion: boolean;
  high_contrast: boolean;
  screen_reader_hints: boolean;
}

export const AccessibilitySettingsPage = () => {
  const [prefs, setPrefs] = useState<A11yPrefs>({
    reduce_motion: false,
    high_contrast: false,
    screen_reader_hints: false,
  });
  const [colorFilter, setColorFilter] = useState('none');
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
          .select('reduce_motion, high_contrast, screen_reader_hints')
          .eq('user_id', user.id)
          .single();
        if (data) {
          setPrefs({
            reduce_motion: data.reduce_motion ?? false,
            high_contrast: data.high_contrast ?? false,
            screen_reader_hints: data.screen_reader_hints ?? false,
          });
        }
      }
    };
    fetch();
  }, []);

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

  const settings = [
    {
      key: 'reduce_motion' as keyof A11yPrefs,
      label: 'Reduce Motion',
      desc: 'Minimize animations and transitions throughout the app.',
      icon: Zap,
      iconColor: 'text-orange-500',
    },
    {
      key: 'high_contrast' as keyof A11yPrefs,
      label: 'High Contrast Mode',
      desc: 'Increase color contrast between text and backgrounds for readability.',
      icon: Eye,
      iconColor: 'text-amber-500',
    },
    {
      key: 'screen_reader_hints' as keyof A11yPrefs,
      label: 'Screen Reader Hints',
      desc: 'Enhanced ARIA labels and focus rings for assistive technology.',
      icon: Monitor,
      iconColor: 'text-primary',
    },
  ];

  return (
    <SettingsPageLayout
      title="Accessibility"
      icon={<Monitor className="w-5 h-5 text-orange-500" />}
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
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      }
    >
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
        <div className="flex-1 w-full flex flex-col gap-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Display &amp; Motion
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Adjust visual and motion settings for a comfortable experience
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              {settings.map((s) => (
                <div key={s.key} className="flex items-start gap-3.5 py-4">
                  <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-0.5">
                    <s.icon className={`w-4 h-4 ${s.iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{s.label}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                  <LiquidToggle
                    checked={prefs[s.key]}
                    onChange={(val) => setPrefs((p) => ({ ...p, [s.key]: val }))}
                    ariaLabel={s.label}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4">
            <p className="text-xs text-[var(--text-secondary)] font-poppins leading-relaxed">
              <span className="font-semibold text-[var(--text-primary)]">Tip:</span> If you use
              Windows Narrator or macOS VoiceOver, enabling Screen Reader Hints improves keyboard
              navigation and landmark announcements.
            </p>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-primary" /> Keyboard Shortcuts
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Quick-access shortcuts available throughout UniMind
            </p>
            <div className="space-y-2">
              {[
                { keys: ['Ctrl', 'K'], action: 'Open command palette' },
                { keys: ['Ctrl', '/'], action: 'Toggle sidebar' },
                { keys: ['Ctrl', 'N'], action: 'New note' },
                { keys: ['Esc'], action: 'Close modal / panel' },
                { keys: ['?'], action: 'Show keyboard shortcuts' },
                { keys: ['G', 'H'], action: 'Go to Dashboard' },
              ].map((shortcut, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)]"
                >
                  <span className="text-xs text-[var(--text-secondary)]">{shortcut.action}</span>
                  <div className="flex items-center gap-1">
                    {shortcut.keys.map((k, ki) => (
                      <kbd
                        key={ki}
                        className="px-1.5 py-0.5 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded text-[10px] text-[var(--text-primary)] font-mono font-semibold"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" /> Color Blindness Filters
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Apply color correction for visual accessibility
            </p>
            <div className="space-y-2">
              {[
                { id: 'none', label: 'Default', desc: 'No color filter' },
                { id: 'protanopia', label: 'Protanopia', desc: 'Red-blind correction' },
                { id: 'deuteranopia', label: 'Deuteranopia', desc: 'Green-blind correction' },
                { id: 'tritanopia', label: 'Tritanopia', desc: 'Blue-blind correction' },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setColorFilter(filter.id)}
                  className={`w-full p-3 rounded-xl border flex items-center justify-between transition-colors text-left ${
                    colorFilter === filter.id
                      ? 'border-primary bg-primary/10'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div>
                    <span
                      className={`block font-semibold text-xs ${
                        colorFilter === filter.id
                          ? 'text-primary'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {filter.label}
                    </span>
                    <span className="block text-[11px] text-[var(--text-muted)] mt-0.5">
                      {filter.desc}
                    </span>
                  </div>
                  {colorFilter === filter.id && (
                    <CheckCircle className="w-4 h-4 text-primary shrink-0" />
                  )}
                </button>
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
            <CheckCircle className="w-4 h-4" /> Accessibility settings saved!
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsPageLayout>
  );
};
