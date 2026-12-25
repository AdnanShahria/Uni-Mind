import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Shield, Loader2, Smile, Users, ChevronDown, AlertTriangle, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadImageToImgbb } from '../../../../utils/imgbbUpload';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';
import {
  ROLE_HIERARCHY,
  ROLES_ORDERED,
  getAssignableRoles,
  type CommunityRole,
} from '../../../../utils/communityRoles';

const ICON_OPTIONS = [
  '📚','⚛️','🔬','💻','🎓','🏆','🌍','🤝','🔭','📐','🧬','🎭',
  '🏛️','🌿','⚡','🧩','🎯','🦁','🌊','🎸','🔥','💡','🚀','🎨',
  '🧠','🦋','🏅','🌸','🧪','📡','🎻','🏗️',
];

interface SettingsTabProps {
  editName: string;
  setEditName: (n: string) => void;
  editDesc: string;
  setEditDesc: (d: string) => void;
  editVisibility: string;
  setEditVisibility: (v: string) => void;
  editIcon: string;
  setEditIcon: (i: string) => void;
  autoModEnabled: boolean;
  setAutoModEnabled: (v: boolean) => void;
  isUpdating: boolean;
  handleUpdateSettings: () => void;
  userRole: string | null;
  handleDisbandCommunity: () => void;
  members: any[];
  handleUpdateMemberRole: (userId: string, newRole: CommunityRole) => Promise<void>;
}

const SectionHeader = ({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) => (
  <div className="flex items-start gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
    <div className="mt-0.5 text-primary">{icon}</div>
    <div>
      <h4 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h4>
      {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

export const SettingsTab = ({
  editName,
  setEditName,
  editDesc,
  setEditDesc,
  editVisibility,
  setEditVisibility,
  editIcon,
  setEditIcon,
  autoModEnabled,
  setAutoModEnabled,
  isUpdating,
  handleUpdateSettings,
  userRole,
  handleDisbandCommunity,
  members,
  handleUpdateMemberRole,
}: SettingsTabProps) => {
  const [openRoleUserId, setOpenRoleUserId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const canManageMembers = userRole === 'owner' || userRole === 'admin' || userRole === 'moderator' || userRole === 'elder';

  const handleRoleChange = async (userId: string, newRole: CommunityRole) => {
    setUpdatingRoleId(userId);
    await handleUpdateMemberRole(userId, newRole);
    setUpdatingRoleId(null);
    setOpenRoleUserId(null);
  };

  return (
    <motion.div
      key="settings-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-4"
    >
      {/* Community Identity */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 md:p-5 space-y-4">
        <SectionHeader
          icon={<Settings className="w-4 h-4" />}
          title="Community Identity"
          subtitle="Name, description, and icon"
        />

        <div className="space-y-2">
          <label className="text-xs text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
            <Smile className="w-3.5 h-3.5" /> Community Icon / Logo
          </label>
          <div className="flex flex-wrap gap-1.5 items-center">
            <label
              className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0 border ${
                editIcon.startsWith('http') || editIcon.startsWith('data:')
                  ? 'bg-primary/15 border-primary/40'
                  : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={async (e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    const loadingToast = toast.loading('Uploading logo...');
                    const result = await uploadImageToImgbb(file);
                    if (result.success && result.url) {
                      setEditIcon(result.url);
                      toast.success('Logo uploaded!', { id: loadingToast });
                    } else {
                      toast.error(result.error || 'Failed to upload logo', { id: loadingToast });
                    }
                  }
                }}
              />
              {editIcon.startsWith('http') || editIcon.startsWith('data:') ? (
                <img src={editIcon} alt="logo" className="w-full h-full object-cover rounded-xl" />
              ) : (
                <Upload className="w-4 h-4 text-[var(--text-muted)]" />
              )}
            </label>
            <div className="w-px bg-[var(--border-subtle)] mx-1 h-8" />
            <div className="flex-1 min-w-0 overflow-x-auto custom-scrollbar pb-1 flex gap-1.5">
              {ICON_OPTIONS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setEditIcon(emoji)}
                  className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center shrink-0 transition-colors border ${
                    editIcon === emoji
                      ? 'bg-primary/15 border-primary/40'
                      : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-secondary)] font-medium">Display Name</label>
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="e.g. Theoretical Physics Club"
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/40 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-secondary)] font-medium">Description</label>
          <textarea
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            placeholder="Objectives, topics, meeting times..."
            rows={3}
            className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] focus:border-primary/40 rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors resize-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-[var(--text-secondary)] font-medium">Privacy</label>
          <div className="flex gap-4">
            {['public', 'private'].map((vis) => (
              <label key={vis} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="visibility"
                  value={vis}
                  checked={editVisibility === vis}
                  onChange={(e) => setEditVisibility(e.target.value)}
                  className="accent-primary"
                />
                <span className="text-xs text-[var(--text-primary)] capitalize">{vis}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
          <div>
            <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> AI Auto-Moderation
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">Block spam, profanity, and off-topic posts.</p>
          </div>
          <button
            type="button"
            onClick={() => setAutoModEnabled(!autoModEnabled)}
            className={`w-10 h-5.5 rounded-full p-0.5 transition-colors relative flex items-center ${autoModEnabled ? 'bg-emerald-500' : 'bg-[var(--surface-2)] border border-[var(--border-strong)]'}`}
            aria-label="Toggle AI Auto-Moderation"
          >
            <motion.div
              className="w-4 h-4 bg-white rounded-full shadow-sm"
              animate={{ x: autoModEnabled ? 18 : 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
          {userRole === 'owner' && (
            <button
              type="button"
              onClick={handleDisbandCommunity}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Disband
            </button>
          )}
          <button
            type="button"
            onClick={handleUpdateSettings}
            disabled={isUpdating || !editName.trim()}
            className="ml-auto flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Member Role Management */}
      {canManageMembers && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 md:p-5 space-y-4">
          <SectionHeader
            icon={<Users className="w-4 h-4" />}
            title="Member Roles"
            subtitle="Promote or reassign members up to your own rank"
          />

          <div className="flex flex-wrap gap-1.5">
            {ROLES_ORDERED.map((role) => {
              const meta = ROLE_HIERARCHY[role];
              return (
                <StatusPill key={role} label={`${meta.emoji} ${meta.label}`} variant="neutral" />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            You can only assign roles up to your own rank. Owner cannot be assigned.
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
            {members.map((member) => {
              const memberMeta = ROLE_HIERARCHY[member.role as CommunityRole] || ROLE_HIERARCHY.member;
              const assignable = getAssignableRoles(userRole, member.role);
              const isRowUpdating = updatingRoleId === member.user_id;
              const isOpen = openRoleUserId === member.user_id;

              return (
                <div
                  key={member.user_id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--surface-1)] flex items-center justify-center text-[10px] font-semibold text-[var(--text-primary)] uppercase overflow-hidden shrink-0 border border-[var(--border-subtle)]">
                    {member.avatar_url
                      ? <img src={member.avatar_url} alt="" className="w-full h-full object-cover" />
                      : member.name?.substring(0, 2)
                    }
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{member.name}</p>
                    <StatusPill label={`${memberMeta.emoji} ${memberMeta.label}`} variant="neutral" className="py-0 mt-0.5 text-[10px]" />
                  </div>

                  {assignable.length > 0 && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => setOpenRoleUserId(isOpen ? null : member.user_id)}
                        disabled={isRowUpdating}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-[var(--surface-1)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] rounded-lg text-[11px] text-[var(--text-primary)] font-medium transition-colors"
                      >
                        {isRowUpdating
                          ? <Loader2 className="w-3 h-3 animate-spin" />
                          : <>Set Role <ChevronDown className="w-3 h-3" /></>
                        }
                      </button>

                      {isOpen && (
                        <div className="absolute right-0 top-full mt-1 z-20 glass-floating border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden min-w-[140px]">
                          {assignable.map((role) => {
                            const meta = ROLE_HIERARCHY[role];
                            return (
                              <button
                                type="button"
                                key={role}
                                onClick={() => handleRoleChange(member.user_id, role)}
                                className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-[var(--surface-2)] transition-colors text-left ${
                                  member.role === role ? 'text-primary bg-primary/10' : 'text-[var(--text-primary)]'
                                }`}
                              >
                                <span>{meta.emoji}</span>
                                <span>{meta.label}</span>
                                {member.role === role && <span className="ml-auto text-[10px] text-primary">current</span>}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {members.length === 0 && (
              <p className="text-center text-xs text-[var(--text-muted)] py-4">No members yet.</p>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
