import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, Trash2, Info } from 'lucide-react';
import { ModalPortal } from '../components/ui/ModalPortal';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface ConfirmContextValue {
  confirmAction: (options: ConfirmOptions | string) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const activeResolveRef = useRef<((value: boolean) => void) | null>(null);

  const handleResolve = useCallback((result: boolean) => {
    const res = activeResolveRef.current;
    activeResolveRef.current = null;
    setPending(null);
    if (res) res(result);
  }, []);

  const confirmAction = useCallback((options: ConfirmOptions | string): Promise<boolean> => {
    if (activeResolveRef.current) {
      activeResolveRef.current(false);
      activeResolveRef.current = null;
    }
    const normalized: ConfirmOptions =
      typeof options === 'string'
        ? { message: options, tone: 'danger' }
        : options;

    return new Promise<boolean>((resolve) => {
      activeResolveRef.current = resolve;
      setPending({ ...normalized, resolve });
    });
  }, []);

  const tone = pending?.tone || 'danger';

  return (
    <ConfirmContext.Provider value={{ confirmAction }}>
      {children}

      <ModalPortal
        isOpen={Boolean(pending)}
        onClose={() => handleResolve(false)}
        zIndexClass="z-[110]"
      >
        {pending && (
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    tone === 'danger'
                      ? 'bg-rose-50 text-rose-600 border border-rose-200/70'
                      : tone === 'warning'
                        ? 'bg-amber-50 text-amber-600 border border-amber-200/70'
                        : 'bg-blue-50 text-[#2563EB] border border-blue-200/70'
                  }`}
                >
                  {tone === 'danger' ? (
                    <Trash2 className="w-5 h-5" />
                  ) : tone === 'warning' ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <Info className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {pending.title || 'Conferma operazione'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {pending.message}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleResolve(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/90 transition cursor-pointer"
              >
                {pending.cancelLabel || 'Annulla'}
              </button>
              <button
                type="button"
                onClick={() => handleResolve(true)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition cursor-pointer shadow-xs ${
                  tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : tone === 'warning'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                }`}
              >
                {pending.confirmLabel || (tone === 'danger' ? 'Elimina' : 'Conferma')}
              </button>
            </div>
          </div>
        )}
      </ModalPortal>
    </ConfirmContext.Provider>
  );
};

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return ctx;
}
