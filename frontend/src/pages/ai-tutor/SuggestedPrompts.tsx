import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, Code, FileQuestion, Brain, FlaskConical, Calculator, ScrollText, FileText } from 'lucide-react';
import { TactileCard } from '../../components/libraries/bencho/TactileCard';

const iconMap: Record<string, any> = {
  BookOpen,
  Lightbulb,
  Code,
  FileQuestion,
  Brain,
  FlaskConical,
  Calculator,
  ScrollText,
  FileText,
};

const DEFAULT_PROMPTS = [
  {
    id: 'p1',
    label: 'Explain a concept',
    prompt: 'Explain to me highly cooperatively about ...',
    icon: 'BookOpen',
    color: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'p2',
    label: 'Create flashcards',
    prompt: 'Create flashcards for the key topics in ...',
    icon: 'Brain',
    color: 'text-purple-600 dark:text-purple-400',
  },
  {
    id: 'p3',
    label: 'Solve a problem',
    prompt: 'How do I solve ... step by step?',
    icon: 'Calculator',
    color: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'p4',
    label: 'Summarize notes',
    prompt: 'Summarize the key points of ...',
    icon: 'ScrollText',
    color: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'p5',
    label: 'Quiz me',
    prompt: 'Quiz me on ... with 5 practice questions',
    icon: 'FileQuestion',
    color: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'p6',
    label: 'Explain with code',
    prompt: 'Explain ... with a code example and complexity analysis',
    icon: 'Code',
    color: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'p7',
    label: 'Brainstorm ideas',
    prompt: 'Help me brainstorm 10 creative ideas for ...',
    icon: 'Lightbulb',
    color: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'p8',
    label: 'Review my writing',
    prompt: 'Please review and improve this text for clarity and tone: ...',
    icon: 'FileText',
    color: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'p9',
    label: 'Simplify text',
    prompt: 'Rewrite the following text so a 10-year-old could understand it: ...',
    icon: 'BookOpen',
    color: 'text-pink-600 dark:text-pink-400',
  },
  {
    id: 'p10',
    label: 'Debate a topic',
    prompt: "Act as a devil's advocate and debate me on the topic of ...",
    icon: 'Brain',
    color: 'text-rose-600 dark:text-rose-400',
  },
];

export const SuggestedPrompts = ({
  prompts,
  handlePromptClick
}: {
  prompts: any[];
  handlePromptClick: (prompt: string) => void;
}) => {
  const displayPrompts = prompts.length > 0 ? prompts : DEFAULT_PROMPTS;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="mt-6"
    >
      <p className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-3 text-center">
        Try asking...
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-3">
        {displayPrompts.map((item, i) => {
          const Icon = iconMap[item.icon] || BookOpen;
          return (
            <motion.div
              key={item.id || i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(0.05 * i, 0.35) }}
            >
              <TactileCard
                onClick={() => handlePromptClick(item.prompt)}
                className="flex items-center gap-2.5 md:gap-3 p-3 md:p-3.5 h-full group"
              >
                <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 md:w-[18px] md:h-[18px] ${item.color || 'text-primary'}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{item.label}</p>
                  <p className="hidden md:block text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{item.prompt}</p>
                </div>
              </TactileCard>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
