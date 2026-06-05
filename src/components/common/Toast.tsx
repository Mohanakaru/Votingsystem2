import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-3">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const configs = {
    success: { icon: <CheckCircle className="w-5 h-5 text-emerald-500" />, border: 'border-emerald-200', bg: 'bg-emerald-50/80' },
    error: { icon: <AlertCircle className="w-5 h-5 text-red-500" />, border: 'border-red-200', bg: 'bg-red-50/80' },
    info: { icon: <Info className="w-5 h-5 text-brand-500" />, border: 'border-brand-200', bg: 'bg-brand-50/80' },
  };

  const config = configs[toast.type];

  return (
    <div
      className={`flex items-center gap-3 px-5 py-3.5 rounded-xl ${config.bg} backdrop-blur-xl border ${config.border} shadow-elevated animate-bounce-in min-w-[320px]`}
    >
      {config.icon}
      <span className="text-sm text-slate-700 font-medium flex-1">{toast.message}</span>
      <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
