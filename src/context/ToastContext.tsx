import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone, durationMs?: number) => void;
  dismissToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function inferTone(message: string, explicitTone?: ToastTone): ToastTone {
  if (explicitTone) return explicitTone;
  const lower = message.toLowerCase();
  if (
    lower.includes('errore') ||
    lower.includes('impossibile') ||
    lower.includes('non puoi') ||
    lower.includes('non valido') ||
    lower.includes('solo ')
  ) {
    return 'error';
  }
  if (
    lower.includes('offline') ||
    lower.includes('coda') ||
    lower.includes('riprova')
  ) {
    return 'info';
  }
  return 'success';
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, tone?: ToastTone, durationMs = 3400) => {
    if (!message) return;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    const id = Date.now();
    setToast({
      id,
      message,
      tone: inferTone(message, tone)
    });
    timerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      timerRef.current = null;
    }, durationMs);
  }, []);

  const portalContent =
    typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed top-4 right-4 left-4 sm:left-auto z-[120] pointer-events-none flex justify-center sm:justify-end">
            <AnimatePresence>
              {toast && (
                <motion.div
                  key={toast.id}
                  initial={{ opacity: 0, y: -14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  role="status"
                  aria-live="polite"
                  className="pointer-events-auto max-w-md bg-slate-900/95 backdrop-blur-md text-white pl-3.5 pr-2.5 py-2.5 rounded-xl shadow-xl text-xs sm:text-sm flex items-center gap-2.5 border border-slate-800/90 font-medium"
                >
                  {toast.tone === 'success' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {toast.tone === 'error' && (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  {toast.tone === 'info' && (
                    <Info className="w-4 h-4 text-blue-400 shrink-0" />
                  )}
                  <span className="leading-snug">{toast.message}</span>
                  <button
                    type="button"
                    onClick={dismissToast}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                    aria-label="Chiudi notifica"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )
      : null;

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {portalContent}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
