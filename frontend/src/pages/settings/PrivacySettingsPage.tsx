import { useState, useEffect } from 'react';
import { Shield, CheckCircle, Eye, MessageSquare, Search, Share2 } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { LiquidToggle } from '../../components/libraries/bencho/LiquidToggle';

interface PrivacyPrefs {
  profile_visibility: string;
  show_online_status: boolean;
  allow_dms: string;
  search_indexing: boolean;
  data_sharing_research: boolean;
}

export const PrivacySettingsPage = () => {
  const [prefs, setPrefs] = useState<PrivacyPrefs>({
    profile_visibility: 'public',
    show_online_status: true,
    allow_dms: 'everyone',
    search_indexing: true,
    data_sharing_research: false,
  });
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
            'profile_visibility, show_online_status, allow_dms, search_indexing, data_sharing_research'
          )
          .eq('user_id', user.id)
          .single();
        if (data) setPrefs((prev) => ({ ...prev, ...data }));
      }
    };
    fetch();
  }, []);

  const update = (key: keyof PrivacyPrefs, val: any) => {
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

  const visibilityOptions = [
    { id: 'public', label: 'Public', desc: 'Anyone on UniMind can view your profile' },
    { id: 'connections', label: 'Connections Only', desc: 'Only people you follow can view your profile' },
    { id: 'private', label: 'Private', desc: 'Only you can view your profile' },
  ];

  const dmOptions = [
    { id: 'everyone', label: 'Everyone' },
    { id: 'connections', label: 'Connections' },
    { id: 'nobody', label: 'Nobody' },
  ];

  return (
    <SettingsPageLayout
      title="Privacy & Security"
      icon={<Shield className="w-5 h-5 text-emerald-500" />}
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
          {saving ? 'Saving...' : 'Save Privacy'}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start w-full">
        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-500" /> Profile Visibility
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
            Control who can see your profile, posts, and academic data
          </p>
          <div className="space-y-2">
            {visibilityOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('profile_visibility', opt.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
                  prefs.profile_visibility === opt.id
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{opt.label}</p>
                  <p className="text-xs text-[var(--text-muted)]">{opt.desc}</p>
                </div>
                {prefs.profile_visibility === opt.id && (
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-500" /> Direct Messages
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
            Choose who can send you direct messages
          </p>
          <div className="flex gap-2">
            {dmOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('allow_dms', opt.id)}
                className={`flex-1 py-2.5 rounded-xl border text-center text-xs font-semibold transition-colors ${
                  prefs.allow_dms === opt.id
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-500" /> Discovery &amp; Presence
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
            Control how others discover you and see your activity
          </p>
          <div className="divide-y divide-[var(--border-subtle)]">
            {[
              {
                key: 'show_online_status' as keyof PrivacyPrefs,
                label: 'Show Online Status',
                desc: 'Let others see when you are active',
              },
              {
                key: 'search_indexing' as keyof PrivacyPrefs,
                label: 'Search & Discovery',
                desc: 'Allow your profile to appear in search results',
              },
            ].map((opt) => (
              <div key={opt.key} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{opt.label}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{opt.desc}</p>
                </div>
                <LiquidToggle
                  checked={Boolean(prefs[opt.key])}
                  onChange={(val) => update(opt.key, val)}
                  ariaLabel={opt.label}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--surface-1)] border border-primary/25 p-6">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
                Academic Research Contribution
              </p>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-4">
                Opt in to share anonymized usage patterns to help improve UniMind and support
                research on student collaboration tools.
              </p>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-primary font-medium">
                  Anonymous &amp; voluntary
                </span>
                <LiquidToggle
                  checked={prefs.data_sharing_research}
                  onChange={(val) => update('data_sharing_research', val)}
                  ariaLabel="Share anonymized research data"
                />
              </div>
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
            <CheckCircle className="w-4 h-4" /> Privacy settings saved!
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsPageLayout>
  );
};
