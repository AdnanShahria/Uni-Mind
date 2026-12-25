import { Brain, ChevronRight, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { callAI } from '../../utils/aiClient';
import { SpotlightBentoCard } from '../../components/libraries/obsidian/SpotlightBentoCard';

export const AIInsights = ({
  tasks,
  goals,
  onOptimize,
}: {
  tasks: any[];
  goals: any[];
  onOptimize?: () => void;
}) => {
  const [insight, setInsight] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const generateInsight = async () => {
    if (!tasks || tasks.length === 0) {
      setInsight(
        'You have no tasks scheduled for this day. Add some tasks to get AI-powered study insights.'
      );
      return;
    }
    setLoading(true);
    try {
      const prompt = `You are an AI study assistant. Given the following tasks and goals, provide a short (2 sentence) actionable insight or productivity tip. Use a friendly tone.
      Tasks: ${JSON.stringify(tasks.map((t) => ({ title: t.title, status: t.status, priority: t.priority })))}
      Goals: ${JSON.stringify(goals.map((g) => ({ goal: g.goal, progress: g.progress })))}`;

      const insightContent = await callAI([{ role: 'user', content: prompt }], {
        groqModel: 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 150,
      });
      setInsight(insightContent || 'Keep up the good work!');
    } catch {
      setInsight('Keep up the good work and stay focused on your goals!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SpotlightBentoCard className="p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold text-[var(--text-primary)] font-outfit tracking-tight">
            AI Study Insight
          </span>
        </div>
        <Sparkles className="w-3.5 h-3.5 text-primary/70" />
      </div>

      <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] font-poppins leading-relaxed min-h-[40px]">
        {loading ? (
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            Generating insight...
          </div>
        ) : insight ? (
          <p>{insight}</p>
        ) : (
          <button
            type="button"
            onClick={generateInsight}
            className="px-3.5 py-2 rounded-xl bg-primary/10 border border-primary/25 text-primary hover:bg-primary/15 transition-colors text-xs font-semibold"
          >
            Generate Insight
          </button>
        )}
      </div>

      {!loading && tasks?.length > 0 && (
        <button
          type="button"
          onClick={onOptimize}
          className="mt-3.5 text-xs text-primary hover:underline font-medium font-poppins inline-flex items-center gap-1 transition-colors"
        >
          Optimize Schedule <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </SpotlightBentoCard>
  );
};
