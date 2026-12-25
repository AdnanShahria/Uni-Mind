import { useState, useEffect } from 'react';
import { Palette, CheckCircle, Monitor } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { turso } from '../../utils/tursoClient';
import { useTheme, AppTheme, ScrollbarStyle } from '../../contexts/ThemeContext';
import { LiquidToggle } from '../../components/libraries/bencho/LiquidToggle';

const THEMES = [
  {
    id: 'dark',
    name: 'Abyss Dark',
    desc: 'Default deep dark theme',
    preview: 'from-slate-900 to-slate-800',
    accent: 'bg-blue-500',
    tag: 'Default',
  },
  {
    id: 'midnight-ocean',
    name: 'Midnight Ocean',
    desc: 'Deep navy + electric cyan',
    preview: 'from-[#060c1f] to-[#0d1f3c]',
    accent: 'bg-cyan-400',
    tag: 'Premium',
  },
  {
    id: 'nebula-purple',
    name: 'Nebula Purple',
    desc: 'Dark violet + indigo accents',
    preview: 'from-[#0e0618] to-[#1a0b35]',
    accent: 'bg-purple-400',
    tag: 'Vibrant',
  },
  {
    id: 'matrix-scholar',
    name: 'Matrix Scholar',
    desc: 'True black + lime terminal',
    preview: 'from-[#000000] to-[#0a0f0a]',
    accent: 'bg-green-400',
    tag: 'Hacker',
  },
  {
    id: 'aurora-dark',
    name: 'Aurora Dark',
    desc: 'Charcoal + rose-to-purple',
    preview: 'from-[#0d0d14] to-[#130a1e]',
    accent: 'bg-pink-400',
    tag: 'Elegant',
  },
  {
    id: 'solar-scholar',
    name: 'Solar Scholar',
    desc: 'Warm charcoal + amber',
    preview: 'from-[#120c00] to-[#1e1500]',
    accent: 'bg-amber-400',
    tag: 'Warm',
  },
];

const ACCENT_COLORS = [
  { id: 'blue', label: 'Ocean', cls: 'bg-blue-500', ring: 'ring-blue-500' },
  { id: 'purple', label: 'Royal', cls: 'bg-purple-500', ring: 'ring-purple-500' },
  { id: 'teal', label: 'Teal', cls: 'bg-teal-500', ring: 'ring-teal-500' },
  { id: 'pink', label: 'Aurora', cls: 'bg-pink-500', ring: 'ring-pink-500' },
  { id: 'amber', label: 'Amber', cls: 'bg-amber-500', ring: 'ring-amber-500' },
  { id: 'emerald', label: 'Emerald', cls: 'bg-emerald-500', ring: 'ring-emerald-500' },
];

const FONT_SIZES = [
  { id: 'small', label: 'Small', example: 'text-xs' },
  { id: 'medium', label: 'Medium', example: 'text-sm' },
  { id: 'large', label: 'Large', example: 'text-base' },
];

const SCROLLBAR_STYLES = [
  { id: 'default', label: 'Standard', desc: 'Native browser feel' },
  { id: 'minimal', label: 'Minimal', desc: 'Thin & unobtrusive' },
  { id: 'green', label: 'Green Glow', desc: 'Emerald scrollbar' },
  { id: 'hidden', label: 'Hidden', desc: 'No visible bar' },
];

export const AppearanceSettingsPage = () => {
  const {
    theme: globalTheme,
    setTheme: setGlobalTheme,
    accentColor: globalAccent,
    setAccentColor: setGlobalAccent,
    fontSize: globalFont,
    setFontSize: setGlobalFont,
    scrollbarStyle: globalScrollbar,
    setScrollbarStyle: setGlobalScrollbar,
    compactMode: globalCompact,
    setCompactMode: setGlobalCompact,
  } = useTheme();

  const [localTheme, setLocalTheme] = useState<AppTheme>(globalTheme);
  const [fontSize, setFontSizeLocal] = useState<any>(globalFont);
  const [accentColor, setAccentColorLocal] = useState<any>(globalAccent);
  const [scrollbarStyle, setScrollbarStyleLocal] = useState<ScrollbarStyle>(globalScrollbar);
  const [compactMode, setCompactModeLocal] = useState<boolean>(globalCompact);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [animationIntensity, setAnimationIntensity] = useState('full');
  const [showSavedMsg, setShowSavedMsg] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetch = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data } = await turso
          .from('user_preferences')
          .select('theme, font_size, accent_color, compact_mode, sidebar_collapsed')
          .eq('user_id', user.id)
          .single();
        if (data) {
          if (data.theme) {
            setLocalTheme(data.theme as AppTheme);
            setGlobalTheme(data.theme as AppTheme);
          }
          if (data.font_size) {
            setFontSizeLocal(data.font_size);
            setGlobalFont(data.font_size as any);
          }
          if (data.accent_color) {
            setAccentColorLocal(data.accent_color);
            setGlobalAccent(data.accent_color as any);
          }
          if (data.compact_mode !== null) {
            setCompactModeLocal(data.compact_mode);
            setGlobalCompact(data.compact_mode);
          }
          setSidebarCollapsed(data.sidebar_collapsed ?? false);
        }
      }
    };
    fetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (updates: Record<string, any>) => {
    if (!userId) return;
    if (updates.theme !== undefined) {
      setLocalTheme(updates.theme);
      setGlobalTheme(updates.theme);
    }
    if (updates.font_size !== undefined) {
      setFontSizeLocal(updates.font_size);
      setGlobalFont(updates.font_size);
    }
    if (updates.accent_color !== undefined) {
      setAccentColorLocal(updates.accent_color);
      setGlobalAccent(updates.accent_color);
    }
    if (updates.scrollbar_style !== undefined) {
      setScrollbarStyleLocal(updates.scrollbar_style);
      setGlobalScrollbar(updates.scrollbar_style);
      delete updates.scrollbar_style;
    }
    if (updates.compact_mode !== undefined) {
      setCompactModeLocal(updates.compact_mode);
      setGlobalCompact(updates.compact_mode);
    }
    if (updates.sidebar_collapsed !== undefined) setSidebarCollapsed(updates.sidebar_collapsed);

    await turso.from('user_preferences').upsert({ user_id: userId, ...updates }, { onConflict: 'user_id' });
    setShowSavedMsg(true);
    setTimeout(() => setShowSavedMsg(false), 2500);
  };

  const activeTheme = THEMES.find((t) => t.id === localTheme) || THEMES[0];

  return (
    <SettingsPageLayout title="Appearance" icon={<Palette className="w-5 h-5 text-purple-500" />}>
      <div className="flex flex-col lg:flex-row gap-6 items-start w-full">
        <div className="flex-1 w-full flex flex-col gap-6">
          {/* Theme Selector */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-primary" /> Theme
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Choose the visual palette of UniMind
            </p>
            <div className="grid grid-cols-2 gap-3">
              {THEMES.map((t) => {
                const selected = localTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSave({ theme: t.id })}
                    className={`relative rounded-xl border-2 overflow-hidden transition-all text-left ${
                      selected
                        ? 'border-primary'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className={`h-10 bg-gradient-to-r ${t.preview} flex items-center px-3 gap-1.5`}>
                      <span className={`w-2 h-2 rounded-full ${t.accent}`} />
                      <span className="w-6 h-1 rounded-full bg-white/25" />
                      <span className="w-10 h-1 rounded-full bg-white/15" />
                    </div>
                    <div className="p-3 bg-[var(--surface-2)]">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {t.name}
                        </p>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--surface-1)] text-[var(--text-muted)] border border-[var(--border-subtle)] font-medium">
                          {t.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug truncate">
                        {t.desc}
                      </p>
                    </div>
                    {selected && (
                      <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                        <CheckCircle className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Font Size
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Adjust text scale across the workspace
            </p>
            <div className="flex gap-2.5">
              {FONT_SIZES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSave({ font_size: f.id })}
                  className={`flex-1 py-2.5 rounded-xl border transition-colors ${
                    fontSize === f.id
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className={`font-semibold ${f.example}`}>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Layout Preferences */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Layout Preferences
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Customize interface spacing and sidebar behavior
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Compact Mode</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Reduce padding and spacing for higher density
                  </p>
                </div>
                <LiquidToggle
                  checked={compactMode}
                  onChange={(val) => handleSave({ compact_mode: val })}
                  ariaLabel="Toggle compact mode"
                />
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Collapsed Sidebar</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Start with the navigation sidebar collapsed
                  </p>
                </div>
                <LiquidToggle
                  checked={sidebarCollapsed}
                  onChange={(val) => handleSave({ sidebar_collapsed: val })}
                  ariaLabel="Toggle collapsed sidebar"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-6">
          {/* Accent Color */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Accent Color
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Personalize buttons, links, and active indicators
            </p>
            <div className="flex flex-wrap gap-4">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSave({ accent_color: c.id })}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div
                    className={`w-8 h-8 rounded-full ${c.cls} transition-transform ${
                      accentColor === c.id
                        ? `ring-2 ring-offset-2 ring-offset-[var(--surface-1)] ${c.ring} scale-110`
                        : 'hover:scale-105'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-medium ${
                      accentColor === c.id
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {c.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Animation Intensity */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Animation Intensity
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Control transition speed and motion amplitude
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'full', label: 'Full', desc: 'Fluid & dynamic' },
                { id: 'reduced', label: 'Reduced', desc: 'Minimal motion' },
                { id: 'none', label: 'None', desc: 'Instant' },
              ].map((anim) => (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => setAnimationIntensity(anim.id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    animationIntensity === anim.id
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="block font-semibold text-xs mb-0.5">{anim.label}</span>
                  <span className="block text-[10px] opacity-80 leading-tight">{anim.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scrollbar Style */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Scrollbar Style
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins mb-4">
              Customize scrollbar appearance inside scrollable panes
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SCROLLBAR_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSave({ scrollbar_style: s.id })}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    scrollbarStyle === s.id
                      ? 'border-primary bg-primary/12 text-primary'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="block font-semibold text-xs mb-0.5">{s.label}</span>
                  <span className="block text-[10px] opacity-80 leading-tight">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] font-outfit mb-3">
              Preview
            </h3>
            <div
              className={`rounded-xl bg-gradient-to-br ${activeTheme.preview} p-4 border border-white/10`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-8 h-8 rounded-full ${activeTheme.accent}`} />
                <div>
                  <div className="h-2.5 w-24 bg-white/30 rounded-full" />
                  <div className="h-2 w-16 bg-white/15 rounded-full mt-1" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="h-2 w-full bg-white/15 rounded-full" />
                <div className="h-2 w-4/5 bg-white/10 rounded-full" />
                <div className="h-2 w-3/5 bg-white/10 rounded-full" />
              </div>
              <div className="flex gap-2 mt-3">
                <div className={`h-6 w-16 rounded-lg ${activeTheme.accent} opacity-90`} />
                <div className="h-6 w-16 rounded-lg bg-white/15" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showSavedMsg && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed bottom-8 right-8 z-50 bg-[var(--surface-1)] text-emerald-600 dark:text-emerald-400 px-4 py-2.5 rounded-xl text-xs font-semibold font-poppins flex items-center gap-2 border border-emerald-500/30 shadow-lg"
          >
            <CheckCircle className="w-4 h-4" /> Appearance saved!
          </motion.div>
        )}
      </AnimatePresence>
    </SettingsPageLayout>
  );
};
