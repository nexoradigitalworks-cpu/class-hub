import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  Plus,
  CheckCircle2,
  Trash2,
  Filter,
  Lock,
  Unlock,
  Users,
  Check,
  Edit3,
  Archive,
  CalendarDays,
  UserCheck,
  RotateCcw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { interrogationsAdapter } from '../services/adapters';
import { Interrogation } from '../types';
import { toggleVolunteerReservation } from '../services/interrogations';
import { CreateInterrogationModal } from '../components/CreateInterrogationModal';
import { ManageVolunteersModal } from '../components/ManageVolunteersModal';
import { FormSelect } from '../components/ui/FormSelect';
import { SelectOption } from '../components/ui/CustomSelect';
import { SUBJECT_OPTIONS } from '../utils/dropdownPresets';
import { AVATAR_COLORS } from '../utils/theme';
import { formatVolunteerName, formatInterrogationDate } from '../utils/formatters';
import {
  enqueueOfflineAction,
  isOfflineOrNetworkError,
  OFFLINE_SYNCED_EVENT
} from '../utils/offlineQueue';
import { CardGridSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SegmentedControl,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const InterrogationsPage: React.FC = () => {
  const { profile, currentClass, isController, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  const [interrogations, setInterrogations] = useState<Interrogation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'SCHEDULED' | 'ARCHIVE'>('SCHEDULED');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [interrogationToEdit, setInterrogationToEdit] = useState<Interrogation | null>(null);
  const [interrogationToManageVolunteers, setInterrogationToManageVolunteers] =
    useState<Interrogation | null>(null);
  const [isManageVolunteersModalOpen, setIsManageVolunteersModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const list = await interrogationsAdapter.getInterrogations(targetClassId);
      setInterrogations(list);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [profile, targetClassId]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleSynced = () => {
      void loadData();
    };
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
    return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSynced);
  }, [loadData]);

  const handleVolunteerAction = async (interrogationId: string) => {
    if (!profile) return;
    const currentInters = interrogations;
    const targetInter = interrogations.find((i) => i.id === interrogationId);
    if (!targetInter) return;

    const myUid = profile.uid;
    const myName = formatVolunteerName(profile.firstName, profile.lastName);
    const isAlreadyBooked = Boolean(
      targetInter.volunteerIds?.includes(myUid) ||
        targetInter.volunteers?.some((v) => v.userId === myUid)
    );

    // Optimistic UI update
    setInterrogations((prev) =>
      prev.map((item) => {
        if (item.id !== interrogationId) return item;
        if (isAlreadyBooked) {
          return {
            ...item,
            volunteerIds: (item.volunteerIds || []).filter((id) => id !== myUid),
            volunteers: (item.volunteers || []).filter((v) => v.userId !== myUid)
          };
        }
        return {
          ...item,
          volunteerIds: [...(item.volunteerIds || []), myUid],
          volunteers: [
            ...(item.volunteers || []),
            {
              userId: myUid,
              userName: myName,
              userAvatar: profile.avatarId || 'avatar-blue',
              timestamp: new Date().toISOString(),
              status: 'VOLUNTEER'
            }
          ]
        };
      })
    );

    try {
      const res = await toggleVolunteerReservation(targetClassId, interrogationId, {
        uid: myUid,
        name: myName,
        avatarId: profile.avatarId
      });
      showToast(res.message);
      await loadData();
    } catch (err: any) {
      if (isOfflineOrNetworkError(err)) {
        enqueueOfflineAction(
          'TOGGLE_VOLUNTEER',
          `${isAlreadyBooked ? 'Ritiro' : 'Prenotazione'} ${targetInter.subject}`,
          {
            classId: targetClassId,
            interrogationId,
            userId: myUid,
            fullName: myName,
            avatarId: profile.avatarId || 'avatar-blue'
          }
        );
        showToast('Offline: prenotazione salvata in coda per la sincronizzazione.', 'info');
        return;
      }
      setInterrogations(currentInters);
      showToast(err.message || 'Errore nella prenotazione.', 'error');
    }
  };

  const handleToggleClose = async (id: string, currentStatus: string) => {
    if (!isController && !isAdmin) return;
    const newStatus = currentStatus === 'CLOSED' ? 'OPEN' : 'CLOSED';

    setInterrogations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus as any } : item))
    );

    try {
      await interrogationsAdapter.updateInterrogationStatus(id, newStatus);
      showToast(newStatus === 'CLOSED' ? 'Iscrizioni chiuse' : 'Iscrizioni riaperte');
      await loadData();
    } catch (err: any) {
      await loadData();
      showToast(err.message || "Errore nell'aggiornamento dello stato.", 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!isController && !isAdmin) return;
    const confirmed = await confirmAction({
      title: 'Elimina interrogazione',
      message: 'Sei sicuro di voler eliminare questa interrogazione e le prenotazioni associate?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await interrogationsAdapter.deleteInterrogation(id);
      showToast('Interrogazione eliminata');
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Errore nell'eliminazione.", 'error');
    }
  };

  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const isInterrogationArchived = (item: Interrogation) => {
    const itemDate = item.date || '';
    if (itemDate < todayStr) return true;
    if (itemDate === todayStr) {
      if (!item.startTime) return false;
      const [h, m] = item.startTime.split(':').map(Number);
      const startMinutes = (h || 0) * 60 + (m || 0);
      return currentMinutes > startMinutes;
    }
    return false;
  };

  const scheduledInterrogations = useMemo(() => {
    return interrogations.filter((i) => !isInterrogationArchived(i));
  }, [interrogations, todayStr, currentMinutes, tick]);

  const archivedInterrogations = useMemo(() => {
    return interrogations.filter((i) => isInterrogationArchived(i));
  }, [interrogations, todayStr, currentMinutes, tick]);

  const currentTabPool =
    activeTab === 'SCHEDULED' ? scheduledInterrogations : archivedInterrogations;

  const subjectDropdownOptions: SelectOption[] = useMemo(() => {
    const list: SelectOption[] = [
      {
        value: 'ALL',
        label: `Tutte le materie (${currentTabPool.length})`,
        icon: <Filter className="w-3.5 h-3.5 text-slate-500" />
      }
    ];

    const uniqueSubjects = Array.from(new Set(currentTabPool.map((i) => i.subject)));
    uniqueSubjects.forEach((s) => {
      const matchingCount = currentTabPool.filter((i) => i.subject === s).length;
      const preset = SUBJECT_OPTIONS.find((p) => p.value === s);
      list.push({
        value: s,
        label: `${s} (${matchingCount})`,
        icon: preset?.icon,
        colorDot: preset?.colorDot,
        description: preset?.description
      });
    });

    return list;
  }, [currentTabPool]);

  const statusDropdownOptions: SelectOption[] = [
    {
      value: 'ALL',
      label: 'Tutti gli stati',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />,
      description: 'Mostra aperte, piene e concluse'
    },
    {
      value: 'AVAILABLE',
      label: 'Solo con Posti Liberi',
      icon: <Users className="w-3.5 h-3.5 text-emerald-600" />,
      description: 'Prove orali con ancora posti disponibili'
    },
    {
      value: 'MY_BOOKINGS',
      label: 'Le Mie Prenotazioni',
      icon: <Check className="w-3.5 h-3.5 text-purple-600" />,
      description: 'Sessioni a cui sei attualmente iscritto'
    },
    {
      value: 'OPEN',
      label: 'Iscrizioni Aperte',
      icon: <Unlock className="w-3.5 h-3.5 text-blue-600" />,
      description: 'Sessioni con prenotazione attiva'
    }
  ];

  const filtered = useMemo(() => {
    return currentTabPool.filter((item) => {
      if (selectedSubject !== 'ALL' && item.subject !== selectedSubject) {
        return false;
      }

      if (statusFilter === 'AVAILABLE') {
        if (item.status === 'CLOSED' || item.volunteers.length >= item.maxVolunteers) {
          return false;
        }
      } else if (statusFilter === 'MY_BOOKINGS') {
        const booked =
          item.volunteerIds?.includes(profile?.uid || '') ||
          item.volunteers?.some((v) => v.userId === profile?.uid);
        if (!booked) {
          return false;
        }
      } else if (statusFilter === 'OPEN') {
        if (item.status !== 'OPEN') {
          return false;
        }
      }

      return true;
    });
  }, [currentTabPool, selectedSubject, statusFilter, profile?.uid]);

  const hasActiveFilters = selectedSubject !== 'ALL' || statusFilter !== 'ALL';

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`${scheduledInterrogations.length} in programma · ${archivedInterrogations.length} in archivio`}
        title="Interrogazioni & Volontari"
        subtitle="Prenotazione volontari alle prove orali, registro interrogati e archivio storico delle sessioni."
        actions={
          (isController || isAdmin) ? (
            <Button
              variant="primary"
              size="md"
              className="!bg-purple-600 hover:!bg-purple-700"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setInterrogationToEdit(null);
                setIsModalOpen(true);
              }}
            >
              Programma Interrogazione
            </Button>
          ) : undefined
        }
      />

      {/* Section Tabs + Clean Filter Row */}
      <SurfaceCard padding="sm" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedControl
            value={activeTab}
            onChange={(val) => {
              setActiveTab(val);
              setSelectedSubject('ALL');
            }}
            options={[
              {
                value: 'SCHEDULED',
                label: `Programmate (${scheduledInterrogations.length})`,
                icon: <CalendarDays className="w-3.5 h-3.5" />
              },
              {
                value: 'ARCHIVE',
                label: `Archivio (${archivedInterrogations.length})`,
                icon: <Archive className="w-3.5 h-3.5" />
              }
            ]}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('ALL');
                setStatusFilter('ALL');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:text-purple-800 self-start sm:self-auto cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ripristina filtri</span>
            </button>
          )}
        </div>

        {currentTabPool.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 [&>*]:min-w-0">
            <FormSelect
              label="Materia"
              value={selectedSubject}
              onChange={setSelectedSubject}
              options={subjectDropdownOptions}
              compact
            />
            <FormSelect
              label="Stato"
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusDropdownOptions}
              compact
            />
          </div>
        )}
      </SurfaceCard>

      {/* Interrogations Grid */}
      {loading ? (
        <CardGridSkeleton cards={6} />
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((item) => {
            const isBooked = Boolean(
              item.volunteerIds?.includes(profile?.uid || '') ||
                item.volunteers?.some((v) => v.userId === profile?.uid)
            );
            const isFull = (item.volunteers?.length || 0) >= item.maxVolunteers;
            const isClosed = item.status === 'CLOSED';
            const isArchived = isInterrogationArchived(item);
            const examinedCount = (item.volunteers || []).filter((v) => v.status === 'EXAMINED').length;
            const fillPct = Math.min(
              100,
              Math.round((item.volunteers.length / Math.max(1, item.maxVolunteers)) * 100)
            );

            const statusLabel = isArchived
              ? 'Conclusa'
              : isClosed
                ? 'Chiusa'
                : isFull
                  ? 'Completa'
                  : 'Aperta';

            const statusColor = isArchived
              ? 'text-slate-500'
              : isClosed
                ? 'text-slate-500'
                : isFull
                  ? 'text-rose-600'
                  : 'text-emerald-700';

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all duration-150 ${
                  isArchived
                    ? 'border-slate-200/80 bg-slate-50/50'
                    : isBooked
                      ? 'border-purple-300 bg-white ring-1 ring-purple-500/20 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0 font-semibold text-purple-700">
                      <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0" />
                      <span className="truncate">{item.subject}</span>
                      {isBooked && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="text-indigo-700 shrink-0">Iscritto</span>
                        </>
                      )}
                    </div>

                    <span className={`text-[11px] font-semibold shrink-0 ${statusColor}`}>
                      {statusLabel}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatInterrogationDate(item.date)}
                      {item.startTime ? ` · ore ${item.startTime}` : ''}
                      {item.teacher ? ` · ${item.teacher}` : ''}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-slate-600 pt-1 leading-relaxed line-clamp-2">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">Partecipanti</span>
                      <span className="font-bold text-purple-700 tabular-nums">
                        {item.volunteers.length}/{item.maxVolunteers}
                        {examinedCount > 0 && ` · ${examinedCount} interr.`}
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${fillPct}%` }}
                        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                        className={`h-full rounded-full ${
                          isFull ? 'bg-rose-500' : isBooked ? 'bg-indigo-600' : 'bg-purple-600'
                        }`}
                      />
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden bg-slate-50/40">
                      {Array.from({ length: Math.max(item.maxVolunteers, item.volunteers.length) }).map(
                        (_, idx) => {
                          const vol = item.volunteers[idx];
                          if (vol) {
                            const avatar = AVATAR_COLORS[vol.userAvatar] || AVATAR_COLORS['avatar-1'];
                            const isExamined = vol.status === 'EXAMINED';
                            const isAbsent = vol.status === 'ABSENT' || vol.status === 'NOT_EXAMINED';

                            return (
                              <div
                                key={vol.userId || idx}
                                className={`flex items-center justify-between px-3 py-2 text-xs ${
                                  isExamined
                                    ? 'bg-emerald-50/60'
                                    : isAbsent
                                      ? 'bg-amber-50/50'
                                      : 'bg-white'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div
                                    className={`w-5 h-5 rounded-full ${avatar.bg} ${avatar.text} flex items-center justify-center text-[9px] font-bold shrink-0`}
                                  >
                                    {formatVolunteerName(vol.userName).slice(0, 2).toUpperCase()}
                                  </div>
                                  <span className="font-medium text-slate-800 truncate">
                                    {formatVolunteerName(vol.userName)}
                                  </span>
                                  {vol.userId === profile?.uid && (
                                    <span className="text-[10px] text-purple-600 font-semibold shrink-0">
                                      (Tu)
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                                  {isExamined ? (
                                    <span className="font-semibold text-emerald-700 flex items-center gap-1">
                                      <UserCheck className="w-3 h-3" /> Interrogato
                                    </span>
                                  ) : isAbsent ? (
                                    <span className="font-semibold text-amber-700">Non Interr.</span>
                                  ) : (
                                    <span className="text-slate-500 tabular-nums">#{idx + 1}</span>
                                  )}
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div
                              key={`empty-${idx}`}
                              className="flex items-center justify-between px-3 py-2 text-xs text-slate-400"
                            >
                              <span>Posto {idx + 1} libero</span>
                              <span className="text-[11px]">Disponibile</span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {(isController || isAdmin) && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInterrogationToManageVolunteers(item);
                          setIsManageVolunteersModalOpen(true);
                        }}
                        title="Gestisci volontari ed effettivamente interrogati"
                        className="px-2.5 min-h-[34px] rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold shrink-0"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                        <span>Registro</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setInterrogationToEdit(item);
                          setIsModalOpen(true);
                        }}
                        title="Modifica interrogazione"
                        className="p-2 rounded-xl text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {!isArchived && (
                        <button
                          type="button"
                          onClick={() => handleToggleClose(item.id, item.status)}
                          title={item.status === 'CLOSED' ? 'Riapri iscrizioni' : 'Chiudi iscrizioni'}
                          className={`p-2 rounded-xl transition cursor-pointer ${
                            item.status === 'CLOSED'
                              ? 'text-purple-600 bg-purple-50 hover:bg-purple-100 hover:text-purple-700'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {item.status === 'CLOSED' ? (
                            <Unlock className="w-4 h-4" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Elimina interrogazione"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {!isArchived ? (
                    <button
                      type="button"
                      onClick={() => handleVolunteerAction(item.id)}
                      disabled={isClosed || (!isBooked && isFull)}
                      className={`ml-auto min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer active:scale-[0.98] ${
                        isBooked
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                          : isClosed || isFull
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-purple-600 hover:bg-purple-700 text-white shadow-[0_1px_2px_rgba(124,58,237,0.2)]'
                      }`}
                    >
                      {isBooked ? (
                        <span>Annulla</span>
                      ) : isClosed ? (
                        'Chiusa'
                      ) : isFull ? (
                        'Esauriti'
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Prenotati</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="ml-auto text-xs font-medium text-slate-400">
                      Data conclusa
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={activeTab === 'SCHEDULED' ? <Clock className="w-5 h-5" /> : <Archive className="w-5 h-5" />}
          title={
            activeTab === 'SCHEDULED'
              ? 'Nessuna interrogazione programmata'
              : 'Nessuna interrogazione in archivio'
          }
          description={
            hasActiveFilters
              ? 'Nessuna sessione corrisponde ai filtri selezionati.'
              : activeTab === 'SCHEDULED'
                ? 'Le prove orali pianificate dalla classe appariranno qui pronte per la prenotazione.'
                : 'Le interrogazioni trascorse verranno archiviate qui preservando lo storico dei partecipanti.'
          }
          action={
            hasActiveFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedSubject('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Mostra tutte
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Creation / Edit Modal */}
      <CreateInterrogationModal
        isOpen={isModalOpen}
        interrogationToEdit={interrogationToEdit}
        onClose={() => {
          setIsModalOpen(false);
          setInterrogationToEdit(null);
        }}
        onCreated={() => {
          loadData();
          showToast(
            interrogationToEdit
              ? 'Interrogazione aggiornata!'
              : 'Interrogazione programmata con successo!'
          );
        }}
      />

      {/* Manual Volunteers & Examined Management Modal */}
      <ManageVolunteersModal
        isOpen={isManageVolunteersModalOpen}
        interrogation={interrogationToManageVolunteers}
        onClose={() => {
          setIsManageVolunteersModalOpen(false);
          setInterrogationToManageVolunteers(null);
        }}
        onUpdated={() => {
          loadData();
          showToast('Registro volontari e interrogati aggiornato!');
        }}
      />
    </PageShell>
  );
};
