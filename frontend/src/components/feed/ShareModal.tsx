import {
  Smile,
  MessageCircle,
  Send,
  Link as LinkIcon,
  Users,
  UserPlus,
  Globe,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { turso } from '../../utils/tursoClient';
import { SpringModal } from '../libraries/transitions/SpringModal';
import { StatusPill } from '../libraries/transitions/StatusPill';
import toast from 'react-hot-toast';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: any;
  currentUser: any;
  onShareContent: (content: string) => void;
}

export const ShareModal = ({
  isOpen,
  onClose,
  post,
  currentUser,
  onShareContent,
}: ShareModalProps) => {
  const [shareText, setShareText] = useState('');
  const [recentFriends, setRecentFriends] = useState<any[]>([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);

  useEffect(() => {
    if (isOpen && currentUser) {
      fetchRecentFriends();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentUser]);

  const fetchRecentFriends = async () => {
    setIsLoadingFriends(true);
    try {
      const { data: userConvs } = await turso
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', currentUser.id);

      if (!userConvs || userConvs.length === 0) {
        setRecentFriends([]);
        setIsLoadingFriends(false);
        return;
      }

      const convIds = userConvs.map((c: any) => c.conversation_id);

      const { data: otherMembers } = await turso
        .from('conversation_members')
        .select('user_id, users(name, avatar_url)')
        .in('conversation_id', convIds)
        .neq('user_id', currentUser.id);

      if (otherMembers) {
        const uniqueUsers = Array.from(
          new Map(otherMembers.map((m: any) => [m.user_id, m.users])).values()
        ).filter(Boolean);

        const friendsList = uniqueUsers
          .map((u: any) => ({
            name: u.name || 'Unknown Scholar',
            initial: u.name ? u.name[0].toUpperCase() : 'U',
          }))
          .slice(0, 8);

        setRecentFriends(friendsList);
      }
    } catch (error) {
      console.error('Error fetching recent friends:', error);
    }
    setIsLoadingFriends(false);
  };

  const handleShare = () => {
    onShareContent(shareText);
    setShareText('');
    onClose();
  };

  const handleFriendShare = (friendName: string) => {
    toast.success(`Post shared with ${friendName} via Messages!`);
    onClose();
  };

  const handlePlatformShare = (platform: string) => {
    if (platform === 'Copy link') {
      navigator.clipboard.writeText(`${window.location.origin}/app/feed`);
      toast.success('Link copied to clipboard!');
    } else {
      toast.success(`Shared to ${platform}!`);
    }
    onClose();
  };

  const userName =
    currentUser?.user_metadata?.name ||
    currentUser?.email?.split('@')[0] ||
    'Unknown Scholar';
  const initial = userName[0]?.toUpperCase() || 'U';

  return (
    <SpringModal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Post"
      subtitle="Share this scholarly update to your feed or directly with peers."
      size="md"
    >
      <div className="flex flex-col gap-5 font-poppins">
        {/* User Info */}
        <div className="flex gap-3 items-center">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-primary flex items-center justify-center text-white text-sm font-bold">
            {initial}
          </div>
          <div className="flex-1 flex flex-col">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {userName}
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <StatusPill label="Feed" variant="neutral" className="text-[10px] px-2 py-0" />
              <span className="inline-flex items-center gap-1 bg-[var(--surface-2)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full text-[10px] font-medium text-[var(--text-secondary)]">
                <Globe className="w-2.5 h-2.5" /> Public
              </span>
            </div>
          </div>
        </div>

        {/* Share commentary */}
        <div className="relative rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] p-3 focus-within:border-primary/50 transition-colors">
          <textarea
            value={shareText}
            onChange={(e) => setShareText(e.target.value)}
            placeholder="Say something about this..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none outline-none min-h-[68px]"
          />
          <div className="flex justify-end text-[var(--text-muted)]">
            <Smile className="w-4 h-4 hover:text-primary cursor-pointer transition-colors" />
          </div>
        </div>

        {/* Shared Post Preview */}
        <div className="border border-[var(--border-subtle)] rounded-xl p-3.5 bg-[var(--surface-2)]/50">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-xs font-bold">
              {post.users?.name?.[0] || 'U'}
            </div>
            <div>
              <span className="text-xs font-semibold text-[var(--text-primary)] block">
                {post.users?.name || 'Unknown Scholar'}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">Original Post</span>
            </div>
          </div>
          {post.title && (
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1 line-clamp-1 font-outfit">
              {post.title}
            </h3>
          )}
          <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
            {post.content}
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="w-full bg-primary hover:brightness-110 text-white font-semibold py-2.5 rounded-xl transition-all text-sm"
        >
          Share now
        </button>

        {/* Recent Friends */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Recent Friends
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar">
            {isLoadingFriends ? (
              <span className="text-xs text-[var(--text-muted)]">Loading...</span>
            ) : recentFriends.length > 0 ? (
              recentFriends.map((friend, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleFriendShare(friend.name)}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-[62px] cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-base font-bold group-hover:scale-105 transition-transform">
                    {friend.initial}
                  </div>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] text-center leading-tight line-clamp-2 w-full break-words transition-colors">
                    {friend.name}
                  </span>
                </button>
              ))
            ) : (
              <span className="text-xs text-[var(--text-muted)]">No recent chats.</span>
            )}
          </div>
        </div>

        {/* Share to Options */}
        <div className="border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Share to
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            <ShareOption
              onClick={() => handlePlatformShare('Messages')}
              icon={<MessageCircle className="w-4 h-4" />}
              label="Messages"
            />
            <ShareOption
              onClick={() => handlePlatformShare('Direct')}
              icon={<Send className="w-4 h-4" />}
              label="Direct"
            />
            <ShareOption
              onClick={() => handlePlatformShare('Your story')}
              icon={<div className="w-3.5 h-3.5 border-2 border-current rounded" />}
              label="Story"
            />
            <ShareOption
              onClick={() => handlePlatformShare('Copy link')}
              icon={<LinkIcon className="w-4 h-4" />}
              label="Copy link"
            />
            <ShareOption
              onClick={() => handlePlatformShare('Group')}
              icon={<Users className="w-4 h-4" />}
              label="Group"
            />
            <ShareOption
              onClick={() => handlePlatformShare('Profile')}
              icon={<UserPlus className="w-4 h-4" />}
              label="Profile"
            />
          </div>
        </div>
      </div>
    </SpringModal>
  );
};

const ShareOption = ({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex flex-col items-center gap-1.5 cursor-pointer group"
  >
    <div className="w-11 h-11 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] group-hover:border-primary/40 group-hover:text-primary flex items-center justify-center text-[var(--text-secondary)] transition-colors">
      {icon}
    </div>
    <span className="text-[11px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] text-center leading-tight transition-colors">
      {label}
    </span>
  </button>
);
