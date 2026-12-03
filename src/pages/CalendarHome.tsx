import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  format,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  startOfWeek,
  addDays,
  isSameDay,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval
} from 'date-fns';
import { it } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Trash2,
  Sparkles,
  Columns,
  LayoutGrid,
  Check,
  Users,
  Edit3,
  Download,
  UserCheck,
  ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import {
  eventsAdapter,
  interrogationsAdapter,
  noticesAdapter,
  studentProfileAdapter,
  timetableAdapter
} from '../services/adapters';
import {
  CalendarEvent,
  Interrogation,
  Notice,
  ProfileCompletionSummary,
  StudentProfileBundle,
  SubjectItem
} from '../types';
import { toggleVolunteerReservation } from '../services/interrogations';
import { CreateEventModal } from '../components/CreateEventModal';
import { CreateInterrogationModal } from '../components/CreateInterrogationModal';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { CalendarSkeleton } from '../components/ui/Skeletons';
import {
  enqueueOfflineAction,
  isOfflineOrNetworkError,
  OFFLINE_SYNCED_EVENT
} from '../utils/offlineQueue';
import {
  buildProfileMilestones,
  InteractiveCompletionBar
} from '../components/ui/InteractiveCompletionBar';
import {
  isPlaceholderFirstName,
  isProfileLocallyCompleted,
  ProfileModuleStep
} from '../utils/profileCompletion';
import { formatVolunteerName } from '../utils/formatters';
import { downloadAppleCalendarIcs } from '../utils/appleCalendar';

type CalendarRangeMode = 'week' | 'month';
type MobileWeekView = 'day' | 'all';
type CalendarFilterType = 'ALL' | 'VERIFICHE' | 'INTERROGAZIONI' | 'EVENTI' | 'PERSONALI';

export type DayTimelineItem =
  | { kind: 'INTERROGATION'; id: string; startTime: string; interrogation: Interrogation }
  | { kind: 'EVENT'; id: string; startTime: string; event: CalendarEvent };

const parseTimeToMinutes = (timeStr?: string): number => {
  if (!timeStr) return 9999;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (match) {
    return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  }
  return 9999;
};

interface CalendarHomeProps {
  onOpenInterrogationsTab?: () => void;
  onOpenProfileModule?: (step?: ProfileModuleStep) => void;
  ownProfile?: StudentProfileBundle | null;
  onRefreshOwnProfile?: () => Promise<void> | void;
}

const FILTER_TABS: Array<{ id: CalendarFilterType; label: string }> = [
  { id: 'ALL', label: 'Tutti' },
  { id: 'VERIFICHE', label: 'Verifiche' },
  { id: 'INTERROGAZIONI', label: 'Interrogazioni' },
  { id: 'EVENTI', label: 'Eventi' },
  { id: 'PERSONALI', label: 'Personali' }
];

export const CalendarHome: React.FC<CalendarHomeProps> = ({
  onOpenInterrogationsTab,
  onOpenProfileModule,
  ownProfile: externalOwnProfile,
  onRefreshOwnProfile
}) => {
  const { profile, currentClass, isController, isAdmin, effectiveRole } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  // Date & View state
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [rangeMode, setRangeMode] = useState<CalendarRangeMode>('week');
  const [mobileWeekView, setMobileWeekView] = useState<MobileWeekView>('day');

  // Data state
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [interrogations, setInterrogations] = useState<Interrogation[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [classSubjects, setClassSubjects] = useState<SubjectItem[]>([]);

  // Modals & UI state
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<CalendarEvent | null>(null);
  const [isInterrogationModalOpen, setIsInterrogationModalOpen] = useState(false);
  const [interrogationToEdit, setInterrogationToEdit] = useState<Interrogation | null>(null);
  const [filterType, setFilterType] = useState<CalendarFilterType>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [modalDate, setModalDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [profileCompletion, setProfileCompletion] = useState<ProfileCompletionSummary | null>(null);
  const [ownProfileBundle, setOwnProfileBundle] = useState<StudentProfileBundle | null>(null);

  const effectiveOwnProfile = externalOwnProfile ?? ownProfileBundle;
  const effectiveProfileCompletion = externalOwnProfile?.completion ?? profileCompletion;
  const hasExternalProfile = externalOwnProfile !== undefined;

  const refreshData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const [evs, ints, nots, subs, fetchedOwnProfile] = await Promise.all([
        eventsAdapter.getEvents(targetClassId, profile.uid),
        interrogationsAdapter.getInterrogations(targetClassId),
        noticesAdapter.getNotices(targetClassId),
        timetableAdapter.getSubjects(targetClassId),
        hasExternalProfile
          ? Promise.resolve(null)
          : studentProfileAdapter
              .getStudentProfile(
                profile.uid,
                profile.uid,
                effectiveRole,
                targetClassId,
                currentClass?.name || profile.className
              )
              .catch(() => null)
      ]);
      setEvents(evs);
      setInterrogations(ints);
      setNotices(nots);
      setClassSubjects(subs);
      if (fetchedOwnProfile) {
        setOwnProfileBundle(fetchedOwnProfile);
        setProfileCompletion(fetchedOwnProfile.completion);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [
    targetClassId,
    profile?.uid,
    profile?.className,
    currentClass?.name,
    effectiveRole,
    hasExternalProfile
  ]);

  useEffect(() => {
    setLoading(true);
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    const handleProfileSync = () => {
      void refreshData();
      if (!hasExternalProfile && onRefreshOwnProfile) {
        void onRefreshOwnProfile();
      }
    };
    const handleOfflineSynced = () => {
      void refreshData();
    };
    window.addEventListener('classhub-profile-updated', handleProfileSync);
    window.addEventListener('classhub-profile-completed', handleProfileSync);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleOfflineSynced);
    return () => {
      window.removeEventListener('classhub-profile-updated', handleProfileSync);
      window.removeEventListener('classhub-profile-completed', handleProfileSync);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleOfflineSynced);
    };
  }, [refreshData, hasExternalProfile, onRefreshOwnProfile]);

  // Week calculation (Monday - Friday: 5 days)
  const weekStartMonday = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = useMemo(
    () => [0, 1, 2, 3, 4].map((offset) => addDays(weekStartMonday, offset)),
    [weekStartMonday]
  );
  const weekFriday = weekDays[4];

  // Month calculation
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = (monthStart.getDay() + 6) % 7;
  const emptyPaddedDays = Array.from({ length: startDayOfWeek });

  // Navigation handlers
  const handlePrev = () => {
    if (rangeMode === 'week') {
      const newDate = subWeeks(currentDate, 1);
      setCurrentDate(newDate);
      setSelectedDate(subWeeks(selectedDate, 1));
    } else {
      setCurrentDate(subMonths(currentDate, 1));
    }
  };

  const handleNext = () => {
    if (rangeMode === 'week') {
      const newDate = addWeeks(currentDate, 1);
      setCurrentDate(newDate);
      setSelectedDate(addWeeks(selectedDate, 1));
    } else {
      setCurrentDate(addMonths(currentDate, 1));
    }
  };

  const handleGoToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const isSpecialEvent = useCallback((e: CalendarEvent) => {
    return (
      e.type === 'EVENTO' ||
      (!e.isPersonal && e.type !== 'VERIFICA') ||
      /assemblea|uscita|visita|gita|viaggio|pcto|evento|torneo|collettiv|straordinari|progetto|festa|vacanz|ponte|sciopero|orientamento/i.test(
        e.title || ''
      ) ||
      /assemblea|uscita|visita|gita|viaggio|pcto|evento|torneo|orientamento/i.test(e.subject || '')
    );
  }, []);

  // Filtered events
  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (subjectFilter !== 'ALL' && e.subject && !e.subject.includes(subjectFilter)) return false;
      if (filterType === 'EVENTI' && !isSpecialEvent(e)) return false;
      if (filterType === 'VERIFICHE' && e.type !== 'VERIFICA') return false;
      if (filterType === 'INTERROGAZIONI') return false;
      if (filterType === 'PERSONALI' && !e.isPersonal) return false;
      return true;
    });
  }, [events, subjectFilter, filterType, isSpecialEvent]);

  // Filtered interrogations
  const filteredInterrogations = useMemo(() => {
    return interrogations.filter((i) => {
      if (subjectFilter !== 'ALL' && i.subject !== subjectFilter) return false;
      if (filterType === 'EVENTI' || filterType === 'VERIFICHE' || filterType === 'PERSONALI') return false;
      return true;
    });
  }, [interrogations, subjectFilter, filterType]);

  // Lookup maps
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date);
      if (list) list.push(ev);
      else map.set(ev.date, [ev]);
    }
    return map;
  }, [filteredEvents]);

  const interrogationsByDate = useMemo(() => {
    const map = new Map<string, Interrogation[]>();
    for (const inter of filteredInterrogations) {
      const list = map.get(inter.date);
      if (list) list.push(inter);
      else map.set(inter.date, [inter]);
    }
    return map;
  }, [filteredInterrogations]);

  const noticesByDate = useMemo(() => {
    const map = new Map<string, Notice[]>();
    for (const n of notices) {
      const list = map.get(n.date);
      if (list) list.push(n);
      else map.set(n.date, [n]);
    }
    return map;
  }, [notices]);

  const getDayItems = useCallback(
    (day: Date) => {
      const dStr = format(day, 'yyyy-MM-dd');
      const evs = (eventsByDate.get(dStr) || []).slice().sort((a, b) => {
        const diff = parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
        return diff !== 0 ? diff : (a.title || '').localeCompare(b.title || '');
      });
      const ints = (interrogationsByDate.get(dStr) || []).slice().sort((a, b) => {
        const diff = parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
        return diff !== 0 ? diff : (a.title || '').localeCompare(b.title || '');
      });
      const nots = noticesByDate.get(dStr) || [];

      const hasSpecialEvents = evs.some(isSpecialEvent);
      const hasVerifiche = evs.some((e) => e.type === 'VERIFICA');
      const hasInterrogazioni = ints.length > 0;
      const hasPersonal = evs.some((e) => e.isPersonal);

      const timelineItems: DayTimelineItem[] = [
        ...ints.map((i) => ({
          kind: 'INTERROGATION' as const,
          id: i.id,
          startTime: i.startTime || '',
          interrogation: i
        })),
        ...evs.map((e) => ({
          kind: 'EVENT' as const,
          id: e.id,
          startTime: e.startTime || '',
          event: e
        }))
      ].sort((a, b) => {
        const diff = parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });

      return {
        events: evs,
        interrogations: ints,
        timelineItems,
        notices: nots,
        total: timelineItems.length,
        hasSpecialEvents,
        hasVerifiche,
        hasInterrogazioni,
        hasPersonal
      };
    },
    [eventsByDate, interrogationsByDate, noticesByDate, isSpecialEvent]
  );

  // Optimistic volunteer reservation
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
              timestamp: new Date().toISOString()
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
      refreshData();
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
      showToast(err.message || "Impossibile completare l'operazione.", 'error');
    }
  };

  const handleDeleteEvent = async (eventId: string, isPersonal: boolean, authorId: string) => {
    if (isPersonal && authorId !== profile?.uid) {
      showToast('Non puoi eliminare un evento personale altrui', 'error');
      return;
    }
    if (!isPersonal && !isController && !isAdmin) {
      showToast("Solo il Controller o l'Admin possono eliminare eventi di classe", 'error');
      return;
    }
    const confirmed = await confirmAction({
      title: 'Elimina impegno',
      message: 'Vuoi eliminare questo impegno dal calendario?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await eventsAdapter.deleteEvent(eventId);
      showToast('Evento rimosso con successo');
      refreshData();
    } catch (err: any) {
      showToast(err.message || "Errore nella rimozione dell'evento", 'error');
    }
  };

  const openNewEvent = (dayDate?: Date) => {
    setModalDate(format(dayDate || selectedDate, 'yyyy-MM-dd'));
    setEventToEdit(null);
    setIsEventModalOpen(true);
  };

  const openNewInterrogation = (dayDate?: Date) => {
    setModalDate(format(dayDate || selectedDate, 'yyyy-MM-dd'));
    setInterrogationToEdit(null);
    setIsInterrogationModalOpen(true);
  };

  const handleDeleteInterrogation = async (interrogationId: string) => {
    if (!isController && !isAdmin) {
      showToast("Solo il Controller o l'Admin possono eliminare le interrogazioni", 'error');
      return;
    }
    const confirmed = await confirmAction({
      title: 'Elimina interrogazione',
      message: 'Sei sicuro di voler eliminare questa interrogazione programmata?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await interrogationsAdapter.deleteInterrogation(interrogationId);
      showToast('Interrogazione eliminata con successo');
      refreshData();
    } catch (err: any) {
      showToast(err.message || "Errore nell'eliminazione dell'interrogazione", 'error');
    }
  };

  const selectedDayData = getDayItems(selectedDate);

  // Panoramica summary
  const homeOverview = useMemo(() => {
    const now = new Date();
    const hour = now.getHours();
    const greetingPrefix = hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const todayStr = format(now, 'yyyy-MM-dd');
    const tomorrowStr = format(addDays(now, 1), 'yyyy-MM-dd');
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const currentMonday = startOfWeek(now, { weekStartsOn: 1 });
    const currentWeekDates = new Set(
      [0, 1, 2, 3, 4].map((offset) => format(addDays(currentMonday, offset), 'yyyy-MM-dd'))
    );

    const weekVerifiche = events.filter(
      (e) => e.type === 'VERIFICA' && currentWeekDates.has(e.date)
    ).length;
    const weekInterrogazioni = interrogations.filter((i) =>
      currentWeekDates.has(i.date)
    ).length;
    const weekEventi = events.filter(
      (e) => e.type !== 'VERIFICA' && !e.isPersonal && currentWeekDates.has(e.date)
    ).length;

    type CandidateItem = {
      id: string;
      date: string;
      startTime: string;
      title: string;
      subtitle: string;
      kindLabel: string;
    };

    const candidates: CandidateItem[] = [
      ...events.map((e) => ({
        id: e.id,
        date: e.date,
        startTime: e.startTime || '08:00',
        title: e.title,
        subtitle: e.subject || (e.isPersonal ? 'Personale' : 'Classe'),
        kindLabel: e.type === 'VERIFICA' ? 'Verifica' : e.isPersonal ? 'Personale' : 'Evento'
      })),
      ...interrogations.map((i) => ({
        id: i.id,
        date: i.date,
        startTime: i.startTime || '08:00',
        title: i.title,
        subtitle: i.subject,
        kindLabel: 'Interrogazione'
      }))
    ]
      .filter((item) => {
        if (!item.date) return false;
        if (item.date > todayStr) return true;
        if (item.date < todayStr) return false;
        return parseTimeToMinutes(item.startTime) >= nowMinutes;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
      });

    const next = candidates[0] || null;
    let nextWhenLabel = '';
    if (next) {
      if (next.date === todayStr) nextWhenLabel = `Oggi · ${next.startTime}`;
      else if (next.date === tomorrowStr) nextWhenLabel = `Domani · ${next.startTime}`;
      else {
        const parsed = new Date(`${next.date}T00:00:00`);
        nextWhenLabel = `${format(parsed, 'EEE d MMM', { locale: it })} · ${next.startTime}`;
      }
    }

    const cleanFirstName = !isPlaceholderFirstName(profile?.firstName) ? profile?.firstName?.trim() : '';
    return {
      greeting: cleanFirstName ? `${greetingPrefix}, ${cleanFirstName}` : greetingPrefix,
      todayFormatted: format(now, 'EEEE d MMMM', { locale: it }),
      next,
      nextWhenLabel,
      weekVerifiche,
      weekInterrogazioni,
      weekEventi
    };
  }, [events, interrogations, profile?.firstName]);

  const handleExportAppleCalendar = () => {
    downloadAppleCalendarIcs({
      className: currentClass?.name || profile?.className || 'ClassHub',
      events,
      interrogations,
      includePersonal: true
    });
    showToast('Calendario esportato (.ics) per Apple Calendar');
  };

  const getHeaderTitle = () => {
    if (rangeMode === 'week') {
      const sameMonth = weekStartMonday.getMonth() === weekFriday.getMonth();
      if (sameMonth) {
        return `${format(weekStartMonday, 'd')} – ${format(weekFriday, 'd MMMM yyyy', { locale: it })}`;
      }
      return `${format(weekStartMonday, 'd MMM', { locale: it })} – ${format(weekFriday, 'd MMM yyyy', { locale: it })}`;
    }
    return format(currentDate, 'MMMM yyyy', { locale: it });
  };

  // Shared clean Agenda Card renderer (used in Mobile Day View + Month Detail Sidebar)
  const renderAgendaItemCard = (item: DayTimelineItem, compact = false) => {
    if (item.kind === 'INTERROGATION') {
      const inter = item.interrogation;
      const isBooked = Boolean(
        inter.volunteerIds?.includes(profile?.uid || '') ||
          inter.volunteers?.some((v) => v.userId === profile?.uid)
      );
      const isFull = (inter.volunteers?.length || 0) >= inter.maxVolunteers;
      const isClosed = inter.status === 'CLOSED';
      const fillPct = Math.min(
        100,
        Math.round((inter.volunteers.length / Math.max(1, inter.maxVolunteers)) * 100)
      );

      return (
        <div
          key={inter.id}
          className={`rounded-2xl border bg-white transition-all ${
            compact ? 'p-3' : 'p-4'
          } ${
            isBooked
              ? 'border-purple-300 ring-1 ring-purple-500/20 bg-purple-50/20'
              : 'border-slate-200/85 hover:border-slate-300'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              {/* Quiet metadata line instead of stacked pills */}
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-700 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0" />
                <span>Interrogazione</span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-700">{inter.subject}</span>
                {inter.startTime && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500 tabular-nums">{inter.startTime}</span>
                  </>
                )}
              </div>

              <h4 className="text-sm font-bold text-slate-900 leading-snug">
                {inter.title}
              </h4>

              {inter.teacher && (
                <p className="text-[11px] text-slate-500">
                  Docente: <span className="font-medium text-slate-700">{inter.teacher}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {(isController || isAdmin) && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInterrogationToEdit(inter);
                      setIsInterrogationModalOpen(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                    title="Modifica interrogazione"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteInterrogation(inter.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Elimina interrogazione"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {inter.notes && (
            <p className="mt-2 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
              {inter.notes}
            </p>
          )}

          {/* Clean capacity bar + volunteers summary */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">
                {inter.volunteers.length === 0
                  ? 'Nessun volontario ancora'
                  : inter.volunteers.map((v) => formatVolunteerName(v.userName)).join(', ')}
              </span>
              <span
                className={`font-bold tabular-nums shrink-0 ml-2 ${
                  isClosed
                    ? 'text-slate-500'
                    : isFull
                      ? 'text-rose-600'
                      : 'text-purple-700'
                }`}
              >
                {inter.volunteers.length}/{inter.maxVolunteers}
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFull ? 'bg-rose-500' : isBooked ? 'bg-indigo-600' : 'bg-purple-600'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleVolunteerAction(inter.id);
              }}
              disabled={isClosed || (!isBooked && isFull)}
              className={`w-full min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] ${
                isBooked
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80'
                  : isClosed || isFull
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
            >
              {isBooked ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Iscritto · Ritira prenotazione</span>
                </>
              ) : isClosed ? (
                <span>Iscrizioni chiuse</span>
              ) : isFull ? (
                <span>Posti esauriti</span>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Offriti volontario</span>
                </>
              )}
            </button>
          </div>
        </div>
      );
    }

    // EVENT / VERIFICA / PERSONALE
    const ev = item.event;
    const isVerifica = ev.type === 'VERIFICA';
    const isSpecial = isSpecialEvent(ev);

    const accentDot = isSpecial
      ? 'bg-emerald-500'
      : isVerifica
        ? 'bg-[#2563EB]'
        : ev.isPersonal
          ? 'bg-slate-400'
          : 'bg-emerald-500';

    const categoryLabel = isSpecial
      ? 'Evento'
      : isVerifica
        ? 'Verifica'
        : ev.isPersonal
          ? 'Personale'
          : 'Attività';

    const labelTone = isSpecial
      ? 'text-emerald-700'
      : isVerifica
        ? 'text-[#2563EB]'
        : 'text-slate-600';

    return (
      <div
        key={ev.id}
        className={`rounded-2xl border bg-white transition-all ${
          compact ? 'p-3' : 'p-4'
        } ${
          isSpecial
            ? 'border-emerald-200/90 bg-emerald-50/20'
            : 'border-slate-200/85 hover:border-slate-300'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 space-y-1">
            <div className={`flex items-center gap-1.5 text-[11px] font-semibold flex-wrap ${labelTone}`}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${accentDot}`} />
              <span>{categoryLabel}</span>
              {ev.subject && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-700 truncate">{ev.subject}</span>
                </>
              )}
              {ev.startTime && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500 tabular-nums">{ev.startTime}</span>
                </>
              )}
            </div>

            <h4 className="text-sm font-bold text-slate-900 leading-snug">
              {ev.title}
            </h4>
          </div>

          {(ev.authorId === profile?.uid || isController || isAdmin) && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEventToEdit(ev);
                  setIsEventModalOpen(true);
                }}
                className="p-1.5 text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 rounded-lg transition cursor-pointer"
                title="Modifica"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteEvent(ev.id, ev.isPersonal, ev.authorId);
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                title="Elimina"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {ev.description && (
          <p className="mt-2 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
            {ev.description}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F8FA] overflow-y-auto min-h-full">

      {/* UNIFIED CLEAN WORKSPACE HEADER */}
      <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 pt-4 pb-3.5 space-y-3.5 shrink-0">
        {/* Row 1: Title & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Greeting + Period Title */}
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#2563EB]">{homeOverview.greeting}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="capitalize truncate">{homeOverview.todayFormatted}</span>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight capitalize text-slate-900 leading-tight">
                {getHeaderTitle()}
              </h1>

              {/* Compact Date Stepper */}
              <div className="inline-flex items-center gap-1 bg-slate-100/90 rounded-lg p-0.5 border border-slate-200/60">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1.5 hover:bg-white rounded-md transition text-slate-600 hover:text-slate-900 cursor-pointer active:scale-95"
                  aria-label="Precedente"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 hover:bg-white rounded-md transition cursor-pointer active:scale-95"
                >
                  Oggi
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1.5 hover:bg-white rounded-md transition text-slate-600 hover:text-slate-900 cursor-pointer active:scale-95"
                  aria-label="Successivo"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Controls: Range Switcher + Primary Actions */}
          <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
            {/* Settimana / Mese Sliding Toggle */}
            <div className="inline-flex items-center gap-0.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60 text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setRangeMode('week')}
                className={`relative px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer text-xs active:scale-[0.97] ${
                  rangeMode === 'week' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {rangeMode === 'week' && (
                  <motion.span
                    layoutId="cal-range-mode"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 bg-white rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                  />
                )}
                <Columns className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Settimana</span>
              </button>

              <button
                type="button"
                onClick={() => setRangeMode('month')}
                className={`relative px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer text-xs active:scale-[0.97] ${
                  rangeMode === 'month' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {rangeMode === 'month' && (
                  <motion.span
                    layoutId="cal-range-mode"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 bg-white rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                  />
                )}
                <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Mese</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleExportAppleCalendar}
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90 rounded-xl transition cursor-pointer active:scale-95"
                title="Esporta calendario Apple (.ics)"
                aria-label="Esporta calendario Apple (.ics)"
              >
                <Download className="w-4 h-4" />
              </button>

              {isController && (
                <button
                  type="button"
                  onClick={() => openNewInterrogation()}
                  className="inline-flex items-center gap-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200/80 px-3 h-9 rounded-xl text-xs font-semibold transition cursor-pointer active:scale-[0.98]"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Interrogazione</span>
                  <span className="sm:hidden">Interr.</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openNewEvent()}
                className="inline-flex items-center gap-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 h-9 rounded-xl text-xs font-semibold transition cursor-pointer active:scale-[0.98] shadow-[0_1px_2px_rgba(37,99,235,0.2)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isController ? 'Nuovo evento' : 'Impegno'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Unified Summary Bar + Clean Filter Tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
          {/* Single quiet Panoramica Line */}
          <div className="flex items-center gap-3 text-xs text-slate-600 min-w-0 flex-wrap">
            {homeOverview.next ? (
              <button
                type="button"
                onClick={() => {
                  const target = new Date(`${homeOverview.next!.date}T00:00:00`);
                  setCurrentDate(target);
                  setSelectedDate(target);
                }}
                className="inline-flex items-center gap-1.5 text-left hover:text-[#2563EB] transition cursor-pointer min-w-0 group"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  Prossimo:
                </span>
                <span className="font-semibold text-slate-900 group-hover:text-[#2563EB] truncate max-w-[200px] sm:max-w-[280px]">
                  {homeOverview.next.subtitle} — {homeOverview.next.title}
                </span>
                <span className="text-[11px] font-semibold text-[#2563EB] tabular-nums shrink-0 capitalize inline-flex items-center gap-0.5">
                  {homeOverview.nextWhenLabel}
                  <ArrowUpRight className="w-3 h-3 opacity-70" />
                </span>
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                Nessun impegno imminente
              </span>
            )}

            <span aria-hidden="true" className="hidden sm:inline text-slate-200">|</span>

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
              <span>Questa settimana:</span>
              <strong className="font-semibold text-slate-800">
                {homeOverview.weekVerifiche} {homeOverview.weekVerifiche === 1 ? 'verifica' : 'verifiche'}
              </strong>
              <span>·</span>
              <strong className="font-semibold text-slate-800">
                {homeOverview.weekInterrogazioni} {homeOverview.weekInterrogazioni === 1 ? 'interr.' : 'interr.'}
              </strong>
              {onOpenInterrogationsTab && (
                <button
                  type="button"
                  onClick={onOpenInterrogationsTab}
                  className="ml-1 font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Volontari →
                </button>
              )}
            </span>
          </div>

          {/* Clean Interactive Filter Strip */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
            {FILTER_TABS.map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`relative px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2563EB]'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/70'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cal-filter-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 bg-blue-50 border border-blue-200/70 rounded-lg"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
            {subjectFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSubjectFilter('ALL')}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 shrink-0 cursor-pointer"
              >
                {subjectFilter} ×
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT BODY */}
      <div className="flex-1 flex flex-col px-3 sm:px-6 lg:px-8 py-4 sm:py-5 pb-28 lg:pb-8 space-y-4 max-w-[1440px] w-full mx-auto">
        {/* Mandatory Profile Completion Reminder (Automatically disappears once 100% completed) */}
        <AnimatePresence>
          {effectiveProfileCompletion &&
            effectiveOwnProfile &&
            effectiveProfileCompletion.percentage < 100 &&
            !isProfileLocallyCompleted(profile?.uid || '', profile?.classId || profile?.activeClassId) &&
            onOpenProfileModule && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
              >
                <InteractiveCompletionBar
                  variant="compact"
                  completion={effectiveProfileCompletion}
                  isRequired={true}
                  onSelectStep={(step) => onOpenProfileModule(step)}
                  onActionClick={() => onOpenProfileModule()}
                  actionLabel={effectiveProfileCompletion.hasStartedModule ? 'Continua' : 'Completa profilo'}
                  milestones={buildProfileMilestones({
                    firstName: effectiveOwnProfile.firstName,
                    lastName: effectiveOwnProfile.lastName,
                    email: effectiveOwnProfile.email,
                    birthDate: effectiveOwnProfile.details.birthDate,
                    birthPlace: effectiveOwnProfile.details.birthPlace,
                    phone: effectiveOwnProfile.details.phone,
                    hasFamilyContact: effectiveOwnProfile.familyContacts.some(
                      (c) =>
                        c.firstName.trim().length > 0 &&
                        (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
                    ),
                    hasSensitiveInfo: effectiveProfileCompletion.hasSensitiveInfo
                  })}
                />
              </motion.div>
            )}
        </AnimatePresence>

        {/* ==================== INITIAL SKELETON ==================== */}
        {loading && events.length === 0 && interrogations.length === 0 && <CalendarSkeleton />}

        {/* ==================== WEEK VIEW ==================== */}
        {!(loading && events.length === 0 && interrogations.length === 0) && rangeMode === 'week' && (
          <div className="flex-1 flex flex-col space-y-4">
            {/* Desktop (lg+): Clean 5-Column Planner Board */}
            <div className="hidden lg:grid lg:grid-cols-5 gap-3.5 flex-1 min-h-[480px]">
              {weekDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const dayData = getDayItems(day);

                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedDate(day)}
                    className={`flex flex-col rounded-2xl border bg-white transition-all duration-150 overflow-hidden ${
                      isToday
                        ? 'border-blue-300 ring-1 ring-blue-500/15'
                        : isSelected
                          ? 'border-slate-300 shadow-xs'
                          : 'border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    {/* Minimal Apple-inspired Day Header */}
                    <div
                      className={`px-3.5 py-3 border-b flex items-center justify-between gap-2 ${
                        isToday
                          ? 'bg-blue-50/50 border-blue-100'
                          : 'bg-slate-50/40 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold tabular-nums shrink-0 ${
                            isToday
                              ? 'bg-[#2563EB] text-white'
                              : isSelected
                                ? 'bg-slate-900 text-white'
                                : 'bg-white border border-slate-200/80 text-slate-800'
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold capitalize text-slate-900 truncate">
                            {format(day, 'EEEE', { locale: it })}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {dayData.total === 0
                              ? 'Libero'
                              : `${dayData.total} ${dayData.total === 1 ? 'impegno' : 'impegni'}`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openNewEvent(day);
                        }}
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 flex items-center justify-center transition cursor-pointer shrink-0"
                        title="Aggiungi impegno in questo giorno"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Day Cards List */}
                    <div className="p-2.5 flex-1 overflow-y-auto space-y-2.5">
                      {dayData.total === 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openNewEvent(day);
                          }}
                          className="w-full h-24 rounded-xl border border-dashed border-slate-200/70 hover:border-blue-300 hover:bg-blue-50/20 flex flex-col items-center justify-center text-center p-2 text-slate-400 hover:text-[#2563EB] transition cursor-pointer group"
                        >
                          <span className="text-[11px] font-medium">Nessun impegno</span>
                          <span className="text-[10px] font-semibold mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            + Aggiungi
                          </span>
                        </button>
                      ) : (
                        dayData.timelineItems.map((item) => {
                          if (item.kind === 'INTERROGATION') {
                            const inter = item.interrogation;
                            const isBooked = Boolean(
                              inter.volunteerIds?.includes(profile?.uid || '') ||
                                inter.volunteers?.some((v) => v.userId === profile?.uid)
                            );
                            const isFull = (inter.volunteers?.length || 0) >= inter.maxVolunteers;
                            const isClosed = inter.status === 'CLOSED';
                            const fillPct = Math.min(
                              100,
                              Math.round((inter.volunteers.length / Math.max(1, inter.maxVolunteers)) * 100)
                            );

                            return (
                              <div
                                key={inter.id}
                                className={`p-3 rounded-xl border transition space-y-2 group ${
                                  isBooked
                                    ? 'border-purple-300 bg-purple-50/40'
                                    : 'border-slate-200/80 bg-[#FAF9FF] hover:border-purple-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-700 min-w-0">
                                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0" />
                                    <span className="truncate">{inter.subject}</span>
                                  </div>
                                  {(isController || isAdmin) && (
                                    <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setInterrogationToEdit(inter);
                                          setIsInterrogationModalOpen(true);
                                        }}
                                        className="p-0.5 text-slate-400 hover:text-purple-600 rounded cursor-pointer"
                                        title="Modifica"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteInterrogation(inter.id);
                                        }}
                                        className="p-0.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                        title="Elimina"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                                  {inter.title}
                                </p>

                                <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                                  <span>{inter.startTime || 'Orario N/D'}</span>
                                  <span className="font-semibold text-purple-700">
                                    {inter.volunteers.length}/{inter.maxVolunteers} vol.
                                  </span>
                                </div>

                                <div className="h-1 w-full rounded-full bg-purple-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isFull ? 'bg-rose-500' : 'bg-purple-600'
                                    }`}
                                    style={{ width: `${fillPct}%` }}
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleVolunteerAction(inter.id);
                                  }}
                                  disabled={isClosed || (!isBooked && isFull)}
                                  className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] ${
                                    isBooked
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200/70 hover:bg-rose-100'
                                      : isClosed || isFull
                                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                                  }`}
                                >
                                  {isBooked ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Iscritto · Ritira</span>
                                    </>
                                  ) : isClosed ? (
                                    <span>Chiusa</span>
                                  ) : isFull ? (
                                    <span>Completa</span>
                                  ) : (
                                    <span>Offriti volontario</span>
                                  )}
                                </button>
                              </div>
                            );
                          }

                          const ev = item.event;
                          const isVerifica = ev.type === 'VERIFICA';
                          const isSpecial = isSpecialEvent(ev);

                          return (
                            <div
                              key={ev.id}
                              className={`p-3 rounded-xl border transition space-y-1.5 group ${
                                isSpecial
                                  ? 'border-emerald-200/90 bg-emerald-50/35 hover:border-emerald-300'
                                  : isVerifica
                                    ? 'border-blue-200/80 bg-blue-50/35 hover:border-blue-300'
                                    : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold min-w-0">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isSpecial
                                        ? 'bg-emerald-500'
                                        : isVerifica
                                          ? 'bg-[#2563EB]'
                                          : 'bg-slate-400'
                                    }`}
                                  />
                                  <span
                                    className={`truncate ${
                                      isSpecial
                                        ? 'text-emerald-700'
                                        : isVerifica
                                          ? 'text-[#2563EB]'
                                          : 'text-slate-600'
                                    }`}
                                  >
                                    {ev.subject ||
                                      (ev.isPersonal ? 'Personale' : isSpecial ? 'Evento' : 'Verifica')}
                                  </span>
                                </div>

                                {(ev.authorId === profile?.uid || isController || isAdmin) && (
                                  <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEventToEdit(ev);
                                        setIsEventModalOpen(true);
                                      }}
                                      className="p-0.5 text-slate-400 hover:text-[#2563EB] rounded cursor-pointer"
                                      title="Modifica"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteEvent(ev.id, ev.isPersonal, ev.authorId);
                                      }}
                                      className="p-0.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                      title="Elimina"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                                {ev.title}
                              </p>

                              {ev.startTime && (
                                <p className="text-[11px] text-slate-500 tabular-nums">
                                  {ev.startTime}
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile & Tablet (< lg): Clean 5-Day Selector Strip + Focused Day Agenda or Full Week Stack */}
            <div className="lg:hidden space-y-4">
              {/* Day Selector Pill Strip */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-2 grid grid-cols-5 gap-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                {weekDays.map((day) => {
                  const isSelected = isSameDay(day, selectedDate);
                  const isToday = isSameDay(day, new Date());
                  const dayData = getDayItems(day);

                  return (
                    <motion.button
                      key={day.toISOString()}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setSelectedDate(day);
                        setMobileWeekView('day');
                      }}
                      className={`flex flex-col items-center py-2 px-1 rounded-xl transition-colors cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[#2563EB] text-white'
                          : isToday
                            ? 'bg-blue-50/90 text-[#2563EB]'
                            : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`text-[10px] uppercase font-semibold tracking-tight ${
                          isSelected ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {format(day, 'EEE', { locale: it })}
                      </span>
                      <span className="text-sm font-bold mt-0.5 tabular-nums">
                        {format(day, 'd')}
                      </span>

                      <div className="flex items-center gap-0.5 mt-1 h-1.5">
                        {dayData.hasSpecialEvents && (
                          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-emerald-300' : 'bg-emerald-500'}`} />
                        )}
                        {dayData.hasVerifiche && (
                          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-[#2563EB]'}`} />
                        )}
                        {dayData.hasInterrogazioni && (
                          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-purple-200' : 'bg-purple-600'}`} />
                        )}
                        {dayData.hasPersonal && !dayData.hasVerifiche && !dayData.hasInterrogazioni && !dayData.hasSpecialEvents && (
                          <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white/80' : 'bg-slate-400'}`} />
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Selected Day Title + Inline Day/5g Switcher */}
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {format(selectedDate, 'EEEE', { locale: it })}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 capitalize leading-tight">
                    {mobileWeekView === 'day'
                      ? format(selectedDate, 'd MMMM yyyy', { locale: it })
                      : 'Tutta la settimana'}
                  </h2>
                </div>

                <div className="inline-flex items-center bg-slate-200/70 p-0.5 rounded-xl text-[11px] font-semibold shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileWeekView('day')}
                    className={`relative px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      mobileWeekView === 'day' ? 'text-slate-900' : 'text-slate-500'
                    }`}
                  >
                    {mobileWeekView === 'day' && (
                      <motion.span
                        layoutId="cal-mobile-week-mode"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">Giorno</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileWeekView('all')}
                    className={`relative px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      mobileWeekView === 'all' ? 'text-slate-900' : 'text-slate-500'
                    }`}
                  >
                    {mobileWeekView === 'all' && (
                      <motion.span
                        layoutId="cal-mobile-week-mode"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">5 giorni</span>
                  </button>
                </div>
              </div>

              {mobileWeekView === 'day' ? (
                <div className="space-y-3">
                  {selectedDayData.total === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 py-10 text-center space-y-2.5">
                      <CalendarIcon className="w-6 h-6 text-slate-300 mx-auto" />
                      <p className="text-xs font-medium text-slate-500">
                        Nessun impegno per {format(selectedDate, 'EEEE d MMMM', { locale: it })}.
                      </p>
                      <button
                        type="button"
                        onClick={() => openNewEvent(selectedDate)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-semibold text-[#2563EB] transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Aggiungi impegno</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedDayData.timelineItems.map((item) => renderAgendaItemCard(item))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {weekDays.map((day) => {
                    const dayData = getDayItems(day);
                    const isToday = isSameDay(day, new Date());

                    return (
                      <div
                        key={day.toISOString()}
                        className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
                      >
                        <div
                          className={`px-4 py-2.5 border-b flex items-center justify-between ${
                            isToday ? 'bg-blue-50/60 border-blue-100' : 'bg-slate-50/50 border-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 capitalize">
                              {format(day, 'EEEE d MMMM', { locale: it })}
                            </span>
                            {isToday && (
                              <span className="text-[10px] font-semibold text-[#2563EB]">
                                · Oggi
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openNewEvent(day)}
                            className="text-xs font-semibold text-[#2563EB] flex items-center gap-0.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Aggiungi
                          </button>
                        </div>

                        <div className="p-3 space-y-2">
                          {dayData.total === 0 ? (
                            <p className="text-xs text-slate-400 py-1 px-1">Libero</p>
                          ) : (
                            dayData.timelineItems.map((item) => renderAgendaItemCard(item, true))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== MONTH VIEW ==================== */}
        {!(loading && events.length === 0 && interrogations.length === 0) && rangeMode === 'month' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Month Grid */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2 w-full">
                {emptyPaddedDays.map((_, i) => (
                  <div
                    key={`empty-${i}`}
                    className="min-w-0 aspect-square sm:aspect-auto sm:h-16 lg:h-[72px] rounded-xl bg-slate-50/40 opacity-40 pointer-events-none"
                  />
                ))}

                {daysInMonth.map((day) => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const isToday = isSameDay(day, new Date());
                  const isSelected = isSameDay(day, selectedDate);
                  const dayData = getDayItems(day);

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => {
                        setSelectedDate(day);
                        setCurrentDate(day);
                      }}
                      className={`min-w-0 p-1.5 rounded-xl border transition-all cursor-pointer flex flex-col items-center justify-center select-none aspect-square sm:aspect-auto sm:h-16 lg:h-[72px] active:scale-95 ${
                        isSelected
                          ? 'border-[#2563EB] bg-blue-50/60 ring-1 ring-blue-500/20'
                          : isToday
                            ? 'border-blue-200 bg-blue-50/25'
                            : 'border-slate-200/70 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <span
                        className={`text-xs sm:text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full tabular-nums ${
                          isToday
                            ? 'bg-[#2563EB] text-white'
                            : isSelected
                              ? 'text-[#2563EB] bg-blue-100/80'
                              : 'text-slate-800'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>

                      <div className="flex items-center justify-center gap-1 mt-1 min-h-[6px]">
                        {dayData.hasSpecialEvents && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        )}
                        {dayData.hasVerifiche && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
                        )}
                        {dayData.hasInterrogazioni && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                        )}
                        {dayData.hasPersonal &&
                          !dayData.hasVerifiche &&
                          !dayData.hasInterrogazioni &&
                          !dayData.hasSpecialEvents && (
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Sticky Agenda Panel */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4 lg:sticky lg:top-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {format(selectedDate, 'EEEE', { locale: it })}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 capitalize">
                    {format(selectedDate, 'd MMMM yyyy', { locale: it })}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isController && (
                    <button
                      type="button"
                      onClick={() => openNewInterrogation(selectedDate)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-xl transition cursor-pointer"
                    >
                      + Interr.
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openNewEvent(selectedDate)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl transition cursor-pointer"
                  >
                    + Impegno
                  </button>
                </div>
              </div>

              {selectedDayData.total === 0 ? (
                <div className="py-10 px-4 rounded-xl border border-dashed border-slate-200 text-center space-y-2">
                  <Sparkles className="w-5 h-5 text-slate-300 mx-auto" />
                  <p className="text-xs text-slate-500">
                    Nessun impegno programmato per {format(selectedDate, 'd MMMM', { locale: it })}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                  {selectedDayData.timelineItems.map((item) => renderAgendaItemCard(item, true))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateEventModal
        isOpen={isEventModalOpen}
        eventToEdit={eventToEdit}
        onClose={() => {
          setIsEventModalOpen(false);
          setEventToEdit(null);
        }}
        defaultDate={modalDate}
        onCreated={() => {
          showToast(eventToEdit ? 'Evento aggiornato!' : 'Evento salvato!');
          refreshData();
        }}
      />

      <CreateInterrogationModal
        isOpen={isInterrogationModalOpen}
        interrogationToEdit={interrogationToEdit}
        onClose={() => {
          setIsInterrogationModalOpen(false);
          setInterrogationToEdit(null);
        }}
        defaultDate={modalDate}
        onCreated={() => {
          showToast(interrogationToEdit ? 'Interrogazione modificata!' : 'Interrogazione programmata!');
          refreshData();
        }}
      />
    </div>
  );
};
