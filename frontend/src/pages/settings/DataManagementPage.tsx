import { useState } from 'react';
import {
  Database,
  Download,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { authHeaders } from '../../utils/aiClient';
import { motion, AnimatePresence } from 'framer-motion';

export const DataManagementPage = () => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    setExportError('');
    setExportSuccess(false);
    try {
      const res = await fetch('/api/account/export', {
        method: 'GET',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || `Export failed (${res.status})`);
      }
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `unimind-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (err: any) {
      setExportError(err.message || 'Failed to export account data.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleReset = async () => {
    if (confirmText !== 'RESET') {
      setResetError('Please type RESET to confirm.');
      return;
    }
    setIsResetting(true);
    setResetError('');

    try {
      const res = await fetch('/api/account/reset', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ confirm: 'RESET' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        throw new Error(json.error || `Reset failed (${res.status})`);
      }
      setConfirmText('');
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 5000);
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset account content.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <SettingsPageLayout
      title="Data Management"
      icon={<Database className="w-5 h-5 text-indigo-500" />}
    >
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7 max-w-2xl space-y-8">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)] font-outfit mb-1">
            Export Academic Data
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4 leading-relaxed">
            Download a complete copy of your profile, notes, flashcards, tasks, posts, and study
            sessions as a JSON file.
          </p>
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : exportSuccess ? (
              <CheckCircle className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isExporting
              ? 'Preparing Download...'
              : exportSuccess
              ? 'JSON Downloaded'
              : 'Download Data Export'}
          </button>
          {exportError && (
            <p className="mt-3 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {exportError}
            </p>
          )}
        </div>

        <div className="pt-8 border-t border-[var(--border-subtle)]">
          <h3 className="text-base font-semibold text-amber-600 dark:text-amber-400 font-outfit flex items-center gap-2 mb-1.5">
            <AlertTriangle className="w-4 h-4" />
            Reset Account Content
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mb-1 leading-relaxed">
            This permanently erases your posts, notes, flashcards, tasks, and comments while keeping
            your account, profile, and login intact.
          </p>
          <p className="text-xs text-[var(--text-muted)] mb-4">You will remain signed in.</p>

          <div className="p-5 rounded-xl bg-[var(--surface-2)] border border-amber-500/25 max-w-sm">
            <p className="text-xs text-[var(--text-primary)] mb-2 font-medium">
              To confirm, type{' '}
              <span className="font-bold text-amber-600 dark:text-amber-400">RESET</span> below:
            </p>
            <input
              type="text"
              value={confirmText}
              autoComplete="new-password"
              onChange={(e) => {
                setConfirmText(e.target.value);
                setResetError('');
              }}
              placeholder="RESET"
              className="w-full bg-[var(--surface-1)] border border-amber-500/35 rounded-lg px-4 py-2.5 text-sm text-[var(--text-primary)] font-mono text-center tracking-widest outline-none focus:border-amber-500 transition-colors mb-3"
            />
            {resetError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mb-3 text-center">
                {resetError}
              </p>
            )}

            <button
              type="button"
              onClick={handleReset}
              disabled={confirmText !== 'RESET' || isResetting}
              className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {isResetting ? (
                <>
                  <span className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
                  Resetting...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Reset My Content
                </>
              )}
            </button>
          </div>

          <AnimatePresence>
            {resetSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mt-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold max-w-sm"
              >
                <CheckCircle className="w-4 h-4 shrink-0" />
                Account content reset successfully. Your profile is safe.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
