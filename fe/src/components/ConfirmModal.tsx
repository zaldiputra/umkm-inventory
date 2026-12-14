import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  open: boolean;
  title?: string;
  message: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmModal({
  open,
  title = 'Konfirmasi Hapus',
  message,
  confirmText = 'Ya, Hapus',
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmModalProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-sm">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-full bg-red-100 text-red-700 inline-flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </span>
        <p className="text-sm text-ink-muted leading-relaxed pt-1">{message}</p>
      </div>
      <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold hover:bg-surface-muted"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 text-sm font-semibold"
        >
          {loading ? 'Menghapus...' : confirmText}
        </button>
      </footer>
    </Modal>
  );
}
