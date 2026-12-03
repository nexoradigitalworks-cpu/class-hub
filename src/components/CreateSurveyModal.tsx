import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { surveysAdapter } from '../services/adapters';
import { X, Vote, Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { ModalPortal } from './ui/ModalPortal';
import { validateRequired } from '../utils/formValidation';
import { enqueueOfflineAction, isOfflineOrNetworkError } from '../utils/offlineQueue';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export const CreateSurveyModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const { profile, activeClassId, currentClass } = useAuth();
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [deadline, setDeadline] = useState('');
  const [options, setOptions] = useState<string[]>(['Opzione 1', 'Opzione 2', 'Opzione 3']);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string | null; question?: string | null; options?: string | null }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setQuestion('');
      setDeadline('');
      setOptions(['Opzione 1', 'Opzione 2', 'Opzione 3']);
      setError(null);
      setFieldErrors({});
    }
  }, [isOpen]);

  const handleAddOption = () => {
    if (options.length < 6) {
      setOptions([...options, `Opzione ${options.length + 1}`]);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, val: string) => {
    const updated = [...options];
    updated[index] = val;
    setOptions(updated);
    if (fieldErrors.options) setFieldErrors((p) => ({ ...p, options: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);

    const titleErr = validateRequired(title, 'il titolo del sondaggio');
    const questionErr = validateRequired(question, 'la domanda per la classe');
    const validOptions = options
      .map((o) => o.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        text,
        votesCount: 0,
        votedUserIds: []
      }));
    const optionsErr = validOptions.length < 2 ? 'Inserisci almeno 2 opzioni valide.' : null;

    if (titleErr || questionErr || optionsErr) {
      setFieldErrors({ title: titleErr, question: questionErr, options: optionsErr });
      return;
    }

    const targetClassId =
      activeClassId || profile.classId || profile.activeClassId || currentClass?.id || 'cls-dev-test';

    const payload = {
      title: title.trim(),
      question: question.trim(),
      options: validOptions,
      status: 'OPEN' as const,
      deadline: deadline || undefined,
      authorName: `${profile.firstName} ${profile.lastName}`,
      classId: targetClassId
    };

    try {
      setSubmitting(true);
      await surveysAdapter.addSurvey(payload, profile.uid);

      onCreated?.();
      onClose();
    } catch (err: any) {
      if (isOfflineOrNetworkError(err)) {
        enqueueOfflineAction('ADD_SURVEY', `Sondaggio "${payload.title}"`, { survey: payload, userId: profile.uid });
        showToast('Offline: sondaggio in coda, verrà pubblicato appena torna la connessione.', 'info');
        onClose();
        return;
      }
      setError(err?.message || 'Errore nella creazione del sondaggio.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal isOpen={isOpen && Boolean(profile)} onClose={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/90 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Vote className="w-5 h-5 text-amber-500" />
              <span>Nuovo Sondaggio di Classe</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Raccogli le preferenze e votazioni di tutti gli studenti in tempo reale.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Chiudi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-4">
          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Titolo del Sondaggio *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: null }));
              }}
              className={`block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                fieldErrors.title
                  ? 'border-rose-400 focus:ring-rose-500/15 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-blue-500/15 focus:border-blue-500'
              }`}
              placeholder="Es. Scelta destinazione gita di classe"
            />
            {fieldErrors.title && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.title}</span>
              </p>
            )}
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Domanda per la classe *
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (fieldErrors.question) setFieldErrors((p) => ({ ...p, question: null }));
              }}
              className={`block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                fieldErrors.question
                  ? 'border-rose-400 focus:ring-rose-500/15 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-blue-500/15 focus:border-blue-500'
              }`}
              placeholder="Es. Quale città preferite visitare a marzo?"
            />
            {fieldErrors.question && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.question}</span>
              </p>
            )}
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Scadenza Votazioni (opzionale)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm leading-normal bg-white border rounded-xl border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 cursor-pointer [&::-webkit-date-and-time-value]:text-left"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">Opzioni di Risposta</label>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="text-xs text-[#2563EB] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi opzione
                </button>
              )}
            </div>

            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                    className="flex-1 min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                    placeholder={`Opzione ${i + 1}`}
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(i)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition shrink-0 cursor-pointer"
                      title="Rimuovi opzione"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {fieldErrors.options && (
              <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.options}</span>
              </p>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Creazione...' : 'Avvia Sondaggio'}</span>
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
};
