import { AlertTriangle } from 'lucide-react';
import { SpringModal } from '../../components/libraries/transitions/SpringModal';

interface PlannerConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
}

export const PlannerConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
}: PlannerConfirmModalProps) => {
  return (
    <SpringModal isOpen={isOpen} onClose={onClose} size="sm" title={title}>
      <div className="font-poppins">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-500 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed pt-0.5">
            {message}
          </p>
        </div>

        <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </SpringModal>
  );
};
