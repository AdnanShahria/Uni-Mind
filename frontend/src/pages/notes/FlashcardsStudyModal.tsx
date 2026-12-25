import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, RotateCcw, BrainCircuit, XCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { turso } from '../../utils/tursoClient';
import { toast } from 'react-hot-toast';
import { FlashcardType } from './types';

interface FlashcardsStudyModalProps {
  isOpen: boolean;
  onClose: () => void;
  noteId: string | number;
}

export const FlashcardsStudyModal = ({ isOpen, onClose, noteId }: FlashcardsStudyModalProps) => {
  const [flashcards, setFlashcards] = useState<FlashcardType[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionState, setSessionState] = useState<'studying' | 'complete'>('studying');
  const [sessionResults, setSessionResults] = useState({ mastered: 0, learning: 0 });

  useEffect(() => {
    if (isOpen) {
      loadFlashcards();
    } else {
      setFlashcards([]);
      setCurrentIndex(0);
      setIsFlipped(false);
      setSessionState('studying');
      setSessionResults({ mastered: 0, learning: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, noteId]);

  const loadFlashcards = async (onlyDifficult = false) => {
    setIsLoading(true);
    let query = turso
      .from('flashcards')
      .select('*')
      .eq('note_id', noteId)
      .order('created_at', { ascending: true });

    if (onlyDifficult) {
      query = query.in('status', ['new', 'learning']);
    }

    const { data, error } = await query;

    if (error) {
      toast.error('Failed to load flashcards');
    } else if (data) {
      if (data.length === 0 && onlyDifficult) {
        toast.success("You've mastered all cards!");
        onClose();
        return;
      }
      setFlashcards(data as FlashcardType[]);
    }
    setIsLoading(false);
  };

  const handleRestartDifficult = () => {
    setSessionState('studying');
    setSessionResults({ mastered: 0, learning: 0 });
    setCurrentIndex(0);
    setIsFlipped(false);
    loadFlashcards(true);
  };

  const handleUpdateStatus = async (status: 'learning' | 'mastered') => {
    const card = flashcards[currentIndex];
    if (!card) return;

    const newCards = [...flashcards];
    newCards[currentIndex].status = status;
    setFlashcards(newCards);

    setSessionResults(prev => ({
      ...prev,
      [status]: prev[status] + 1
    }));

    await turso.from('flashcards').update({ status }).eq('id', card.id);
    handleNext();
  };

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      if (currentIndex < flashcards.length - 1) {
        setCurrentIndex(c => c + 1);
      } else {
        setSessionState('complete');
      }
    }, 150);
  };

  if (!isOpen) return null;

  const currentCard = flashcards[currentIndex];
  const progress = flashcards.length > 0 ? ((currentIndex + 1) / flashcards.length) * 100 : 0;
  const masteredCount = flashcards.filter(c => c.status === 'mastered').length;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 12 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-3xl flex flex-col items-center"
        >
          {/* Header */}
          <div className="w-full flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30 text-primary">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Study Mode</h2>
                <p className="text-xs text-slate-300 tabular-nums">
                  {masteredCount} of {flashcards.length} mastered
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close study mode"
              className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden mb-7">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>

          {isLoading ? (
            <div className="h-64 flex items-center justify-center">
              <RotateCcw className="w-7 h-7 animate-spin text-white/70" />
            </div>
          ) : flashcards.length === 0 ? (
            <div className="bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-2xl w-full h-64 flex flex-col items-center justify-center text-[var(--text-muted)]">
              <BrainCircuit className="w-10 h-10 mb-3 opacity-50" />
              <p className="text-sm font-medium text-[var(--text-primary)]">No flashcards generated yet.</p>
              <p className="text-xs mt-1">Click "Create Flashcards" in the Studio pane.</p>
            </div>
          ) : sessionState === 'complete' ? (
            <div className="bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-3xl w-full max-w-2xl p-10 flex flex-col items-center text-center shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center mb-5 border border-primary/25 text-primary">
                <BrainCircuit className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-semibold text-[var(--text-primary)] mb-1.5">Session Complete!</h2>
              <p className="text-sm text-[var(--text-muted)] mb-7">Great job reviewing your deck.</p>

              <div className="flex gap-4 mb-8 w-full justify-center">
                <div className="bg-emerald-500/12 border border-emerald-500/25 rounded-2xl p-4 min-w-[120px]">
                  <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{sessionResults.mastered}</div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">Mastered</div>
                </div>
                <div className="bg-rose-500/12 border border-rose-500/25 rounded-2xl p-4 min-w-[120px]">
                  <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">{sessionResults.learning}</div>
                  <div className="text-[11px] uppercase tracking-wider text-rose-700 dark:text-rose-400 font-semibold mt-0.5">To Review</div>
                </div>
              </div>

              <div className="flex gap-3 w-full justify-center">
                <button
                  type="button"
                  onClick={handleRestartDifficult}
                  disabled={sessionResults.learning === 0}
                  className="bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text-primary)] px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 flex items-center gap-2 border border-[var(--border-subtle)]"
                >
                  <RotateCcw className="w-4 h-4" />
                  Review Difficult
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-primary hover:bg-primary/90 text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="relative w-full aspect-[3/2] sm:aspect-[2/1] max-w-2xl" style={{ perspective: 1000 }}>
              <motion.div
                className="w-full h-full relative cursor-pointer"
                style={{ transformStyle: 'preserve-3d' }}
                animate={{ rotateX: isFlipped ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                onClick={() => setIsFlipped(!isFlipped)}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 sm:p-12 text-center group hover:border-primary/40 transition-colors"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="absolute top-6 left-6 text-[11px] uppercase tracking-widest text-[var(--text-muted)] font-semibold">Question</div>
                  <div className="absolute top-6 right-6 text-[11px] text-[var(--text-muted)] tabular-nums">Card {currentIndex + 1} / {flashcards.length}</div>

                  <h3 className="text-xl sm:text-2xl font-medium text-[var(--text-primary)] leading-relaxed">
                    {currentCard?.question}
                  </h3>

                  <div className="absolute bottom-6 text-xs text-primary opacity-75">
                    Click to flip
                  </div>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-[var(--surface-2)] border border-primary/40 rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 sm:p-12 text-center [transform:rotateX(180deg)]"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="absolute top-6 left-6 text-[11px] uppercase tracking-widest text-primary font-semibold">Answer</div>
                  <h3 className="text-lg sm:text-xl font-medium text-[var(--text-primary)] leading-relaxed overflow-y-auto custom-scrollbar">
                    {currentCard?.answer}
                  </h3>
                </div>
              </motion.div>
            </div>
          )}

          {/* Controls */}
          {flashcards.length > 0 && sessionState === 'studying' && (
            <div className={`mt-7 flex gap-3 transition-opacity duration-200 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              <button
                type="button"
                onClick={() => handleUpdateStatus('learning')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-100 text-sm font-semibold transition-colors"
              >
                <XCircle className="w-4 h-4" />
                Need Review
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus('mastered')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-100 text-sm font-semibold transition-colors"
              >
                <Check className="w-4 h-4" />
                Got it
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
