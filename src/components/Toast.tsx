import * as React from 'react';
import { AlertCircle, Check, X } from '../icons';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  variant?: ToastVariant;
  onClose: () => void;
}

const VARIANT_BG: Record<ToastVariant, string> = {
  success: '#10b981',
  error: '#dc2626',
  info: '#245477',
};

export function Toast({ message, variant = 'success', onClose }: ToastProps) {
  React.useEffect(() => {
    const timer = setTimeout(onClose, variant === 'error' ? 4500 : 3000);
    return () => clearTimeout(timer);
  }, [onClose, variant]);

  const Icon = variant === 'error' ? AlertCircle : Check;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      className="fixed left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg max-w-[calc(100vw-2rem)] animate-slide-up"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))', background: VARIANT_BG[variant], color: '#fff', minWidth: '260px' }}
    >
      <Icon size={18} className="shrink-0" />
      <span className="flex-1 font-semibold text-sm leading-snug">{message}</span>
      <button onClick={onClose} className="hover:opacity-75 shrink-0" aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = React.useState<{ message: string; variant: ToastVariant } | null>(null);

  const showToast = React.useCallback((message: string, variant: ToastVariant = 'success') => {
    setToast({ message, variant });
  }, []);

  const hideToast = React.useCallback(() => {
    setToast(null);
  }, []);

  const ToastComponent = toast ? <Toast message={toast.message} variant={toast.variant} onClose={hideToast} /> : null;

  return { showToast, ToastComponent };
}
