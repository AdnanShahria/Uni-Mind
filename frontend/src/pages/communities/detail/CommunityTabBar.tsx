import { Users, MessageSquare, Settings, Library, Calendar, Activity } from 'lucide-react';
import { SlidingTabs, type SlidingTabItem } from '../../../components/libraries/transitions/SlidingTabs';

type TabId = 'feed' | 'members' | 'settings' | 'resources' | 'events' | 'analytics';

interface CommunityTabBarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  membersCount: number;
  userRole: string | null;
}

export const CommunityTabBar = ({ activeTab, setActiveTab, membersCount, userRole }: CommunityTabBarProps) => {
  const isMod = userRole === 'owner' || userRole === 'admin' || userRole === 'moderator' || userRole === 'elder';

  const tabs: SlidingTabItem<TabId>[] = [
    { id: 'feed', label: 'Feed', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'members', label: 'Members', icon: <Users className="w-3.5 h-3.5" />, badge: membersCount },
    { id: 'resources', label: 'Resources', icon: <Library className="w-3.5 h-3.5" /> },
    { id: 'events', label: 'Events', icon: <Calendar className="w-3.5 h-3.5" /> },
    ...(isMod
      ? [
          { id: 'analytics' as TabId, label: 'Analytics', icon: <Activity className="w-3.5 h-3.5" /> },
          { id: 'settings' as TabId, label: 'Management', icon: <Settings className="w-3.5 h-3.5" /> },
        ]
      : []),
  ];

  return (
    <div className="w-full overflow-x-auto scrollbar-none">
      <SlidingTabs
        tabs={tabs}
        activeTab={activeTab as TabId}
        onChange={setActiveTab}
      />
    </div>
  );
};
