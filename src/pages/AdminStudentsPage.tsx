import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search, Users, ShieldCheck, ArrowLeft, ChevronRight, Lock, BellRing, CheckCircle2, Download
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StudentDirectoryEntry, StudentProfileBundle } from '../types';
import { studentProfileAdapter } from '../services/adapters';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  getUnseenCompletedStudents,
  markStudentsSeenByAdmin
} from '../utils/adminProfileNotifications';
import { ROLE_LABELS } from '../utils/theme';
import { AvatarIcon } from '../components/AvatarIcon';
import { StudentProfileSections } from '../components/StudentProfileSections';
import { StudentExportConfig, StudentExportModal } from '../components/StudentExportModal';
import { exportStudentsData } from '../utils/studentExport';
import { OFFLINE_SYNCED_EVENT } from '../utils/offlineQueue';
import { ListSkeleton, ProfileSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SegmentedControl,
  SurfaceCard
} from '../components/ui/DesignSystem';

type CompletionFilter = 'ALL' | 'INCOMPLETE' | 'COMPLETE';

interface AdminStudentsPageProps {
  onProfilesSeen?: () => void;
}

export const AdminStudentsPage: React.FC<AdminStudentsPageProps> = ({
  onProfilesSeen
}) => {
  const { profile, currentClass, isAdmin, effectiveRole } = useAuth();
  const { showToast } = useToast();
  const activeClassId = profile?.activeClassId || profile?.classId || currentClass?.id || '';

  const [directory, setDirectory] = useState<StudentDirectoryEntry[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('ALL');

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedBundle, setSelectedBundle] = useState<StudentProfileBundle | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [seenTick, setSeenTick] = useState(0);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadDirectory = useCallback(async (silent = false) => {
    if (!isAdmin || !activeClassId) {
      setLoadingList(false);
      return;
    }
    try {
      if (!silent) setLoadingList(true);
      const list = await studentProfileAdapter.getClassStudentsDirectory(activeClassId, effectiveRole);
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'it'));
      setDirectory(list);
    } catch (err: any) {
      showToast(err?.message || "Impossibile caricare l'elenco studenti.", 'error');
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, [isAdmin, activeClassId, effectiveRole, showToast]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  // Real-time refresh when student updates or completes profile or Admin marks seen
  useEffect(() => {
    if (!isAdmin || !activeClassId) return;

    const handleProfileSync = () => {
      void loadDirectory(true);
      setSeenTick((t) => t + 1);
    };

    const handleSeenChanged = () => {
      setSeenTick((t) => t + 1);
    };

    window.addEventListener('classhub-profile-updated', handleProfileSync);
    window.addEventListener('classhub-profile-completed', handleProfileSync);
    window.addEventListener('classhub-admin-profiles-seen', handleSeenChanged);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleProfileSync);

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (isSupabaseConfigured && supabase) {
      channel = supabase
        .channel(`admin-students-${activeClassId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'profiles' },
          () => loadDirectory(true)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_profiles' },
          () => loadDirectory(true)
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_family_contacts' },
          () => loadDirectory(true)
        )
        .subscribe();
    }

    return () => {
      window.removeEventListener('classhub-profile-updated', handleProfileSync);
      window.removeEventListener('classhub-profile-completed', handleProfileSync);
      window.removeEventListener('classhub-admin-profiles-seen', handleSeenChanged);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleProfileSync);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [isAdmin, activeClassId, loadDirectory]);

  const loadStudentDetail = useCallback(
    async (userId: string) => {
      if (!profile?.uid || !isAdmin) return;
      try {
        setLoadingDetail(true);
        const data = await studentProfileAdapter.getStudentProfile(
          userId,
          profile.uid,
          effectiveRole,
          activeClassId,
          currentClass?.name || profile.className
        );
        setSelectedBundle(data);
      } catch (err: any) {
        showToast(err?.message || 'Impossibile aprire il profilo selezionato.', 'error');
      } finally {
        setLoadingDetail(false);
      }
    },
    [profile?.uid, isAdmin, effectiveRole, activeClassId, currentClass?.name, profile?.className, showToast]
  );

  useEffect(() => {
    if (selectedUserId) {
      loadStudentDetail(selectedUserId);
    } else {
      setSelectedBundle(null);
    }
  }, [selectedUserId, loadStudentDetail]);

  const unseenCompleted = useMemo(
    () => getUnseenCompletedStudents(directory, profile?.uid || '', activeClassId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [directory, profile?.uid, activeClassId, seenTick]
  );

  const unseenIds = useMemo(
    () => new Set(unseenCompleted.map((u) => u.userId)),
    [unseenCompleted]
  );

  const handleSelectStudent = (entry: StudentDirectoryEntry) => {
    setSelectedUserId(entry.userId);
    if (profile?.uid && activeClassId && entry.completion.percentage === 100) {
      markStudentsSeenByAdmin(profile.uid, activeClassId, [entry]);
      setSeenTick((t) => t + 1);
      onProfilesSeen?.();
    }
  };

  const handleMarkAllSeen = () => {
    if (!profile?.uid || !activeClassId || unseenCompleted.length === 0) return;
    markStudentsSeenByAdmin(profile.uid, activeClassId, unseenCompleted);
    setSeenTick((t) => t + 1);
    onProfilesSeen?.();
    showToast('Tutte le schede ricevute sono state segnate come lette.');
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory.filter((entry) => {
      if (completionFilter === 'COMPLETE' && entry.completion.percentage < 100) return false;
      if (completionFilter === 'INCOMPLETE' && entry.completion.percentage === 100) return false;
      if (!q) return true;
      return (
        entry.fullName.toLowerCase().includes(q) ||
        entry.email.toLowerCase().includes(q)
      );
    });
  }, [directory, searchQuery, completionFilter]);

  const groupedByLetter = useMemo(() => {
    const groups = new Map<string, StudentDirectoryEntry[]>();
    for (const student of filteredStudents) {
      const initial = (student.lastName || student.firstName || '?').trim().charAt(0).toUpperCase() || '#';
      const list = groups.get(initial);
      if (list) list.push(student);
      else groups.set(initial, [student]);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b, 'it'));
  }, [filteredStudents]);

  const completeCount = useMemo(
    () => directory.filter((s) => s.completion.percentage === 100).length,
    [directory]
  );

  const incompleteCount = directory.length - completeCount;

  if (!isAdmin) {
    return (
      <PageShell maxWidth="md">
        <PageHeader title="Studenti" subtitle="Area riservata esclusivamente agli Admin di classe." />
        <EmptyState
          icon={<Lock className="w-5 h-5" />}
          title="Accesso riservato all'Admin"
          description="Per tutelare la privacy della classe, solo gli Admin possono consultare le schede degli altri studenti. Puoi comunque gestire i tuoi dati in Il mio Profilo."
        />
      </PageShell>
    );
  }

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`${currentClass?.name || 'Classe'} · Solo Admin · ${completeCount}/${directory.length} ricevuti`}
        title={`Studenti (${directory.length})`}
        subtitle="Elenco alfabetico della classe alimentato automaticamente dai moduli compilati dagli studenti, con referenti familiari e note riservate."
        actions={
          <Button
            variant="secondary"
            size="md"
            icon={<Download className="w-4 h-4" />}
            disabled={loadingList || directory.length === 0}
            onClick={() => setShowExportModal(true)}
          >
            Esporta studenti
          </Button>
        }
      />

      {/* Newly Arrived Student Profiles Notification Banner */}
      {unseenCompleted.length > 0 && (
        <SurfaceCard className="border-emerald-200/90 bg-emerald-50/40 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {unseenCompleted.length === 1
                    ? '1 nuova scheda studente ricevuta'
                    : `${unseenCompleted.length} nuove schede studente ricevute`}
                </p>
                <p className="text-xs text-slate-600">
                  I dati sono stati salvati e sono pronti per la consultazione dell'Admin.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              onClick={handleMarkAllSeen}
            >
              Segna come viste
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {unseenCompleted.map((entry) => (
              <button
                key={entry.userId}
                type="button"
                onClick={() => handleSelectStudent(entry)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 hover:border-emerald-300 text-xs font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>{entry.fullName}</span>
                <span className="text-emerald-700">Apri →</span>
              </button>
            ))}
          </div>
        </SurfaceCard>
      )}

      {/* iPad & Desktop 2-Column Split / Mobile Master-Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Directory List */}
        <div
          className={`lg:col-span-5 space-y-4 ${
            selectedUserId ? 'hidden lg:block' : 'block'
          }`}
        >
          <SurfaceCard padding="sm" className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca studente per nome o email..."
                className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200/90 bg-slate-50/60 focus:bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div className="flex items-center justify-between gap-2 overflow-x-auto">
              <SegmentedControl
                value={completionFilter}
                onChange={setCompletionFilter}
                options={[
                  { value: 'ALL', label: `Tutti (${directory.length})` },
                  { value: 'INCOMPLETE', label: `Richieste (${incompleteCount})` },
                  { value: 'COMPLETE', label: `Ricevuti (${completeCount})` }
                ]}
              />
            </div>
          </SurfaceCard>

          {loadingList ? (
            <ListSkeleton rows={5} />
          ) : groupedByLetter.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title={
                completionFilter === 'INCOMPLETE'
                  ? 'Nessuna richiesta in attesa'
                  : 'Nessuno studente trovato'
              }
              description={
                completionFilter === 'INCOMPLETE'
                  ? 'Tutti gli studenti della classe hanno completato il proprio profilo.'
                  : 'Prova a modificare la ricerca o il filtro di compilazione.'
              }
            />
          ) : (
            <div className="space-y-4">
              {groupedByLetter.map(([letter, students]) => (
                <div key={letter} className="space-y-1.5">
                  <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {letter}
                  </div>
                  <SurfaceCard padding="none" className="divide-y divide-slate-100 overflow-hidden">
                    {students.map((s) => {
                      const isSelected = selectedUserId === s.userId;
                      const isUnseen = unseenIds.has(s.userId);
                      const roleMeta = ROLE_LABELS[s.role] || ROLE_LABELS.STUDENT;
                      return (
                        <button
                          key={s.userId}
                          type="button"
                          onClick={() => handleSelectStudent(s)}
                          className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/70'
                              : isUnseen
                                ? 'bg-emerald-50/35 hover:bg-emerald-50/60'
                                : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarIcon avatarId={s.avatarId} size="sm" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {s.fullName}
                                </p>
                                {isUnseen && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-semibold shrink-0">
                                    Nuova
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate tabular-nums">
                                {roleMeta.title} · {s.familyCount}{' '}
                                {s.familyCount === 1 ? 'referente' : 'referenti'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {s.completion.percentage === 100 ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 tabular-nums">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                                100%
                              </span>
                            ) : s.completion.hasStartedModule ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 tabular-nums">
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                                {s.completion.percentage}%
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                                <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" aria-hidden="true" />
                                Non compilato
                              </span>
                            )}
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        </button>
                      );
                    })}
                  </SurfaceCard>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Selected Student Profile Detail */}
        <div
          className={`lg:col-span-7 ${
            selectedUserId ? 'block' : 'hidden lg:block'
          }`}
        >
          {!selectedUserId ? (
            <EmptyState
              icon={<ShieldCheck className="w-5 h-5" />}
              title="Seleziona uno studente"
              description="Scegli un profilo dall'elenco per visualizzare anagrafica, contatti familiari e informazioni importanti riservate."
            />
          ) : (
            <div className="space-y-4">
              <div className="lg:hidden">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => setSelectedUserId(null)}
                >
                  Torna all'elenco Studenti
                </Button>
              </div>

              {loadingDetail || !selectedBundle || !profile ? (
                <ProfileSkeleton />
              ) : (
                <StudentProfileSections
                  bundle={selectedBundle}
                  viewerUserId={profile.uid}
                  viewerRole={effectiveRole}
                  isAdminView={true}
                  onUpdated={async () => {
                    await Promise.all([
                      loadStudentDetail(selectedUserId),
                      loadDirectory(true)
                    ]);
                  }}
                  onNotify={(msg) => showToast(msg)}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <StudentExportModal
        isOpen={showExportModal}
        mode="class"
        className={currentClass?.name || profile?.className}
        totalCount={directory.length}
        completeCount={completeCount}
        incompleteCount={incompleteCount}
        filteredCount={filteredStudents.length}
        hasActiveFilter={Boolean(searchQuery.trim() || completionFilter !== 'ALL')}
        defaultIncludeSensitive={false}
        exporting={exporting}
        onClose={() => setShowExportModal(false)}
        onExport={async (config: StudentExportConfig) => {
          if (!activeClassId) return;
          try {
            setExporting(true);
            const allBundles = await studentProfileAdapter.getClassStudentProfilesExport(
              activeClassId,
              effectiveRole,
              config.includeSensitive,
              currentClass?.name || profile?.className
            );

            let toExport = allBundles;
            if (config.scope === 'COMPLETE') {
              toExport = allBundles.filter((s) => s.completion.percentage === 100);
            } else if (config.scope === 'INCOMPLETE') {
              toExport = allBundles.filter((s) => s.completion.percentage < 100);
            } else if (config.scope === 'FILTERED') {
              const filteredIds = new Set(filteredStudents.map((s) => s.userId));
              toExport = allBundles.filter((s) => filteredIds.has(s.userId));
            }

            if (toExport.length === 0) {
              showToast('Nessuno studente da esportare per la selezione scelta.', 'info');
              return;
            }

            const fileName = exportStudentsData(config.format, {
              students: toExport,
              className: currentClass?.name || profile?.className,
              includeFamily: config.includeFamily,
              includeSensitive: config.includeSensitive
            });
            setShowExportModal(false);
            showToast(
              `Esportati ${toExport.length} ${toExport.length === 1 ? 'studente' : 'studenti'} (${fileName})`
            );
          } catch (err: any) {
            showToast(err?.message || "Errore durante l'esportazione degli studenti.", 'error');
          } finally {
            setExporting(false);
          }
        }}
      />
    </PageShell>
  );
};
