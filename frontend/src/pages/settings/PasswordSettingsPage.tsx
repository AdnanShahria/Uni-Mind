import { useState } from 'react';
import { Lock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { authHeaders } from '../../utils/aiClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';

export const PasswordSettingsPage = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    msg: string;
  } | null>(null);

  const handleUpdatePassword = async () => {
    setPasswordStatus(null);
    if (!currentPassword) {
      setPasswordStatus({ type: 'error', msg: 'Please enter your current password.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', msg: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({ type: 'error', msg: 'New password must be at least 6 characters.' });
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch('/auth/change-password', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        setPasswordStatus({ type: 'error', msg: json.error || 'Failed to update password.' });
      } else {
        setPasswordStatus({
          type: 'success',
          msg: json.message || 'Password updated successfully.',
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setPasswordStatus({
        type: 'error',
        msg: err.message || 'Network error while updating password.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SettingsPageLayout
      title="Password & Security"
      icon={<Lock className="w-5 h-5 text-emerald-500" />}
    >
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7 max-w-2xl">
        <div className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Change Password
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins">
              Use a strong, unique password to keep your account secure.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>

          {passwordStatus && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                passwordStatus.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25'
              }`}
            >
              {passwordStatus.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {passwordStatus.msg}
            </div>
          )}

          <button
            type="button"
            onClick={handleUpdatePassword}
            disabled={isUpdating}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
            {isUpdating ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
