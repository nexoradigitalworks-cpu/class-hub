import React, { useState, useEffect } from 'react';
import {
  Mail,
  School,
  ShieldCheck,
  Key,
  LogOut,
  Check,
  UserCog,
  Terminal,
  Save,
  Edit3,
  BellRing,
  BellOff,
  Smartphone,
  Send,
  AlertCircle,
  CheckCircle2,
  Sliders,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AvatarIcon } from '../components/AvatarIcon';
import { ROLE_LABELS } from '../utils/theme';
import { isPlaceholderFirstName, isPlaceholderLastName } from '../utils/profileCompletion';
import { useWebPush } from '../utils/useWebPush';
import {
  Button,
  InlineAlert,
  PageHeader,
  PageShell,
  SectionLabel,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const AccountPage: React.FC = () => {
  const {
    profile,
    currentClass,
    userMemberships,
    logout,
    updateProfileName,
    isDeveloperModeActive,
    developerSimulationRole,
    setDeveloperSimulationRole
  } = useAuth();

  const [copied, setCopied] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [firstName, setFirstName] = useState(() =>
    isPlaceholderFirstName(profile?.firstName) ? '' : (profile?.firstName || '')
  );
  const [lastName, setLastName] = useState(() =>
    isPlaceholderLastName(profile?.lastName) ? '' : (profile?.lastName || '')
  );
  const [savingName, setSavingName] = useState(false);
  const [nameSavedMessage, setNameSavedMessage] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const {
    isSupported: pushSupported,
    isSubscribed: pushSubscribed,
    permission: pushPermission,
    loading: pushLoading,
    isIOS,
    isStandalone,
    preferences: pushPrefs,
    updatePreferences,
    subscribeToPush,
    unsubscribeFromPush,
    sendTestNotification
  } = useWebPush();

  const [testingPush, setTestingPush] = useState(false);
  const [testPushMessage, setTestPushMessage] = useState<{ success: boolean; text: string } | null>(
    null
  );

  const handleTogglePush = async () => {
    if (!pushSupported) return;
    if (pushSubscribed) {
      await unsubscribeFromPush();
    } else {
      await subscribeToPush();
    }
  };

  const handleTestPush = async () => {
    setTestingPush(true);
    setTestPushMessage(null);
    const res = await sendTestNotification();
    setTestPushMessage({ success: res.success, text: res.message });
    setTestingPush(false);
    setTimeout(() => setTestPushMessage(null), 4000);
  };

  useEffect(() => {
    if (profile) {
      setFirstName(isPlaceholderFirstName(profile.firstName) ? '' : (profile.firstName || ''));
      setLastName(isPlaceholderLastName(profile.lastName) ? '' : (profile.lastName || ''));
    }
  }, [profile?.firstName, profile?.lastName]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    if (!firstName.trim() || isPlaceholderFirstName(firstName)) {
      setNameError('Inserisci un nome valido.');
      return;
    }
    try {
      setSavingName(true);
      await updateProfileName(firstName, lastName);
      setNameSavedMessage(true);
      setTimeout(() => setNameSavedMessage(false), 3000);
    } catch (err: any) {
      setNameError(err?.message || 'Errore durante il salvataggio del nome.');
    } finally {
      setSavingName(false);
    }
  };

  const currentRoleInfo = ROLE_LABELS[profile?.role || 'STUDENT'];
  const effectiveRoleInfo = isDeveloperModeActive
    ? ROLE_LABELS[developerSimulationRole] || ROLE_LABELS.ADMIN
    : currentRoleInfo;

  const classCode = currentClass?.code || 'CODICE';
  const className = currentClass?.name || profile?.className || 'Classe';

  const handleCopyCode = () => {
    if (classCode) {
      navigator.clipboard.writeText(classCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <PageShell maxWidth="md">
      <PageHeader
        meta="Impostazioni & Sessione"
        title="Impostazioni & Account"
        subtitle="Gestisci il nome account, le notifiche push, la classe attiva e la sessione su questo dispositivo."
      />

      {/* Profile Identity Card */}
      <SurfaceCard>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <AvatarIcon avatarId={profile?.avatarId || 'avatar-blue'} size="lg" />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900 truncate">
                {(isPlaceholderFirstName(profile?.firstName) ? '' : profile?.firstName) || 'Studente'}{' '}
                {isPlaceholderLastName(profile?.lastName) ? '' : profile?.lastName}
              </h2>
              <span className="text-xs font-semibold text-[#2563EB]">
                · {effectiveRoleInfo.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile?.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{className}</span>
              </span>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Edit Account Name */}
      <SurfaceCard className="space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
            <Edit3 className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Nome Account</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Visibile nei registri di classe, negli avvisi e nelle liste dei volontari.
            </p>
          </div>
        </div>

        <form noValidate onSubmit={handleSaveName} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
            <div className="w-full min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nome</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                required
                className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200/90 text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                placeholder="Il tuo nome"
              />
            </div>
            <div className="w-full min-w-0">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Cognome</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 rounded-xl border border-slate-200/90 text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                placeholder="Il tuo cognome"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {nameError ? (
              <span className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                {nameError}
              </span>
            ) : nameSavedMessage ? (
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                Modifiche salvate
              </span>
            ) : (
              <span />
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={savingName}
              icon={<Save className="w-3.5 h-3.5" />}
            >
              Salva Nome
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {/* Developer Mode Role Simulator (If Active) */}
      {isDeveloperModeActive && (
        <SurfaceCard className="border-amber-200 bg-amber-50/40 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-amber-950">Simulatore Ruolo</h3>
              <p className="text-xs text-amber-800">
                Ruolo simulato attivo: <strong>{effectiveRoleInfo.title}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setDeveloperSimulationRole('ADMIN')}
              className={`p-3 rounded-xl text-xs font-semibold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer border ${
                developerSimulationRole === 'ADMIN'
                  ? 'bg-purple-600 text-white border-purple-700'
                  : 'bg-white text-slate-700 border-amber-200/80 hover:bg-amber-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>

            <button
              type="button"
              onClick={() => setDeveloperSimulationRole('CONTROLLER')}
              className={`p-3 rounded-xl text-xs font-semibold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer border ${
                developerSimulationRole === 'CONTROLLER'
                  ? 'bg-[#2563EB] text-white border-blue-700'
                  : 'bg-white text-slate-700 border-amber-200/80 hover:bg-amber-50'
              }`}
            >
              <UserCog className="w-4 h-4" />
              <span>Controller</span>
            </button>

            <button
              type="button"
              onClick={() => setDeveloperSimulationRole('STUDENT')}
              className={`p-3 rounded-xl text-xs font-semibold transition flex flex-col items-center justify-center gap-1.5 cursor-pointer border ${
                developerSimulationRole === 'STUDENT'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-amber-200/80 hover:bg-amber-50'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Student</span>
            </button>
          </div>
        </SurfaceCard>
      )}

      {/* Active Class & Memberships */}
      <SurfaceCard padding="none" className="overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <SectionLabel>Classe Attiva</SectionLabel>
            <p className="text-base font-bold text-slate-900 mt-0.5">{className}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Key className="w-3.5 h-3.5" />}
            onClick={handleCopyCode}
          >
            {copied ? 'Copiato' : classCode}
          </Button>
        </div>

        {userMemberships.length > 0 && (
          <div className="divide-y divide-slate-100">
            {userMemberships.map((m) => (
              <div
                key={m.classId}
                className={`px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 ${
                  currentClass?.id === m.classId ? 'bg-blue-50/40' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {m.className.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-slate-900 truncate">{m.className}</h4>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Codice {m.classCode}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-600 shrink-0">
                  {ROLE_LABELS[m.role]?.title || m.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Push Notifications & Preferences */}
      <SurfaceCard className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                pushSubscribed ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {pushSubscribed ? <BellRing className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900">Notifiche Push Web</h3>
                <span
                  className={`text-[11px] font-semibold ${
                    !pushSupported
                      ? 'text-slate-400'
                      : pushPermission === 'denied'
                        ? 'text-rose-600'
                        : pushSubscribed
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                  }`}
                >
                  ·{' '}
                  {!pushSupported
                    ? 'Non supportate'
                    : pushPermission === 'denied'
                      ? 'Permesso negato'
                      : pushSubscribed
                        ? 'Attive'
                        : 'Disattivate'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Avvisi per verifiche, interrogazioni, circolari e promemoria.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTogglePush}
            disabled={!pushSupported || pushLoading || pushPermission === 'denied'}
            className={`w-12 h-7 rounded-full transition-colors relative p-1 shrink-0 self-start sm:self-auto ${
              pushSubscribed ? 'bg-purple-600' : 'bg-slate-300'
            } ${
              !pushSupported || pushLoading || pushPermission === 'denied'
                ? 'cursor-not-allowed opacity-60'
                : 'cursor-pointer'
            }`}
            title={!pushSupported ? 'Non supportato' : 'Attiva o disattiva notifiche push'}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform shadow-xs ${
                pushSubscribed ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {isIOS && !isStandalone && (
          <InlineAlert tone="info" title="Requisiti su iPhone / iPad (iOS 16.4+)">
            <div className="space-y-1.5 mt-1">
              <p className="flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>Installa ClassHub sulla Schermata Home per ricevere le notifiche iOS:</span>
              </p>
              <ol className="list-decimal list-inside space-y-0.5 pl-1">
                <li>
                  Tocca <strong>Condividi</strong> nella barra di Safari.
                </li>
                <li>
                  Seleziona <strong>«Aggiungi alla schermata Home»</strong>.
                </li>
                <li>Apri ClassHub dall'icona creata e attiva le notifiche qui.</li>
              </ol>
            </div>
          </InlineAlert>
        )}

        {pushPermission === 'denied' && (
          <InlineAlert tone="danger" title="Permessi notifiche bloccati nel browser">
            Abilita le notifiche dalle impostazioni del sito nella barra degli indirizzi del browser.
          </InlineAlert>
        )}

        {pushSubscribed && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Sliders className="w-3.5 h-3.5 text-purple-600" />
              <span>Categorie di notifica</span>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden text-xs">
              {[
                { key: 'verifiche' as const, label: 'Compiti & Verifiche' },
                { key: 'interrogazioni' as const, label: 'Interrogazioni & Volontari' },
                { key: 'eventi' as const, label: 'Eventi & Assemblee' },
                { key: 'avvisi' as const, label: 'Avvisi di Classe' },
                { key: 'promemoria' as const, label: 'Promemoria Giorno Prima & Mattina' },
                { key: 'materiali' as const, label: 'Materiali Didattici' },
                { key: 'sondaggi' as const, label: 'Sondaggi & Rappresentanza' }
              ].map((item) => (
                <label
                  key={item.key}
                  className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-slate-50/70 transition bg-white"
                >
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={pushPrefs[item.key]}
                    onChange={(e) => updatePreferences({ [item.key]: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                loading={testingPush}
                icon={<Send className="w-3.5 h-3.5 text-purple-600" />}
                onClick={handleTestPush}
              >
                Invia Notifica di Test
              </Button>

              {testPushMessage && (
                <span
                  className={`text-xs font-semibold flex items-center gap-1.5 ${
                    testPushMessage.success ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {testPushMessage.success ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  {testPushMessage.text}
                </span>
              )}
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Session & Logout */}
      <SurfaceCard className="border-rose-200/70 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Sessione</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Disconnetti il tuo account da questo dispositivo.
          </p>
        </div>

        {showLogoutConfirm ? (
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3">
            <p className="text-xs font-semibold text-rose-900">
              Confermi di voler uscire da ClassHub?
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                className="!bg-rose-600 hover:!bg-rose-700"
                icon={<LogOut className="w-3.5 h-3.5" />}
                onClick={() => logout()}
              >
                Esci ora
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Annulla
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="danger"
            size="md"
            icon={<LogOut className="w-4 h-4" />}
            onClick={() => setShowLogoutConfirm(true)}
          >
            Esci dall'Account
          </Button>
        )}
      </SurfaceCard>

      {/* Legal Footer */}
      <div className="text-center pt-1 text-xs text-slate-400 space-y-1">
        <p className="font-medium text-slate-500">ClassHub © 2026</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              window.history.pushState({}, '', '/privacy');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="hover:text-slate-600 hover:underline cursor-pointer"
          >
            Privacy Policy
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => {
              window.history.pushState({}, '', '/terms');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="hover:text-slate-600 hover:underline cursor-pointer"
          >
            Termini di Servizio
          </button>
        </div>
      </div>
    </PageShell>
  );
};
