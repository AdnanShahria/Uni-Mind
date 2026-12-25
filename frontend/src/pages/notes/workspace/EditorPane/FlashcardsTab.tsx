import { useState, useEffect } from 'react';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { turso } from '../../../../utils/tursoClient';

export const FlashcardsTab = ({ noteId }: { noteId: string | number }) => {
  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [currentCard, setCurrentCard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFlashcards = async () => {
      const { data } = await turso.from('flashcards').select('*').eq('note_id', noteId).order('created_at', { ascending: true });
      if (data) setFlashcards(data);
      setLoading(false);
    };
    loadFlashcards();
  }, [noteId]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
      </div>
    );
  }
  if (flashcards.length === 0) {
    return (
      <div className="text-center text-sm text-[var(--text-muted)] py-12">
        No flashcards found. Create them from the Studio.
      </div>
    );
  }

  const nextCard = () => { setIsFlipped(false); setCurrentCard(p => Math.min(p + 1, flashcards.length - 1)); };
  const prevCard = () => { setIsFlipped(false); setCurrentCard(p => Math.max(p - 1, 0)); };

  return (
    <div className="w-full flex flex-col items-center max-w-4xl mx-auto space-y-5 my-4">
      <div className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
        Card {currentCard + 1} of {flashcards.length}
      </div>
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="w-full min-h-[280px] aspect-[16/9] bg-[var(--surface-1)] hover:bg-[var(--surface-2)]/60 border border-[var(--border-subtle)] hover:border-primary/40 transition-colors cursor-pointer rounded-2xl p-8 sm:p-12 shadow-sm relative flex flex-col items-center justify-center text-center group"
      >
        <div className="text-[11px] font-semibold uppercase tracking-widest text-primary absolute top-6">
          {isFlipped ? 'Answer' : 'Question'}
        </div>
        <div className="text-lg sm:text-2xl font-medium text-[var(--text-primary)] leading-relaxed">
          {isFlipped ? flashcards[currentCard].answer : flashcards[currentCard].question}
        </div>
        <div className="absolute bottom-5 text-xs text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
          Click to flip
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={prevCard}
          disabled={currentCard === 0}
          aria-label="Previous card"
          className="p-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-1.5 flex-wrap justify-center max-w-[220px]">
          {flashcards.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-colors ${i === currentCard ? 'bg-primary' : 'bg-[var(--border-strong)]'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={nextCard}
          disabled={currentCard === flashcards.length - 1}
          aria-label="Next card"
          className="p-2 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-35 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
