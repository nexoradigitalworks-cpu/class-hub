import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  MapPin,
  User,
  Edit3,
  Grid3X3,
  ListFilter,
  Plus,
  BookOpen,
  Trash2,
  X,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { timetableAdapter } from '../services/adapters';
import { TimetableSlot, SubjectItem } from '../types';
import { getSubjectStyle } from '../utils/theme';
import { FormSelect } from '../components/ui/FormSelect';
import { SelectOption } from '../components/ui/CustomSelect';
import { formatSubjectToOption, SUBJECT_OPTIONS } from '../utils/dropdownPresets';
import { SubjectManagerModal } from '../components/SubjectManagerModal';
import { ModalPortal } from '../components/ui/ModalPortal';
import { TimetableSkeleton } from '../components/ui/Skeletons';
import { validateRequired } from '../utils/formValidation';
import {
  enqueueOfflineAction,
  isOfflineOrNetworkError,
  OFFLINE_SYNCED_EVENT
} from '../utils/offlineQueue';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SegmentedControl,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const TimetablePage: React.FC = () => {
  const { profile, currentClass, isController } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || '';

  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);

  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>(() => {
    return window.innerWidth >= 768 ? 'weekly' : 'daily';
  });

  const [activeDay, setActiveDay] = useState<number>(() => {
    const today = new Date().getDay();
    return today >= 1 && today <= 5 ? today : 1;
  });

  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [isNewSlot, setIsNewSlot] = useState(false);
  const [slotSubjectError, setSlotSubjectError] = useState<string | null>(null);

  const days = [
    { num: 1, name: 'Lunedì', short: 'Lun' },
    { num: 2, name: 'Martedì', short: 'Mar' },
    { num: 3, name: 'Mercoledì', short: 'Mer' },
    { num: 4, name: 'Giovedì', short: 'Gio' },
    { num: 5, name: 'Venerdì', short: 'Ven' }
  ];

  const hours = [
    { num: 1, timeRange: '08:00 – 09:00' },
    { num: 2, timeRange: '09:00 – 10:00' },
    { num: 3, timeRange: '10:00 – 11:00' },
    { num: 4, timeRange: '11:00 – 12:00' },
    { num: 5, timeRange: '12:00 – 13:00' },
    { num: 6, timeRange: '13:00 – 14:00' }
  ];

  const syncData = useCallback(async () => {
    try {
      const [slots, subs] = await Promise.all([
        timetableAdapter.getTimetable(targetClassId || undefined),
        timetableAdapter.getSubjects(targetClassId || undefined)
      ]);
      setTimetable(slots);
      setSubjects(subs);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [targetClassId]);

  useEffect(() => {
    setLoading(true);
    syncData();
  }, [syncData]);

  useEffect(() => {
    const handleSynced = () => {
      void syncData();
    };
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
  }, [syncData]);

  const handleSaveSlot = async (slot: TimetableSlot) => {
    const subjErr = validateRequired(slot.subject, 'Seleziona o inserisci una materia');
    if (subjErr) {
      setSlotSubjectError(subjErr);
      return;
    }
    setSlotSubjectError(null);

    try {
      await timetableAdapter.updateTimetableSlot(slot, targetClassId || undefined);
      setEditingSlot(null);
      setIsNewSlot(false);
      showToast('Orario aggiornato con successo!');
      await syncData();
    } catch (err: any) {
      if (isOfflineOrNetworkError(err)) {
        setTimetable((prev) => {
          const withoutSame = prev.filter(
            (s) => !(s.dayOfWeek === slot.dayOfWeek && s.hour === slot.hour)
          );
          return [...withoutSame, slot];
        });
        enqueueOfflineAction(
          'UPDATE_TIMETABLE_SLOT',
          `Orario ${slot.subject} (${slot.hour}ª ora)`,
          { slot, classId: targetClassId || undefined }
        );
        setEditingSlot(null);
        setIsNewSlot(false);
        showToast('Offline: modifica orario salvata in coda per la sincronizzazione.', 'info');
        return;
      }
      showToast(err.message || "Errore nell'aggiornamento dell'orario", 'error');
    }
  };

  const handleDeleteSlot = async (id: string) => {
    const confirmed = await confirmAction({
      title: 'Rimuovi lezione',
      message: "Rimuovere questa lezione dall'orario settimanale?",
      confirmLabel: 'Rimuovi',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await timetableAdapter.deleteTimetableSlot(id);
      setEditingSlot(null);
      setIsNewSlot(false);
      showToast("Lezione rimossa dall'orario");
      await syncData();
    } catch (err: any) {
      showToast(err.message || 'Errore nella rimozione', 'error');
    }
  };

  const handleOpenAddSlot = (dayNum: number, hourNum: number) => {
    const timeRange = hours.find((h) => h.num === hourNum)?.timeRange || '08:00 – 09:00';
    const firstSubject = subjects[0]?.name || SUBJECT_OPTIONS[0]?.value || 'Matematica';
    const matchedSubject = subjects.find((s) => s.name === firstSubject);

    setSlotSubjectError(null);
    setEditingSlot({
      id: `tt-${dayNum}-${hourNum}-${Date.now()}`,
      dayOfWeek: dayNum,
      hour: hourNum,
      timeRange,
      subject: firstSubject,
      teacher: matchedSubject?.defaultTeacher || '',
      room: matchedSubject?.defaultRoom || 'Aula 24'
    });
    setIsNewSlot(true);
  };

  const getSlot = (dayNum: number, hourNum: number) => {
    return timetable.find((s) => s.dayOfWeek === dayNum && s.hour === hourNum);
  };

  const subjectOptions: SelectOption[] =
    subjects.length > 0 ? subjects.map(formatSubjectToOption) : SUBJECT_OPTIONS;
  const dayOptions: SelectOption[] = days.map((d) => ({ value: String(d.num), label: d.name }));
  const hourOptions: SelectOption[] = hours.map((h) => ({
    value: String(h.num),
    label: `${h.num}ª Ora (${h.timeRange})`
  }));

  const currentDaySlots = timetable
    .filter((s) => s.dayOfWeek === activeDay)
    .sort((a, b) => a.hour - b.hour);

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`Quadro Orario · ${subjects.length} materie`}
        title="Orario Settimanale"
        subtitle="Distribuzione delle lezioni, aule e docenti della classe."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />}
              onClick={() => setIsSubjectModalOpen(true)}
            >
              {isController ? `Gestisci Materie (${subjects.length})` : `Materie (${subjects.length})`}
            </Button>

            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'weekly', label: 'Settimana', icon: <Grid3X3 className="w-3.5 h-3.5" /> },
                { value: 'daily', label: 'Giorno', icon: <ListFilter className="w-3.5 h-3.5" /> }
              ]}
            />
          </div>
        }
      />

      {loading ? (
        <TimetableSkeleton />
      ) : (
        <>
          {/* 1. WEEKLY GRID VIEW */}
          {viewMode === 'weekly' && (
            <SurfaceCard padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-200/80">
                      <th className="py-3.5 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400 w-32 text-center border-r border-slate-100">
                        Ora
                      </th>
                      {days.map((d) => (
                        <th
                          key={d.num}
                          className="py-3.5 px-3 text-center border-r border-slate-100 last:border-r-0"
                        >
                          <span className="block text-xs font-bold text-slate-900">{d.name}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hours.map((hr) => (
                      <tr key={hr.num} className="hover:bg-slate-50/30 transition-colors">
                        <td className="py-3 px-3 bg-slate-50/40 text-center border-r border-slate-100">
                          <span className="block text-xs font-bold text-slate-900 tabular-nums">
                            {hr.num}ª Ora
                          </span>
                          <span className="block text-[11px] text-slate-400 mt-0.5 tabular-nums">
                            {hr.timeRange}
                          </span>
                        </td>

                        {days.map((d) => {
                          const slot = getSlot(d.num, hr.num);
                          const matchedSub = subjects.find((s) => s.name === slot?.subject);
                          const style = slot ? getSubjectStyle(slot.subject, matchedSub?.color) : null;

                          return (
                            <td
                              key={`${d.num}-${hr.num}`}
                              className="p-2 border-r border-slate-100 last:border-r-0 align-top h-[96px]"
                            >
                              {slot ? (
                                <div
                                  onClick={() => {
                                    if (isController) {
                                      setSlotSubjectError(null);
                                      setEditingSlot(slot);
                                      setIsNewSlot(false);
                                    }
                                  }}
                                  className={`h-full p-2.5 rounded-xl border transition-all flex flex-col justify-between group relative ${style?.bg} ${style?.border} ${
                                    isController ? 'cursor-pointer hover:brightness-[0.98]' : ''
                                  }`}
                                >
                                  <div className="space-y-0.5">
                                    <div className="flex items-start justify-between gap-1">
                                      <span className={`text-xs font-bold truncate block ${style?.text}`}>
                                        {slot.subject}
                                      </span>

                                      {isController && (
                                        <span className="opacity-60 group-hover:opacity-100 p-0.5 text-slate-500 rounded transition shrink-0">
                                          <Edit3 className="w-3 h-3" />
                                        </span>
                                      )}
                                    </div>

                                    {slot.teacher && (
                                      <p className="text-[11px] text-slate-600 truncate">
                                        {slot.teacher}
                                      </p>
                                    )}
                                  </div>

                                  {slot.room && (
                                    <p className="text-[10px] font-medium text-slate-500 truncate flex items-center gap-1 mt-1">
                                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">{slot.room}</span>
                                    </p>
                                  )}
                                </div>
                              ) : isController ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenAddSlot(d.num, hr.num)}
                                  className="w-full h-full rounded-xl border border-dashed border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 flex flex-col items-center justify-center text-[11px] text-slate-300 hover:text-[#2563EB] transition group cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition" />
                                  <span className="font-medium mt-0.5">Aggiungi</span>
                                </button>
                              ) : (
                                <div className="w-full h-full rounded-xl bg-slate-50/40 flex items-center justify-center text-xs text-slate-300">
                                  —
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 bg-slate-50/60 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isController
                    ? 'Tocca una cella per modificare la lezione o aggiungere una nuova ora.'
                    : 'Quadro orario ufficiale della classe.'}
                </span>
                {isController && (
                  <button
                    type="button"
                    onClick={() => setIsSubjectModalOpen(true)}
                    className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
                  >
                    + Personalizza materie e colori
                  </button>
                )}
              </div>
            </SurfaceCard>
          )}

          {/* 2. DAILY VIEW */}
          {viewMode === 'daily' && (
            <div className="space-y-4 max-w-3xl">
              {/* Interactive Day Switcher */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 grid grid-cols-5 gap-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                {days.map((d) => {
                  const isActive = activeDay === d.num;
                  return (
                    <button
                      key={d.num}
                      type="button"
                      onClick={() => setActiveDay(d.num)}
                      className={`relative py-2.5 px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="timetable-active-day"
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 bg-[#2563EB] rounded-xl"
                        />
                      )}
                      <span className="relative z-10 hidden sm:inline">{d.name}</span>
                      <span className="relative z-10 sm:hidden">{d.short}</span>
                    </button>
                  );
                })}
              </div>

              {currentDaySlots.length === 0 ? (
                <EmptyState
                  icon={<Clock className="w-5 h-5" />}
                  title="Nessuna lezione programmata"
                  description={`Non ci sono ore inserite per ${days.find((d) => d.num === activeDay)?.name || 'questo giorno'}.`}
                  action={
                    isController ? (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => handleOpenAddSlot(activeDay, 1)}
                      >
                        Aggiungi 1ª Ora
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <SurfaceCard padding="none" className="divide-y divide-slate-100 overflow-hidden">
                  {currentDaySlots.map((slot) => {
                    const matchedSub = subjects.find((s) => s.name === slot.subject);
                    const style = getSubjectStyle(slot.subject, matchedSub?.color);

                    return (
                      <div
                        key={slot.id}
                        className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-xl border flex flex-col items-center justify-center shrink-0 ${style.bg} ${style.border}`}
                          >
                            <span className={`text-sm font-bold tabular-nums leading-none ${style.text}`}>
                              {slot.hour}ª
                            </span>
                            <span className="text-[10px] font-medium text-slate-500 mt-0.5">ora</span>
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs text-slate-500 tabular-nums">{slot.timeRange}</p>
                            <h3 className="text-base font-bold text-slate-900 truncate">
                              {slot.subject}
                            </h3>
                            {(slot.teacher || slot.room) && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
                                {slot.teacher && (
                                  <span className="inline-flex items-center gap-1">
                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                    {slot.teacher}
                                  </span>
                                )}
                                {slot.room && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                    {slot.room}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {isController && (
                          <button
                            type="button"
                            onClick={() => {
                              setSlotSubjectError(null);
                              setEditingSlot(slot);
                              setIsNewSlot(false);
                            }}
                            className="p-2.5 text-slate-400 hover:text-[#2563EB] rounded-xl hover:bg-blue-50 transition cursor-pointer shrink-0"
                            title="Modifica ora"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </SurfaceCard>
              )}
            </div>
          )}
        </>
      )}

      {/* Edit or Add Slot Modal (Portaled to escape Framer Motion transform context) */}
      <ModalPortal
        isOpen={Boolean(editingSlot)}
        onClose={() => {
          setEditingSlot(null);
          setSlotSubjectError(null);
        }}
        maxWidthClass="max-w-md"
      >
        {editingSlot && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void handleSaveSlot(editingSlot);
            }}
            className="bg-white rounded-2xl w-full p-6 shadow-2xl border border-slate-200/90 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-lg">
                {isNewSlot ? "Aggiungi Lezione all'Orario" : `Modifica ${editingSlot.hour}ª Ora`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingSlot(null);
                  setSlotSubjectError(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 [&>*]:min-w-0">
                <FormSelect
                  label="Giorno"
                  value={String(editingSlot.dayOfWeek)}
                  onChange={(val) => setEditingSlot({ ...editingSlot, dayOfWeek: Number(val) })}
                  options={dayOptions}
                  required
                />
                <FormSelect
                  label="Ora di Lezione"
                  value={String(editingSlot.hour)}
                  onChange={(val) => {
                    const hNum = Number(val);
                    const range =
                      hours.find((h) => h.num === hNum)?.timeRange || editingSlot.timeRange;
                    setEditingSlot({ ...editingSlot, hour: hNum, timeRange: range });
                  }}
                  options={hourOptions}
                  required
                />
              </div>

              <div className="space-y-1">
                <FormSelect
                  label="Materia *"
                  value={editingSlot.subject}
                  onChange={(val) => {
                    setSlotSubjectError(null);
                    const matched = subjects.find((s) => s.name === val);
                    setEditingSlot({
                      ...editingSlot,
                      subject: val,
                      teacher: matched?.defaultTeacher || editingSlot.teacher,
                      room: matched?.defaultRoom || editingSlot.room
                    });
                  }}
                  options={subjectOptions}
                  required
                />
                {slotSubjectError && (
                  <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{slotSubjectError}</span>
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Docente (opzionale)
                </label>
                <input
                  type="text"
                  value={editingSlot.teacher || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, teacher: e.target.value })}
                  placeholder="Es. Prof. Barbieri"
                  className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Aula / Laboratorio (opzionale)
                </label>
                <input
                  type="text"
                  value={editingSlot.room || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, room: e.target.value })}
                  placeholder="Es. Aula 24, Lab. Fisica"
                  className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between border-t border-slate-100">
              {!isNewSlot ? (
                <button
                  type="button"
                  onClick={() => handleDeleteSlot(editingSlot.id)}
                  className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                  title="Elimina questa ora"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingSlot(null);
                    setSlotSubjectError(null);
                  }}
                >
                  Annulla
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Salva Lezione
                </Button>
              </div>
            </div>
          </form>
        )}
      </ModalPortal>

      {/* Subject Manager Modal */}
      <SubjectManagerModal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        classId={targetClassId}
        onSubjectChanged={syncData}
      />
    </PageShell>
  );
};
