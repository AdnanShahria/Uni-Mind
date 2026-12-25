import { motion } from 'framer-motion';
import { Activity, LineChart, BarChart3, Users, MessageSquare, MessageCircle, Award } from 'lucide-react';
import { MetricCard } from '../../../../components/base/MetricCard';
import { StatusPill } from '../../../../components/libraries/transitions/StatusPill';

interface AnalyticsTabProps {
  membersCount: number;
  postsCount: number;
  commentsCount: number;
  members: any[];
}

export const AnalyticsTab = ({ membersCount, postsCount, commentsCount, members }: AnalyticsTabProps) => {
  return (
    <motion.div
      key="analytics-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] flex items-center gap-2 tracking-tight">
            <Activity className="w-4 h-4 text-primary" /> Community Analytics
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Insights on engagement and activity trends
          </p>
        </div>
        <StatusPill label="Last 30 Days" variant="primary" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <MetricCard
          label="Total Members"
          value={membersCount}
          delta="+12%"
          deltaPositive
          icon={<Users className="w-4 h-4" />}
          className="p-4"
        />
        <MetricCard
          label="Posts Created"
          value={postsCount}
          delta="+5%"
          deltaPositive
          icon={<MessageSquare className="w-4 h-4" />}
          className="p-4"
        />
        <MetricCard
          label="Comments"
          value={commentsCount * 3 + 12}
          delta="-2%"
          deltaPositive={false}
          icon={<MessageCircle className="w-4 h-4" />}
          className="p-4"
        />
        <MetricCard
          label="Engagement"
          value="A-"
          delta="Highly active"
          deltaPositive
          icon={<Award className="w-4 h-4" />}
          className="p-4"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Activity Chart */}
        <div className="rounded-2xl p-5 border border-[var(--border-subtle)] bg-[var(--surface-1)]">
          <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-4">
            <LineChart className="w-4 h-4 text-primary" /> Activity Over Time
          </h4>
          <div className="h-36 flex items-end gap-2 justify-between">
            {[40, 20, 60, 80, 50, 90, 30, 70, 100, 45, 65, 85].map((h, i) => (
              <div
                key={i}
                className="w-full bg-primary/20 hover:bg-primary/45 transition-colors rounded-t-md"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2.5 text-[10px] text-[var(--text-muted)] font-medium">
            <span>Week 1</span>
            <span>Week 2</span>
            <span>Week 3</span>
            <span>Week 4</span>
          </div>
        </div>

        {/* Top Contributors */}
        <div className="rounded-2xl p-5 border border-[var(--border-subtle)] bg-[var(--surface-1)]">
          <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-primary" /> Top Contributors
          </h4>
          <div className="space-y-3.5">
            {members.slice(0, 3).map((member, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] flex justify-center items-center text-[10px] font-semibold text-[var(--text-primary)] overflow-hidden shrink-0">
                  {member.avatar_url ? (
                    <img src={member.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    member.name.substring(0, 2)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate pr-2">{member.name}</span>
                    <span className="text-[11px] text-primary font-semibold tabular-nums shrink-0">{150 - i * 30} pts</span>
                  </div>
                  <div className="w-full bg-[var(--surface-2)] h-1.5 rounded-full overflow-hidden">
                    <div className="bg-primary h-full rounded-full" style={{ width: `${100 - i * 20}%` }} />
                  </div>
                </div>
              </div>
            ))}
            {members.length === 0 && (
              <p className="text-xs text-[var(--text-muted)] text-center py-6">No active contributors yet.</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
