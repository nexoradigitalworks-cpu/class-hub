import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { interrogationsAdapter, timetableAdapter } from '../services/adapters';
import { X, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { FormSelect } from './ui/FormSelect';
import { MAX_VOLUNTEERS_OPTIONS, formatSubjectToOption, SUBJECT_OPTIONS } from '../utils/dropdownPresets';
import { SubjectItem, Interrogation } from '../types';
import { SelectOption } from './ui/CustomSelect';
import { ModalPortal } from './ui/ModalPortal';
import { validateRequired, validateTimeRange } from '../utils/formValidation';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: string;
  interrogationToEdit?: Interrogation | null;
  onCreated?: () => void;
}

export const CreateInterrogationModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultDate,
  interrogationToEdit,
  onCreated
}) => {
  const { profile, activeClassId, currentClass } = useAuth();
  const targetClassId = activeClassId || profile?.classId || profile?.activeClassId || currentClass?.id || '';

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Filosofia');
  const [date, setDate] = useState(defaultDate || new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [maxVolunteers, setMaxVolunteers] = useState('3');
  const [teacher, setTeacher] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string | null; date?: string | null; time?: string | null }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFieldErrors({});
    if (interrogationToEdit) {
      setTitle(interrogationToEdit.title || '');
      setSubject(interrogationToEdit.subject || 'Filosofia');
      setDate(interrogationToEdit.date || defaultDate || new Date().toISOString().split('T')[0]);
      setStartTime(interrogationToEdit.startTime || '10:00');
      setEndTime(interrogationToEdit.endTime || '11:00');
      setMaxVolunteers(String(interrogationToEdit.maxVolunteers || 3));
      setTeacher(interrogationToEdit.teacher || '');
      setNotes(interrogationToEdit.notes || '');
    } else {
      setTitle('');
      setDate(defaultDate || new Date().toISOString().split('T')[0]);
      setStartTime('10:00');
      setEndTime('11:00');
      setMaxVolunteers('3');
      setTeacher('');
      setNotes('');
    }

    timetableAdapter.getSubjects(targetClassId).then((classSubs) => {
      setSubjects(classSubs);
      if (!interrogationToEdit && classSubs.length > 0) {
        const defaultSub = classSubs[0];
        setSubject((prev) => (classSubs.some((s) => s.name === prev) ? prev : defaultSub.name));
        setTeacher((prev) => (prev || defaultSub.defaultTeacher || ''));
      }
    });
  }, [isOpen, interrogationToEdit, defaultDate, targetClassId]);

  const handleSubjectChange = (val: string) => {
    setSubject(val);
    const matched = subjects.find((s) => s.name === val);
    if (matched?.defaultTeacher && !teacher) {
      setTeacher(matched.defaultTeacher);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);

    const titleErr = validateRequired(title, "l'argomento o titolo");
    const dateErr = validateRequired(date, 'la data della prova orale');
    const timeErr = validateTimeRange(startTime, endTime);

    if (titleErr || dateErr || timeErr) {
      setFieldErrors({ title: titleErr, date: dateErr, time: timeErr });
      return;
    }

    const effectiveClassId = targetClassId || 'cls-dev-test';

    try {
      setSubmitting(true);
      if (interrogationToEdit) {
        await interrogationsAdapter.updateInterrogation(interrogationToEdit.id, {
          title: title.trim(),
          subject,
          date,
          startTime,
          endTime,
          maxVolunteers: Number(maxVolunteers) || 3,
          teacher: teacher.trim() || undefined,
          notes: notes.trim() || undefined
        });
      } else {
        await interrogationsAdapter.createInterrogation(
          {
            title: title.trim(),
            subject,
            date,
            startTime,
            endTime,
            maxVolunteers: Number(maxVolunteers) || 3,
            teacher: teacher.trim() || undefined,
            notes: notes.trim() || undefined,
            classId: effectiveClassId
          },
          profile.uid
        );
      }

      setTitle('');
      setNotes('');
      setTeacher('');
      onCreated?.();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Errore nel salvataggio dell'interrogazione.");
    } finally {
      setSubmitting(false);
    }
  };

  const subjectOptions: SelectOption[] = subjects.length > 0
    ? subjects.map(formatSubjectToOption)
    : SUBJECT_OPTIONS;

  return (
    <ModalPortal isOpen={isOpen && Boolean(profile)} onClose={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/90 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              <span>{interrogationToEdit ? 'Modifica Interrogazione' : 'Nuova Interrogazione Programmata'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {interrogationToEdit
                ? 'Aggiorna data, posti volontari disponibili o altri dettagli della sessione orale.'
                : 'Imposta materia, posti volontari disponibili e orario per la prova orale.'}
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
          {/* Titolo / Argomento */}
          <div className="w-full min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Argomento o Titolo della Sessione <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: null }));
              }}
              className={`block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition shadow-2xs ${
                fieldErrors.title
                  ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-purple-500/20 focus:border-purple-500'
              }`}
              placeholder="Es. Interrogazione Filosofia: Il pessimismo di Schopenhauer"
            />
            {fieldErrors.title && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.title}</span>
              </p>
            )}
          </div>

          {/* Grid: Materia & Data */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start [&>*]:min-w-0">
            <div className="w-full min-w-0">
              <FormSelect
                label="Materia Orale"
                value={subject}
                onChange={handleSubjectChange}
                options={subjectOptions}
                required
              />
            </div>

            <div className="w-full min-w-0">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Data Prova Orale <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (fieldErrors.date) setFieldErrors((p) => ({ ...p, date: null }));
                }}
                className={`block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm leading-normal bg-white border rounded-xl text-slate-900 focus:outline-none focus:ring-2 shadow-2xs cursor-pointer [&::-webkit-date-and-time-value]:text-left ${
                  fieldErrors.date
                    ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-slate-200 focus:ring-purple-500/20 focus:border-purple-500'
                }`}
              />
              {fieldErrors.date && (
                <p className="text-[11px] font-medium text-rose-600 mt-1">{fieldErrors.date}</p>
              )}
            </div>
          </div>

          {/* Grid: Capienza & Docente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start [&>*]:min-w-0">
            <div className="w-full min-w-0">
              <FormSelect
                label="Capienza Volontari"
                value={maxVolunteers}
                onChange={(val) => setMaxVolunteers(val)}
                options={MAX_VOLUNTEERS_OPTIONS}
                required
              />
            </div>

            <div className="w-full min-w-0">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Docente (opzionale)</label>
              <input
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 shadow-2xs"
                placeholder="Es. Prof.ssa Martini"
              />
            </div>
          </div>

          {/* Grid: Orari */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start [&>*]:min-w-0">
              <div className="w-full min-w-0">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Ora Inizio</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: null }));
                  }}
                  className="block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm leading-normal bg-white border rounded-xl border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 shadow-2xs cursor-pointer [&::-webkit-date-and-time-value]:text-left"
                />
              </div>
              <div className="w-full min-w-0">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Ora Fine</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: null }));
                  }}
                  className={`block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm leading-normal bg-white border rounded-xl text-slate-900 focus:outline-none focus:ring-2 shadow-2xs cursor-pointer [&::-webkit-date-and-time-value]:text-left ${
                    fieldErrors.time
                      ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                      : 'border-slate-200 focus:ring-purple-500/20 focus:border-purple-500'
                  }`}
                />
              </div>
            </div>
            {fieldErrors.time && (
              <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.time}</span>
              </p>
            )}
          </div>

          {/* Note */}
          <div className="w-full min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Capitoli / Pagine da Preparare (Opzionale)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border px-3 sm:px-3.5 py-2.5 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 shadow-2xs"
              placeholder="Es. Pagine 210-245, esercizi allegati su Classroom..."
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#7C3AED] hover:bg-purple-700 active:scale-95 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Salvataggio in corso...' : interrogationToEdit ? 'Salva Modifiche' : 'Pubblica Interrogazione'}</span>
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
};
