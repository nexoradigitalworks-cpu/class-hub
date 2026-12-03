import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Download, Edit3, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StudentProfileBundle } from '../types';
import {
  eventsAdapter,
  interrogationsAdapter,
  studentProfileAdapter
} from '../services/adapters';
import { downloadAppleCalendarIcs } from '../utils/appleCalendar';
import {
  getFirstIncompleteModuleStep,
  markProfileLocallyCompleted,
  ProfileModuleStep
} from '../utils/profileCompletion';
import { OFFLINE_SYNCED_EVENT } from '../utils/offlineQueue';
import { StudentProfileSections } from '../components/StudentProfileSections';
import { StudentProfileModule } from '../components/StudentProfileModule';
import { ProfileSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  InlineAlert,
  PageHeader,
  PageShell,
  SurfaceCard
} from '../components/ui/DesignSystem';

interface StudentProfilePageProps {
  autoOpenModule?: boolean;
  initialModuleStep?: ProfileModuleStep;
  onConsumedAutoOpen?: () => void;
  onProfileSynced?: () => Promise<void> | void;
}

export const StudentProfilePage: React.FC<StudentProfilePageProps> = ({
  autoOpenModule = false,
  initialModuleStep,
  onConsumedAutoOpen,
  onProfileSynced
}) => {
  const {
    profile,
    currentClass,
    effectiveRole,
    refreshUserProfile
  } = useAuth();
  const { showToast } = useToast();

  const [bundle, setBundle] = useState<StudentProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingIcs, setExportingIcs] = useState(false);

  const [isModuleOpen, setIsModuleOpen] = useState(false);
  const [moduleInitialStep, setModuleInitialStep] = useState<ProfileModuleStep>(1);
  const [justCompletedBanner, setJustCompletedBanner] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!profile?.uid) return;
    try {
      setError(null);
      const data = await studentProfileAdapter.getStudentProfile(
        profile.uid,
        profile.uid,
        effectiveRole,
        profile.activeClassId || profile.classId,
        currentClass?.name || profile.className
      );
      if (data.completion.percentage >= 100) {
        markProfileLocallyCompleted(profile.uid, profile.activeClassId || profile.classId);
      }
      setBundle(data);
    } catch (err: any) {
      setError(err?.message || 'Impossibile caricare il profilo studente.');
    } finally {
      setLoading(false);
    }
  }, [
    profile?.uid,
    profile?.firstName,
    profile?.lastName,
    profile?.email,
    profile?.avatarId,
    profile?.activeClassId,
    profile?.classId,
    profile?.className,
    currentClass?.name,
    effectiveRole
  ]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    const handleSync = () => {
      void loadProfile();
    };
    window.addEventListener('classhub-profile-updated', handleSync);
    window.addEventListener('classhub-profile-completed', handleSync);
    window.addEventListener(OFFLINE_SYNCED_EVENT, handleSync);
    return () => {
      window.removeEventListener('classhub-profile-updated', handleSync);
      window.removeEventListener('classhub-profile-completed', handleSync);
      window.removeEventListener(OFFLINE_SYNCED_EVENT, handleSync);
    };
  }, [loadProfile]);

  useEffect(() => {
    if (autoOpenModule && bundle && !loading) {
      setModuleInitialStep(initialModuleStep || getFirstIncompleteModuleStep(bundle));
      setJustCompletedBanner(false);
      setIsModuleOpen(true);
      onConsumedAutoOpen?.();
    }
  }, [autoOpenModule, initialModuleStep, bundle, loading, onConsumedAutoOpen]);

  const openModuleAt = (step?: ProfileModuleStep) => {
    if (!bundle) return;
    setJustCompletedBanner(false);
    setModuleInitialStep(step || getFirstIncompleteModuleStep(bundle));
    setIsModuleOpen(true);
  };

  const handleAuthContextSync = async () => {
    await refreshUserProfile();
  };

  const handleExportAppleCalendar = async () => {
    if (!profile?.uid) return;
    const classId = profile.activeClassId || profile.classId || '';
    try {
      setExportingIcs(true);
      const [events, interrogations] = await Promise.all([
        eventsAdapter.getEvents(classId, profile.uid),
        interrogationsAdapter.getInterrogations(classId)
      ]);
      downloadAppleCalendarIcs({
        className: currentClass?.name || profile.className || 'ClassHub',
        events,
        interrogations,
        includePersonal: true
      });
      showToast('File .ics scaricato per Apple Calendar');
    } catch {
      showToast("Errore durante l'esportazione del calendario.", 'error');
    } finally {
      setExportingIcs(false);
    }
  };

  const primaryActionLabel = !bundle
    ? 'Completa il tuo profilo'
    : bundle.completion.percentage === 100
      ? 'Modifica le informazioni'
      : bundle.completion.hasStartedModule
        ? 'Continua la compilazione'
        : 'Completa il tuo profilo';

  return (
    <PageShell maxWidth="lg">
      <PageHeader
        meta={currentClass?.name || profile?.className || 'ClassHub'}
        title={isModuleOpen ? 'Modulo Profilo Studente' : 'Il mio Profilo'}
        subtitle={
          isModuleOpen
            ? 'Compila o aggiorna le sezioni passo dopo passo. Ogni passaggio viene salvato nel tuo profilo.'
            : "I tuoi dati personali, i referenti familiari e le informazioni riservate visibili solo a te e all'Admin della classe."
        }
        actions={
          !isModuleOpen && bundle ? (
            <Button
              variant={bundle.completion.percentage < 100 ? 'primary' : 'secondary'}
              size="md"
              icon={
                bundle.completion.percentage < 100 ? (
                  <ArrowRight className="w-4 h-4" />
                ) : (
                  <Edit3 className="w-3.5 h-3.5" />
                )
              }
              onClick={() => openModuleAt(bundle.completion.percentage < 100 ? undefined : 1)}
            >
              {primaryActionLabel}
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <ProfileSkeleton />
      ) : error || !bundle || !profile ? (
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" />}
          title="Profilo non disponibile"
          description={error || 'Non è stato possibile recuperare i dati del profilo.'}
          action={
            <Button variant="secondary" size="sm" onClick={loadProfile}>
              Riprova
            </Button>
          }
        />
      ) : isModuleOpen ? (
        <StudentProfileModule
          bundle={bundle}
          viewerUserId={profile.uid}
          viewerRole={effectiveRole}
          initialStep={moduleInitialStep}
          onRefreshProfile={async () => {
            await loadProfile();
            await onProfileSynced?.();
          }}
          onIdentitySaved={handleAuthContextSync}
          onEmailSaved={handleAuthContextSync}
          onClose={() => setIsModuleOpen(false)}
          onCompleted={async () => {
            await loadProfile();
            await onProfileSynced?.();
            setIsModuleOpen(false);
            setJustCompletedBanner(true);
            showToast("Profilo completato e inviato all'Admin");
          }}
          onNotify={(msg) => showToast(msg)}
        />
      ) : (
        <>
          {justCompletedBanner && (
            <InlineAlert tone="success" title="Profilo aggiornato">
              Le tue informazioni sono state salvate correttamente e sono subito sincronizzate con l'Admin della classe.
            </InlineAlert>
          )}

          <StudentProfileSections
            bundle={bundle}
            viewerUserId={profile.uid}
            viewerRole={effectiveRole}
            onUpdated={async () => {
              await loadProfile();
              await onProfileSynced?.();
            }}
            onIdentitySaved={handleAuthContextSync}
            onEmailSaved={handleAuthContextSync}
            onOpenModuleAtStep={(step) => openModuleAt(step)}
            onNotify={(msg) => showToast(msg)}
          />

          {/* Apple Calendar Compatibility Card */}
          <SurfaceCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Calendario Apple (.ics)
                </h3>
                <p className="text-xs text-slate-500">
                  Esporta verifiche, interrogazioni ed eventi in un file compatibile con l'app Calendario su iPhone, iPad e Mac. Nessun dato del profilo studente viene incluso.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={exportingIcs}
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportAppleCalendar}
            >
              Esporta .ics
            </Button>
          </SurfaceCard>
        </>
      )}
    </PageShell>
  );
};
