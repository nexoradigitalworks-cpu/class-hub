import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { MobileNavigation } from './components/MobileNavigation';
import { AccountPage } from './pages/AccountPage';
import { CalendarHome } from './pages/CalendarHome';
import { InterrogationsPage } from './pages/InterrogationsPage';
import { TimetablePage } from './pages/TimetablePage';
import { NoticesPage } from './pages/NoticesPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { SurveysPage } from './pages/SurveysPage';
import { RepresentationPage } from './pages/RepresentationPage';
import { ClassControlPage } from './pages/ClassControlPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { AdminStudentsPage } from './pages/AdminStudentsPage';
import { AuthPage } from './pages/AuthPage';
import { ClassOnboardingPage } from './pages/ClassOnboardingPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { ClassHubLogo } from './components/ClassHubLogo';
import { UpdatePasswordModal } from './components/UpdatePasswordModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StudentProfileModule } from './components/StudentProfileModule';
import {
  eventsAdapter,
  interrogationsAdapter,
  noticesAdapter,
  representationAdapter,
  studentProfileAdapter,
  surveysAdapter,
  timetableAdapter
} from './services/adapters';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { processScheduledReminders } from './services/scheduledReminders';
import {
  getFirstIncompleteModuleStep,
  isProfileLocallyCompleted,
  markProfileLocallyCompleted,
  ProfileModuleStep
} from './utils/profileCompletion';
import { getUnseenCompletedStudents } from './utils/adminProfileNotifications';
import {
  OFFLINE_SYNCED_EVENT,
  registerOfflineQueueExecutor
} from './utils/offlineQueue';
import { StudentProfileBundle } from './types';
import { Loader2, LogOut, ShieldCheck, X } from 'lucide-react';

const VALID_TABS: NavigationTab[] = [
  'calendario',
  'interrogazioni',
  'orario',
  'avvisi',
  'materiali',
  'sondaggi',
  'rappresentanza',
  'profilo',
  'studenti',
  'controllo',
  'account'
];

const getLegalRoute = (): 'privacy' | 'terms' | null => {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/privacy' || hash === '#/privacy' || hash === '#privacy') return 'privacy';
  if (path === '/terms' || hash === '#/terms' || hash === '#terms') return 'terms';
  return null;
};

const getTabFromLocation = (): NavigationTab => {
  if (typeof window === 'undefined') return 'calendario';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('tab') || '').toLowerCase() as NavigationTab;
    if (VALID_TABS.includes(raw)) {
      return raw;
    }
  } catch {
    // Ignore malformed query string
  }
  return 'calendario';
};

function AppContent() {
  const {
    currentUser,
    profile,
    currentClass,
    loading,
    effectiveRole,
    isAdmin,
    logout,
    refreshUserProfile
  } = useAuth();
  const { showToast } = useToast();
  const activeClassId = profile?.activeClassId || profile?.classId || '';

  const [currentTab, setCurrentTab] = useState<NavigationTab>(() => getTabFromLocation());
  const [openProfileModuleSignal, setOpenProfileModuleSignal] = useState(false);
  const [profileModuleTargetStep, setProfileModuleTargetStep] = useState<ProfileModuleStep | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalRoute, setLegalRoute] = useState<'privacy' | 'terms' | null>(getLegalRoute());
  const [isPasswordRecoveryActive, setIsPasswordRecoveryActive] = useState(false);
  const [pendingClassCelebration, setPendingClassCelebration] = useState<{
    classId: string;
    code: string;
    name: string;
  } | null>(null);
  const [ownProfileBundle, setOwnProfileBundle] = useState<StudentProfileBundle | null>(null);
  const [loadingOwnProfile, setLoadingOwnProfile] = useState(false);
  const [gateDismissed, setGateDismissed] = useState(false);
  const [counts, setCounts] = useState({
    interrogationsCount: 0,
    noticesCount: 0,
    surveysCount: 0,
    newProfilesCount: 0
  });
  const prevUnseenCountRef = useRef(0);

  const selectTab = useCallback((tab: NavigationTab, options?: { replace?: boolean }) => {
    setCurrentTab(tab);
    if (typeof window === 'undefined' || getLegalRoute()) return;
    try {
      const url = new URL(window.location.href);
      if (tab === 'calendario') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', tab);
      }
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      const currUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== currUrl) {
        if (options?.replace) {
          window.history.replaceState({}, '', nextUrl);
        } else {
          window.history.pushState({}, '', nextUrl);
        }
      }
    } catch {
      // Ignore history API issues
    }
  }, []);

  // Register resilient offline queue executor once
  useEffect(() => {
    registerOfflineQueueExecutor(async (action) => {
      switch (action.type) {
        case 'ADD_EVENT':
          await eventsAdapter.addEvent(action.payload as any);
          break;
        case 'ADD_NOTICE':
          await noticesAdapter.addNotice(action.payload.notice, action.payload.userId);
          break;
        case 'ADD_SURVEY':
          await surveysAdapter.addSurvey(action.payload.survey, action.payload.userId);
          break;
        case 'VOTE_SURVEY':
          await surveysAdapter.voteSurvey(
            action.payload.surveyId,
            action.payload.optionId,
            action.payload.userId
          );
          break;
        case 'ADD_REPRESENTATION':
          await representationAdapter.addRepresentationItem(action.payload.item, action.payload.userId);
          break;
        case 'UPDATE_TIMETABLE_SLOT':
          await timetableAdapter.updateTimetableSlot(action.payload.slot, action.payload.classId);
          break;
        case 'TOGGLE_VOLUNTEER':
          await interrogationsAdapter.toggleVolunteer(action.payload.interrogationId, {
            uid: action.payload.userId,
            name: action.payload.fullName,
            avatarId: action.payload.avatarId || 'avatar-blue'
          });
          break;
        case 'SAVE_STUDENT_DETAILS':
          await studentProfileAdapter.saveStudentDetails(
            action.payload.userId,
            action.payload.viewerUserId,
            action.payload.viewerRole,
            action.payload.details
          );
          break;
      }
    });
  }, []);

  // Listen for Supabase password recovery events & URL recovery tokens
  useEffect(() => {
    const checkUrlForRecovery = () => {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      if (
        hash.includes('type=recovery') ||
        hash.includes('access_token=') ||
        search.includes('reset=true') ||
        search.includes('type=recovery')
      ) {
        setIsPasswordRecoveryActive(true);
      }
    };
    checkUrlForRecovery();

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecoveryActive(true);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  // Legal routes + URL ?tab= deep-link synchronization on Back/Forward
  useEffect(() => {
    const handleLocationChange = () => {
      setLegalRoute(getLegalRoute());
      setCurrentTab(getTabFromLocation());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Deep linking from Push Notification click via Service Worker postMessage
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === 'CLASSHUB_NAVIGATE' && data?.tab && VALID_TABS.includes(data.tab)) {
        setGateDismissed(true);
        setMobileMenuOpen(false);
        selectTab(data.tab);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
  }, [selectTab]);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setLegalRoute(getLegalRoute());
    setCurrentTab(getTabFromLocation());
  };

  const loadOwnProfile = useCallback(async () => {
    if (!currentUser || !profile?.uid || !activeClassId || pendingClassCelebration) {
      setOwnProfileBundle(null);
      return;
    }
    try {
      setLoadingOwnProfile((prev) => prev || ownProfileBundle === null);
      const data = await studentProfileAdapter.getStudentProfile(
        profile.uid,
        profile.uid,
        effectiveRole,
        activeClassId,
        currentClass?.name || profile.className
      );
      if (data.completion.percentage >= 100) {
        markProfileLocallyCompleted(profile.uid, activeClassId);
      }
      setOwnProfileBundle(data);
    } catch {
      // Do not hard-block if offline/transient error
    } finally {
      setLoadingOwnProfile(false);
    }
  }, [
    currentUser?.uid,
    profile?.uid,
    profile?.firstName,
    profile?.lastName,
    profile?.email,
    profile?.avatarId,
    activeClassId,
    pendingClassCelebration,
    effectiveRole,
    currentClass?.name,
    profile?.className
  ]);

  useEffect(() => {
    if (!currentUser || !profile?.uid || !activeClassId || pendingClassCelebration) {
      setOwnProfileBundle(null);
      setLoadingOwnProfile(false);
      return;
    }
    setLoadingOwnProfile(true);
    loadOwnProfile();
  }, [currentUser?.uid, profile?.uid, activeClassId, pendingClassCelebration, loadOwnProfile]);

  const updateCounts = useCallback(async () => {
    if (!activeClassId) return;
    try {
      const [inters, nots, surs, directory] = await Promise.all([
        interrogationsAdapter.getInterrogations(activeClassId),
        noticesAdapter.getNotices(activeClassId),
        surveysAdapter.getSurveys(activeClassId),
        isAdmin && profile?.uid
          ? studentProfileAdapter.getClassStudentsDirectory(activeClassId, effectiveRole).catch(() => [])
          : Promise.resolve([])
      ]);

      const unseenProfiles =
        isAdmin && profile?.uid
          ? getUnseenCompletedStudents(directory, profile.uid, activeClassId)
          : [];

      if (
        isAdmin &&
        unseenProfiles.length > prevUnseenCountRef.current &&
        prevUnseenCountRef.current > 0
      ) {
        const latest = unseenProfiles[unseenProfiles.length - 1];
        showToast(`Nuova scheda studente ricevuta: ${latest.fullName}`);
      }
      prevUnseenCountRef.current = unseenProfiles.length;

      setCounts({
        interrogationsCount: inters.filter(i => i.status === 'OPEN').length,
        noticesCount: nots.filter(n => n.priority === 'HIGH').length,
        surveysCount: surs.filter(s => s.status === 'OPEN').length,
        newProfilesCount: unseenProfiles.length
      });
    } catch {
      // Fallback
    }
  }, [activeClassId, isAdmin, profile?.uid, effectiveRole, showToast]);

  useEffect(() => {
    updateCounts();
    if (profile?.uid && activeClassId) {
      processScheduledReminders(profile).catch(() => {});
    }
  }, [activeClassId, profile?.uid, updateCounts]);

  // Notify and refresh counters/profile whenever offline queue finishes syncing
  useEffect(() => {
    const handleOfflineSynced = (evt: Event) => {
      const detail = (evt as CustomEvent<{ syncedCount?: number; remainingCount?: number }>).detail;
      const synced = detail?.syncedCount || 0;
      if (synced > 0) {
        showToast(
          synced === 1
            ? '1 modifica offline sincronizzata sul cloud!'
            : `${synced} modifiche offline sincronizzate sul cloud!`,
          'success'
        );
        void loadOwnProfile();
        void updateCounts();
      }
    };
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleOfflineSynced);
    return () => window.removeEventListener(OFFLINE_SYNCED_EVENT, handleOfflineSynced);
  }, [showToast, loadOwnProfile, updateCounts]);

  // Real-time listeners for profile completion & Admin arrival badge updates
  useEffect(() => {
    const handleProfileSync = () => {
      loadOwnProfile();
      updateCounts();
    };
    const handleSeenChanged = () => {
      updateCounts();
    };

    window.addEventListener('classhub-profile-updated', handleProfileSync);
    window.addEventListener('classhub-profile-completed', handleProfileSync);
    window.addEventListener('classhub-admin-profiles-seen', handleSeenChanged);

    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
    if (isAdmin && activeClassId && isSupabaseConfigured && supabase) {
      channel = supabase
        .channel(`app-admin-profiles-${activeClassId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_profiles' },
          () => updateCounts()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_family_contacts' },
          () => updateCounts()
        )
        .subscribe();
    }

    return () => {
      window.removeEventListener('classhub-profile-updated', handleProfileSync);
      window.removeEventListener('classhub-profile-completed', handleProfileSync);
      window.removeEventListener('classhub-admin-profiles-seen', handleSeenChanged);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [isAdmin, activeClassId, loadOwnProfile, updateCounts]);

  // 0. Public Legal Pages (Accessible without authentication)
  if (legalRoute === 'privacy') {
    return <PrivacyPage onBack={() => navigateTo('/')} />;
  }
  if (legalRoute === 'terms') {
    return <TermsPage onBack={() => navigateTo('/')} />;
  }

  // 1. Loading State
  if (loading) {
    return (
      <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-4">
          <ClassHubLogo size="xl" className="animate-pulse" />
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
            <span>Caricamento ClassHub...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated User -> Login / Register Screen
  if (!currentUser) {
    return (
      <>
        <AuthPage />
        {isPasswordRecoveryActive && (
          <UpdatePasswordModal
            onSuccess={() => {
              setIsPasswordRecoveryActive(false);
              window.history.replaceState({}, '', '/');
            }}
          />
        )}
      </>
    );
  }

  // 3. Authenticated User without Class (or pending class creation celebration) -> Class Onboarding
  if (!profile?.classId || pendingClassCelebration) {
    return (
      <>
        <ClassOnboardingPage
          initialSuccessInfo={pendingClassCelebration}
          onClassCreated={(info) => setPendingClassCelebration(info)}
          onComplete={() => setPendingClassCelebration(null)}
        />
        {isPasswordRecoveryActive && (
          <UpdatePasswordModal
            onSuccess={() => {
              setIsPasswordRecoveryActive(false);
              window.history.replaceState({}, '', '/');
            }}
          />
        )}
      </>
    );
  }

  // 3.5 Initial profile completion check
  if (loadingOwnProfile && !ownProfileBundle) {
    return (
      <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-[#F7F8FA]">
        <div className="flex flex-col items-center gap-4">
          <ClassHubLogo size="xl" className="animate-pulse" />
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
            <span>Verifica profilo studente...</span>
          </div>
        </div>
      </div>
    );
  }

  const isProfileComplete =
    (ownProfileBundle && ownProfileBundle.completion.percentage >= 100) ||
    isProfileLocallyCompleted(profile.uid, activeClassId);

  // 3.6 Mandatory Profile Completion Gate upon entering app when incomplete
  if (!gateDismissed && !isProfileComplete && ownProfileBundle && ownProfileBundle.completion.percentage < 100) {
    return (
      <div className="min-h-screen w-screen bg-[#F7F8FA] text-[#0F172A] font-sans antialiased flex flex-col overflow-y-auto">
        {isPasswordRecoveryActive && (
          <UpdatePasswordModal
            onSuccess={() => {
              setIsPasswordRecoveryActive(false);
              window.history.replaceState({}, '', '/');
            }}
          />
        )}

        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3.5 sticky top-0 z-20">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ClassHubLogo size="sm" />
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 truncate">
                  {currentClass?.name || profile.className || 'ClassHub'}
                </h1>
                <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGateDismissed(true);
                  selectTab('calendario');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200/90 transition cursor-pointer"
                title="Chiudi notifica ed entra nell'app"
              >
                <X className="w-3.5 h-3.5 text-slate-500" />
                <span>Chiudi notifica ed entra</span>
              </button>

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200/90 transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Esci</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8">
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Richiesta obbligatoria</span>
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Completa il tuo profilo studente
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Prima di accedere alla classe, completa tutti i dati richiesti. Al salvataggio finale la scheda verrà inviata automaticamente all'Admin della classe e questa richiesta non apparirà più nella Home.
              </p>
            </div>

            <StudentProfileModule
              bundle={ownProfileBundle}
              viewerUserId={profile.uid}
              viewerRole={effectiveRole}
              initialStep={getFirstIncompleteModuleStep(ownProfileBundle)}
              mandatory={true}
              onRefreshProfile={loadOwnProfile}
              onIdentitySaved={async () => {
                await refreshUserProfile();
              }}
              onEmailSaved={async () => {
                await refreshUserProfile();
              }}
              onClose={() => {
                setGateDismissed(true);
                selectTab('calendario');
              }}
              onCompleted={async () => {
                markProfileLocallyCompleted(profile.uid, activeClassId);
                setGateDismissed(true);
                await loadOwnProfile();
                await updateCounts();
                selectTab('calendario');
                showToast("Profilo completato, salvato e inviato all'Admin!");
              }}
              onNotify={(msg) => showToast(msg)}
            />
          </div>
        </main>
      </div>
    );
  }

  // 4. Authenticated User with Class & Complete Profile -> Full ClassHub Workspace (Default Home: Calendario)
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F7F8FA] text-[#0F172A] font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
      {/* Update Password Modal from email reset flow */}
      {isPasswordRecoveryActive && (
        <UpdatePasswordModal
          onSuccess={() => {
            setIsPasswordRecoveryActive(false);
            window.history.replaceState({}, '', '/');
          }}
        />
      )}

      {/* Main App Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Desktop & Tablet Sidebar (Column 1) */}
        <div className="hidden lg:block h-full">
          <Sidebar
            currentTab={currentTab}
            onSelectTab={(tab) => selectTab(tab)}
            counts={counts}
          />
        </div>

        {/* Mobile Slide-in Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ type: 'spring', damping: 25, stiffness: 280 }}
                className="relative w-72 max-w-[80vw] h-full bg-white z-10 shadow-2xl flex flex-col"
              >
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-extrabold text-slate-800 text-sm">Spazi di Classe</span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <Sidebar
                    currentTab={currentTab}
                    onSelectTab={(tab) => {
                      selectTab(tab);
                      setMobileMenuOpen(false);
                    }}
                    onActionCloseDrawer={() => setMobileMenuOpen(false)}
                    counts={counts}
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Dynamic Space View (Home = Calendario) */}
        <div className="flex-1 flex flex-col h-full overflow-hidden pb-20 lg:pb-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col h-full overflow-hidden"
            >
              {currentTab === 'calendario' && (
                <CalendarHome
                  ownProfile={ownProfileBundle}
                  onRefreshOwnProfile={loadOwnProfile}
                  onOpenInterrogationsTab={() => selectTab('interrogazioni')}
                  onOpenProfileModule={(step?: ProfileModuleStep) => {
                    setProfileModuleTargetStep(step);
                    setOpenProfileModuleSignal(true);
                    selectTab('profilo');
                  }}
                />
              )}
              {currentTab === 'interrogazioni' && <InterrogationsPage />}
              {currentTab === 'orario' && <TimetablePage />}
              {currentTab === 'avvisi' && <NoticesPage />}
              {currentTab === 'materiali' && <MaterialsPage />}
              {currentTab === 'sondaggi' && <SurveysPage />}
              {currentTab === 'rappresentanza' && <RepresentationPage />}
              {currentTab === 'profilo' && (
                <StudentProfilePage
                  autoOpenModule={openProfileModuleSignal}
                  initialModuleStep={profileModuleTargetStep}
                  onProfileSynced={async () => {
                    await loadOwnProfile();
                    await updateCounts();
                  }}
                  onConsumedAutoOpen={() => {
                    setOpenProfileModuleSignal(false);
                    setProfileModuleTargetStep(undefined);
                  }}
                />
              )}
              {currentTab === 'studenti' && (
                <AdminStudentsPage onProfilesSeen={updateCounts} />
              )}
              {currentTab === 'controllo' && <ClassControlPage />}
              {currentTab === 'account' && <AccountPage />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile Bottom Navigation for iPhone */}
      <MobileNavigation
        currentTab={currentTab}
        onSelectTab={(tab) => selectTab(tab)}
        onOpenMenu={() => setMobileMenuOpen(true)}
        counts={counts}
      />

      {isPasswordRecoveryActive && (
        <UpdatePasswordModal
          onSuccess={() => {
            setIsPasswordRecoveryActive(false);
            window.history.replaceState({}, '', '/');
          }}
        />
      )}

      {/* Offline Connectivity Notification */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>
          <AppContent />
        </ConfirmProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
