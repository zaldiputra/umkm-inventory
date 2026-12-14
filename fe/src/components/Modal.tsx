import { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ open, title, onClose, children, maxWidth = 'max-w-md' }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className={`bg-surface-card border border-surface-border rounded-xl w-full ${maxWidth} p-6 flex flex-col gap-5 shadow-xl`}>
        <header className="flex items-center justify-between border-b border-surface-border pb-3">
          <h2 className="font-headline text-lg font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink p-1 rounded-lg hover:bg-surface-muted"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
