import { useState, useEffect } from 'react';
import { Mail, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { turso } from '../../utils/tursoClient';
import { authHeaders } from '../../utils/aiClient';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';

export const EmailSettingsPage = () => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(
    null
  );

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      setCurrentUser(user);
    };
    fetchUser();
  }, []);

  const handleUpdateEmail = async () => {
    setEmailStatus(null);
    const trimmed = newEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setEmailStatus({ type: 'error', msg: 'Please enter a valid email address.' });
      return;
    }
    if (!password) {
      setEmailStatus({ type: 'error', msg: 'Please confirm with your current password.' });
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch('/auth/change-email', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ newEmail: trimmed, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        setEmailStatus({ type: 'error', msg: json.error || 'Failed to update email address.' });
      } else {
        if (json.token) {
          localStorage.setItem('unimind_token', json.token);
        }
        const storedRaw = localStorage.getItem('unimind_user');
        const stored = storedRaw ? JSON.parse(storedRaw) : {};
        const nextUser = json.user ? { ...stored, ...json.user } : { ...stored, email: trimmed };
        localStorage.setItem('unimind_user', JSON.stringify(nextUser));

        setCurrentUser((prev: any) => ({ ...(prev || {}), email: nextUser.email || trimmed }));
        setEmailStatus({
          type: 'success',
          msg: json.message || 'Email address updated successfully.',
        });
        setNewEmail('');
        setPassword('');
      }
    } catch (err: any) {
      setEmailStatus({ type: 'error', msg: err.message || 'Network error while updating email.' });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SettingsPageLayout title="Email Settings" icon={<Mail className="w-5 h-5 text-cyan-500" />}>
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7 max-w-2xl">
        <div className="space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Email Address
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-poppins">
              Manage the email address associated with your account.
            </p>
          </div>

          <div className="p-4 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl">
            <p className="text-[11px] font-medium text-[var(--text-muted)] mb-1">Current Email</p>
            <p className="text-sm text-[var(--text-primary)] font-medium">
              {currentUser?.email || 'N/A'}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              New Email Address
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Enter new email"
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Confirm with your current password"
              className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/50 rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
            />
          </div>

          {emailStatus && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                emailStatus.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25'
              }`}
            >
              {emailStatus.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {emailStatus.msg}
            </div>
          )}

          <button
            type="button"
            onClick={handleUpdateEmail}
            disabled={isUpdating}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
            {isUpdating ? 'Updating...' : 'Update Email'}
          </button>
        </div>
      </div>
    </SettingsPageLayout>
  );
};
