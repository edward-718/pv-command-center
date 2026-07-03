import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'warning' | 'default';
  confirmText?: string;
  cancelText?: string;
}

export function ConfirmDialog({
  open,
  title,
  description,
  onConfirm,
  onCancel,
  variant = 'default',
  confirmText = '确认',
  cancelText = '取消',
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      confirmRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  const variantStyles = {
    danger: {
      icon: 'bg-danger-50 text-danger-600',
      confirm: 'btn-danger',
    },
    warning: {
      icon: 'bg-amber-50 text-amber-600',
      confirm: 'btn-primary',
    },
    default: {
      icon: 'bg-cobalt-50 text-cobalt-600',
      confirm: 'btn-primary',
    },
  };

  return (
    <div
      className="fixed inset-0 bg-ink-900/40 flex items-center justify-center z-50"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-sm w-full mx-4 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center shrink-0',
                variantStyles[variant].icon,
              )}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3
                id="confirm-title"
                className="text-[15px] font-semibold text-ink-900 leading-tight"
              >
                {title}
              </h3>
              <p className="text-[13px] text-ink-600 mt-1.5 leading-relaxed">
                {description}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ink-900/5">
          <button
            onClick={onCancel}
            className="btn btn-ghost text-[12px]"
            aria-label={cancelText}
          >
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            onClick={onConfirm}
            className={cn('btn text-[12px]', variantStyles[variant].confirm)}
            aria-label={confirmText}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
