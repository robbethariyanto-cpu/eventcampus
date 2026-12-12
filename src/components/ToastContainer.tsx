import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useUIStore } from '../stores/useUIStore';
import { cn } from '../lib/utils';

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'warning'
              ? AlertTriangle
              : toast.variant === 'error'
                ? XCircle
                : Info;

        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-md bg-white dark:bg-slate-900 transition-all duration-150',
              toast.variant === 'success' && 'border-emerald-200 dark:border-emerald-800',
              toast.variant === 'warning' && 'border-amber-200 dark:border-amber-800',
              toast.variant === 'error' && 'border-red-200 dark:border-red-800',
              toast.variant === 'info' && 'border-slate-200 dark:border-slate-800'
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0 mt-0.5',
                toast.variant === 'success' && 'text-emerald-600 dark:text-emerald-400',
                toast.variant === 'warning' && 'text-amber-600 dark:text-amber-400',
                toast.variant === 'error' && 'text-red-600 dark:text-red-400',
                toast.variant === 'info' && 'text-navy-700 dark:text-gold-400'
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
