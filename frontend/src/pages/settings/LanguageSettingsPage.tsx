import { useState, useEffect } from 'react';
import { Globe, CheckCircle } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';

const LANGUAGES = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
  { code: 'bn-BD', name: 'Bengali (Bangladesh)', flag: '🇧🇩' },
  { code: 'ar-SA', name: 'Arabic', flag: '🇸🇦' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳' },
  { code: 'de-DE', name: 'German', flag: '🇩🇪' },
  { code: 'es-ES', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr-FR', name: 'French', flag: '🇫🇷' },
  { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
  { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko-KR', name: 'Korean', flag: '🇰🇷' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', flag: '🇧🇷' },
  { code: 'ru-RU', name: 'Russian', flag: '🇷🇺' },
  { code: 'tr-TR', name: 'Turkish', flag: '🇹🇷' },
  { code: 'ur-PK', name: 'Urdu', flag: '🇵🇰' },
];

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Moscow',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Pacific/Auckland',
];

const DATE_FORMATS = [
  { id: 'MM/DD/YYYY', label: 'MM/DD/YYYY', example: '05/26/2026' },
  { id: 'DD/MM/YYYY', label: 'DD/MM/YYYY', example: '26/05/2026' },
  { id: 'YYYY-MM-DD', label: 'YYYY-MM-DD', example: '2026-05-26' },
  { id: 'DD MMM YYYY', label: 'DD MMM YYYY', example: '26 May 2026' },
];

const NUMBER_FORMATS = [
  { id: 'en-US', label: 'US Standard', example: '1,234.56' },
  { id: 'en-IN', label: 'Indian', example: '1,234.56' },
  { id: 'de-DE', label: 'European', example: '1.234,56' },
];

export const LanguageSettingsPage = () => {
  const [language, setLanguage] = useState('en-US');
  const [timezone, setTimezone] = useState('UTC');
  const [dateFormat, setDateFormat] = useState('MM/DD/YYYY');
  const [numberFormat, setNumberFormat] = useState('en-US');
  const [firstDayOfWeek, setFirstDayOfWeek] = useState('Monday');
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
          .select('language, timezone, date_format, number_format')
          .eq('user_id', user.id)
          .single();
        if (data) {
          setLanguage(data.language || 'en-US');
          setTimezone(data.timezone || 'UTC');
          setDateFormat(data.date_format || 'MM/DD/YYYY');
          setNumberFormat(data.number_format || 'en-US');
        }
      }
    };
    fetch();
  }, []);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await turso.from('user_preferences').upsert(
      { user_id: userId, language, timezone, date_format: dateFormat, number_format: numberFormat },
      { onConflict: 'user_id' }
    );
    setSaving(false);
    setShowSaved(true);
    setTimeout(() => setShowSaved(false), 2500);
  };

  const currentLang = LANGUAGES.find((l) => l.code === language);

  return (
    <SettingsPageLayout
      title="Language & Region"
      icon={<Globe className="w-5 h-5 text-teal-500" />}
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
              Display Language
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Choose the language for UniMind&apos;s interface
            </p>
            {currentLang && (
              <div className="mb-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/10 border border-primary/25">
                <span className="text-lg">{currentLang.flag}</span>
                <span className="text-xs font-semibold text-primary">{currentLang.name}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors border ${
                    language === lang.code
                      ? 'bg-primary/10 border-primary/40 text-primary'
                      : 'bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-base">{lang.flag}</span>
                  <span className="text-xs font-medium truncate">{lang.name}</span>
                  {language === lang.code && <CheckCircle className="w-3.5 h-3.5 ml-auto shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              First Day of Week
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Choose which day your planner calendar starts on
            </p>
            <div className="flex gap-2.5">
              {['Sunday', 'Monday', 'Saturday'].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setFirstDayOfWeek(day)}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-center text-xs font-semibold transition-colors ${
                    firstDayOfWeek === day
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-6">
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Timezone
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Used for scheduling and activity timestamps
            </p>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none cursor-pointer"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Date Format
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              How dates are displayed throughout the app
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {DATE_FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDateFormat(f.id)}
                  className={`py-3 px-3.5 rounded-xl border text-left transition-colors ${
                    dateFormat === f.id
                      ? 'border-primary bg-primary/12'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      dateFormat === f.id ? 'text-primary' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                    e.g. {f.example}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Number Format
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              How numbers and decimals are displayed
            </p>
            <div className="flex gap-2.5">
              {NUMBER_FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNumberFormat(f.id)}
                  className={`flex-1 py-3 px-3 rounded-xl border text-center transition-colors ${
                    numberFormat === f.id
                      ? 'border-primary bg-primary/12'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      numberFormat === f.id ? 'text-primary' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono tabular-nums">
                    {f.example}
                  </p>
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
            <CheckCircle className="w-4 h-4" /> Language settings saved!
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsPageLayout>
  );
};
