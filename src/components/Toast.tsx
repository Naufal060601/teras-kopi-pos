import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const styles: Record<ToastTone, { container: string; Icon: typeof Info }> = {
    success: {
      container: 'border-emerald-200 bg-brand-900 text-white',
      Icon: CheckCircle2,
    },
    error: {
      container: 'border-red-300 bg-red-600 text-white',
      Icon: AlertCircle,
    },
    info: {
      container: 'border-slate-200 bg-slate-800 text-white',
      Icon: Info,
    },
  };

  const { container, Icon } = styles[toast.tone];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-modal transition-all ${container}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup notifikasi"
        className="ml-1 rounded-md p-0.5 opacity-80 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
