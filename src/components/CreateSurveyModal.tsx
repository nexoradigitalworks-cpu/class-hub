import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { surveysAdapter } from '../services/adapters';
import { X, Vote, Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export const CreateSurveyModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const { profile, activeClassId, currentClass } = useAuth();
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [deadline, setDeadline] = useState('');
  const [options, setOptions] = useState<string[]>(['Opzione 1', 'Opzione 2', 'Opzione 3']);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !profile) return null;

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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !question.trim()) {
      setError('Inserisci titolo e domanda per il sondaggio.');
      return;
    }

    const validOptions = options
      .map((o) => o.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        text,
        votesCount: 0,
        votedUserIds: []
      }));

    if (validOptions.length < 2) {
      setError('Inserisci almeno 2 opzioni valide.');
      return;
    }

    const targetClassId =
      activeClassId || profile.classId || profile.activeClassId || currentClass?.id || 'cls-dev-test';

    try {
      setSubmitting(true);
      await surveysAdapter.addSurvey(
        {
          title: title.trim(),
          question: question.trim(),
          options: validOptions,
          status: 'OPEN',
          deadline: deadline || undefined,
          authorName: `${profile.firstName} ${profile.lastName}`,
          classId: targetClassId
        },
        profile.uid
      );

      setTitle('');
      setQuestion('');
      setDeadline('');
      setOptions(['Opzione 1', 'Opzione 2', 'Opzione 3']);
      onCreated?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Errore nella creazione del sondaggio.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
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

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Titolo del Sondaggio *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
              placeholder="Es. Scelta destinazione gita di classe"
            />
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Domanda per la classe *
            </label>
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
              placeholder="Es. Quale città preferite visitare a marzo?"
            />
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
                    required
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
    </div>
  );
};
