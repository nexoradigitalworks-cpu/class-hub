import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { representationAdapter } from '../services/adapters';
import { X, Landmark } from 'lucide-react';
import { RepresentationItem } from '../types';
import { FormSelect } from './ui/FormSelect';
import { REPRESENTATION_CATEGORY_OPTIONS } from '../utils/dropdownPresets';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export const CreateRepresentationModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const { profile, activeClassId, currentClass } = useAuth();
  const [category, setCategory] = useState<RepresentationItem['category']>('PROPOSTA');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !profile) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Inserisci un titolo per la richiesta.');
      return;
    }

    const targetClassId = activeClassId || profile.classId || profile.activeClassId || currentClass?.id || 'cls-dev-test';
    setErrorMsg(null);
    setSubmitting(true);

    try {
      await representationAdapter.addRepresentationItem({
        category,
        title: title.trim(),
        description: description.trim(),
        status: 'IN_CORSO',
        date: new Date().toISOString().split('T')[0],
        authorName: `${profile.firstName} ${profile.lastName}`,
        classId: targetClassId
      }, profile.uid);

      setTitle('');
      setDescription('');
      onCreated?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Errore nella creazione della richiesta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/90 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#2563EB]" />
              <span>Nuovo Tema di Rappresentanza</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inserisci una proposta, richiesta per i docenti o argomento per l'assemblea.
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

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <FormSelect
              label="Categoria Istanza"
              value={category}
              onChange={(val) => setCategory(val as any)}
              options={REPRESENTATION_CATEGORY_OPTIONS}
              required
            />
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Titolo o Sintesi Richiesta <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] shadow-2xs"
              placeholder="Es. Richiesta spostamento verifica di Latino..."
            />
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Dettagli ed Esigenze della Classe</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border px-3 sm:px-3.5 py-2.5 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] shadow-2xs"
              placeholder="Spiega le motivazioni, i professori coinvolti o le proposte della classe..."
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl text-xs font-semibold transition shadow-sm cursor-pointer"
            >
              {submitting ? 'Invio...' : 'Invia Proposta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
