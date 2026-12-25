import { FileText, TrendingUp, Star } from 'lucide-react';
import { MetricCard } from '../../components/base/MetricCard';
import { AnimatedCounter } from '../../components/libraries/bencho/AnimatedCounter';

export const ResearchStats = ({ papers = [] }: { papers?: any[] }) => {
  const papersPublished = papers.filter((p) => p.status === 'completed').length;
  const totalCitations = papers.reduce((sum, p) => sum + (p.citations || 0), 0);

  const citationsArray = papers.map((p) => p.citations || 0).sort((a, b) => b - a);
  let hIndex = 0;
  for (let i = 0; i < citationsArray.length; i++) {
    if (citationsArray[i] >= i + 1) {
      hIndex = i + 1;
    } else {
      break;
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-1">
        Research Impact
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
        <MetricCard
          label="Papers Published"
          value={<AnimatedCounter value={papersPublished} /> as unknown as number}
          icon={<FileText className="w-4 h-4" />}
        />
        <MetricCard
          label="Total Citations"
          value={<AnimatedCounter value={totalCitations} /> as unknown as number}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <MetricCard
          label="h-index"
          value={<AnimatedCounter value={hIndex} /> as unknown as number}
          icon={<Star className="w-4 h-4" />}
        />
      </div>
    </div>
  );
};
