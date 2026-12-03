import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Users, ArrowRight, Loader2, Key, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ModalPortal } from './ui/ModalPortal';
import { validateRequired } from '../utils/formValidation';

interface JoinClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (className: string) => void;
}

export const JoinClassModal: React.FC<JoinClassModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { joinClass } = useAuth();
  const [classCode, setClassCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleClose = () => {
    setClassCode('');
    setError(null);
    setCodeError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errMsg = validateRequired(classCode, 'il codice della classe');
    if (errMsg) {
      setCodeError(errMsg);
      return;
    }

    const cleanCode = classCode.trim().toUpperCase();
    try {
      setLoading(true);
      const res = await joinClass(cleanCode);
      if (onSuccess) {
        onSuccess(res.className);
      }
      handleClose();
    } catch (err: any) {
      setError(err?.message || 'Codice classe non valido o inesistente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={handleClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 relative overflow-hidden"
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          aria-label="Chiudi"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-100 text-[#2563EB] flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">Unisciti a una classe</h2>
              <p className="text-xs text-slate-500 font-medium">Inserisci il codice alfanumerico della classe</p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Codice classe
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={classCode}
                  onChange={(e) => {
                    setClassCode(e.target.value.toUpperCase());
                    if (codeError) setCodeError(null);
                  }}
                  placeholder="Es. CLS-ABC12"
                  maxLength={14}
                  disabled={loading}
                  autoFocus
                  className={`block w-full min-w-0 max-w-full box-border min-h-[48px] pl-10 pr-10 py-3 bg-slate-50 border rounded-xl text-base sm:text-lg font-mono font-bold tracking-widest text-slate-900 placeholder:text-slate-300 placeholder:tracking-normal focus:outline-none focus:ring-2 text-center uppercase transition ${
                    codeError
                      ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                      : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                  }`}
                />
                <Key className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {codeError ? (
                <p className="text-[11px] font-medium text-rose-600 mt-1.5 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{codeError}</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1.5 text-center">
                  Chiedi il codice al tuo rappresentante o capoclasse.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white font-semibold rounded-xl text-xs transition shadow-sm shadow-blue-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifica...</span>
                  </>
                ) : (
                  <>
                    <span>Entra nella classe</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
};
