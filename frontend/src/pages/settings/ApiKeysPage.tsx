import { useState, useEffect } from 'react';
import { Key, Copy, Trash2 } from 'lucide-react';
import { SettingsPageLayout } from '../../components/settings/SettingsPageLayout';
import { turso } from '../../utils/tursoClient';
import { ConfirmModal } from '../../components/ConfirmModal';
import { EmptyState } from '../../components/base/EmptyState';
import toast from 'react-hot-toast';

export const ApiKeysPage = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<
    { id: string; name: string; key_value: string; created_at: string }[]
  >([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deleteKeyId, setDeleteKeyId] = useState<string | null>(null);

  useEffect(() => {
    const fetchKeys = async () => {
      const {
        data: { user },
      } = await turso.auth.getUser();
      if (user) {
        setUserId(user.id);
        const { data } = await turso
          .from('api_keys')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (data) setApiKeys(data);
      }
    };
    fetchKeys();
  }, []);

  const generateApiKey = async () => {
    if (!userId || isGenerating) return;
    setIsGenerating(true);

    const newKeyValue =
      'unm_' +
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
    const { data, error } = await turso
      .from('api_keys')
      .insert({
        user_id: userId,
        name: 'New API Key',
        key_value: newKeyValue,
      })
      .select()
      .single();

    if (data && !error) {
      setApiKeys([data, ...apiKeys]);
      toast.success('API Key generated!');
    } else {
      toast.error('Failed to generate API Key');
    }
    setIsGenerating(false);
  };

  const confirmDeleteApiKey = async () => {
    if (!deleteKeyId) return;
    const { error } = await turso.from('api_keys').delete().eq('id', deleteKeyId);
    if (!error) {
      setApiKeys(apiKeys.filter((k) => k.id !== deleteKeyId));
      toast.success('API Key deleted!');
    } else {
      toast.error('Failed to delete API Key');
    }
    setDeleteKeyId(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  return (
    <SettingsPageLayout title="API Keys" icon={<Key className="w-5 h-5 text-amber-500" />}>
      <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 md:p-7 max-w-2xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-outfit mb-1">
              Developer API Keys
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Use these keys to access the UniMind API. Keep them private.
            </p>
          </div>
          <button
            type="button"
            onClick={generateApiKey}
            disabled={isGenerating}
            className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {isGenerating ? 'Generating...' : 'Generate New Key'}
          </button>
        </div>

        <div className="space-y-2.5">
          {apiKeys.length === 0 ? (
            <EmptyState
              icon={<Key className="w-5 h-5" />}
              title="No API keys yet"
              description="Generate a key to integrate UniMind with your personal scripts or tools."
            />
          ) : (
            apiKeys.map((k) => (
              <div
                key={k.id}
                className="p-4 bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{k.name}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <code className="text-xs text-amber-700 dark:text-amber-400 font-mono bg-amber-500/12 border border-amber-500/20 px-2 py-0.5 rounded truncate max-w-[200px] sm:max-w-xs">
                      {k.key_value}
                    </code>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      Created {new Date(k.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(k.key_value)}
                    className="p-2 hover:bg-[var(--surface-1)] rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    title="Copy to clipboard"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteKeyId(k.id)}
                    className="p-2 hover:bg-rose-500/10 rounded-lg text-[var(--text-muted)] hover:text-rose-500 transition-colors"
                    title="Delete key"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteKeyId !== null}
        title="Delete API Key"
        message="Are you sure you want to delete this API key? Any applications using it will lose access."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDeleteApiKey}
        onCancel={() => setDeleteKeyId(null)}
        variant="danger"
      />
    </SettingsPageLayout>
  );
};
