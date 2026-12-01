import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Copy,
  Users,
  Check,
  ExternalLink,
  Settings,
  GraduationCap,
  School,
  Maximize2,
  X,
  Search,
  Eye,
  Loader2,
  Bell,
  Terminal
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { UserProfile, UserRole, ClassMember } from '../types';
import { classAdapter } from '../services/adapters';
import { ROLE_LABELS } from '../utils/theme';
import { FormSelect } from '../components/ui/FormSelect';
import { ROLE_OPTIONS } from '../utils/dropdownPresets';
import { AvatarIcon } from '../components/AvatarIcon';
import { useWebPush } from '../utils/useWebPush';
import { DebugConsole } from '../components/DebugConsole';
import {
  Button,
  PageHeader,
  PageShell,
  SectionLabel,
  SurfaceCard,
  ToastBanner
} from '../components/ui/DesignSystem';

export const ClassControlPage: React.FC = () => {
  const { profile, currentClass, allMembers, isAdmin, isController, updateUserRole } = useAuth();
  const {
    isSupported,
    isSubscribed,
    subscribeToPush,
    unsubscribeFromPush,
    loading: pushLoading
  } = useWebPush();

  const [searchMember, setSearchMember] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showProjectorModal, setShowProjectorModal] = useState(false);
  const [showDebugConsole, setShowDebugConsole] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);

  const [allowSelfJoin, setAllowSelfJoin] = useState(currentClass?.allowSelfJoin ?? true);
  const [controllerNotices, setControllerNotices] = useState(
    currentClass?.controllerCanCreateNotices ?? true
  );
  const [lockVolunteers, setLockVolunteers] = useState(
    currentClass?.lockVolunteersOnDeadline ?? false
  );

  useEffect(() => {
    if (currentClass) {
      setAllowSelfJoin(currentClass.allowSelfJoin ?? true);
      setControllerNotices(currentClass.controllerCanCreateNotices ?? true);
      setLockVolunteers(currentClass.lockVolunteersOnDeadline ?? false);
    }
  }, [currentClass]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePushToggle = async () => {
    if (!isSupported) {
      showToast('Notifiche push non supportate da questo browser');
      return;
    }
    try {
      if (isSubscribed) {
        await unsubscribeFromPush();
        showToast('Notifiche push disattivate');
      } else {
        const vapidKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string) || '';
        const success = await subscribeToPush(vapidKey);
        if (success) {
          showToast('Notifiche push attivate con successo!');
        } else {
          showToast('Impossibile attivare: verifica i permessi del browser');
        }
      }
    } catch {
      showToast('Errore durante la configurazione delle notifiche');
    }
  };

  const classCode = currentClass?.code || 'CODICE';
  const className = currentClass?.name || profile?.className || 'La tua Classe';
  const schoolName = currentClass?.schoolName || 'Scuola Superiore';
  const academicYear = currentClass?.academicYear || '2026/2027';

  const handleCopyCode = () => {
    navigator.clipboard.writeText(classCode);
    setCopied(true);
    showToast('Codice classe copiato negli appunti!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyLink = () => {
    const inviteUrl = `${window.location.origin}/?code=${classCode}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    showToast('Link di invito copiato!');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleRoleChange = async (targetUid: string, newRole: UserRole) => {
    if (!isAdmin) {
      showToast("Solo l'Admin può modificare i ruoli della classe");
      return;
    }
    try {
      setUpdatingRoleUid(targetUid);
      await updateUserRole(targetUid, newRole);
      showToast(`Ruolo modificato in ${ROLE_LABELS[newRole].title}`);
    } catch (err: any) {
      showToast(err?.message || 'Errore durante la modifica del ruolo');
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const displayMembers: Array<ClassMember | UserProfile> =
    allMembers.length > 0 ? allMembers : profile ? [profile] : [];

  const filteredMembers = displayMembers.filter((m) => {
    if (!searchMember) return true;
    const query = searchMember.toLowerCase();
    const fullName = `${m.firstName || ''} ${m.lastName || ''}`.toLowerCase();
    return fullName.includes(query) || (m.email && m.email.toLowerCase().includes(query));
  });

  const studentsCount = displayMembers.filter((m) => m.role === 'STUDENT').length;
  const controllersCount = displayMembers.filter((m) => m.role === 'CONTROLLER').length;
  const adminsCount = displayMembers.filter((m) => m.role === 'ADMIN').length;

  return (
    <PageShell maxWidth="xl">
      <ToastBanner
        message={toastMessage}
        icon={<ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />}
      />

      <PageHeader
        meta={
          isAdmin
            ? 'Amministrazione Classe'
            : isController
              ? 'Visualizzazione Rappresentante'
              : 'Visualizzazione Studente'
        }
        title="Classe & Registro"
        subtitle={
          isAdmin
            ? 'Codice di accesso, permessi della classe ed elenco completo degli iscritti.'
            : 'Informazioni ufficiali della classe, codice invito e registro partecipanti.'
        }
        actions={
          !isAdmin ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-slate-600 border border-slate-200/80 text-xs font-medium">
              <Eye className="w-3.5 h-3.5 text-slate-400" />
              <span>Modifiche riservate all'Admin</span>
            </span>
          ) : undefined
        }
      />

      {/* Crisp Architectural Class Summary & Invite Code Surface */}
      <SurfaceCard padding="lg" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{schoolName}</span>
              <span className="text-slate-300">·</span>
              <span className="tabular-nums shrink-0">A.S. {academicYear}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {className}
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 tabular-nums">
              {displayMembers.length} iscritti · {studentsCount} studenti · {controllersCount}{' '}
              controller · {adminsCount} admin
            </p>
          </div>

          {/* Class Code Block */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 shrink-0">
            <div className="min-w-0 pr-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                Codice Classe
              </span>
              <span className="text-2xl font-mono font-bold tracking-widest text-slate-900 select-all tabular-nums">
                {classCode}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="primary"
                size="sm"
                icon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopyCode}
              >
                {copied ? 'Copiato' : 'Copia'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                icon={
                  copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <ExternalLink className="w-3.5 h-3.5" />
                  )
                }
                onClick={handleCopyLink}
              >
                Link
              </Button>

              <button
                type="button"
                onClick={() => setShowProjectorModal(true)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 flex items-center justify-center transition cursor-pointer"
                title="Mostra codice a schermo intero per LIM / proiettore"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Main Split: Settings + Members Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Class Settings (Apple Settings style hairline list) */}
        <SurfaceCard padding="none" className="lg:col-span-5 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-500" />
              <h3 className="font-bold text-sm text-slate-900">Impostazioni Classe</h3>
            </div>
            {!isAdmin && <span className="text-[11px] text-slate-400">Sola lettura</span>}
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {/* Push Toggle */}
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Notifiche Push</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Avvisi su verifiche e interrogazioni
                </p>
              </div>
              <button
                type="button"
                onClick={handlePushToggle}
                disabled={pushLoading || !isSupported}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  isSubscribed ? 'bg-[#2563EB]' : 'bg-slate-300'
                } ${!isSupported || pushLoading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                title={isSupported ? 'Attiva o disattiva notifiche push' : 'Non supportato'}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white block transition-transform shadow-xs ${
                    isSubscribed ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Allow Self Join */}
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">Iscrizione con Codice</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Consenti l'accesso tramite codice classe
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!isAdmin) {
                    showToast("Riservato all'Admin");
                    return;
                  }
                  const newVal = !allowSelfJoin;
                  setAllowSelfJoin(newVal);
                  if (currentClass?.id) {
                    try {
                      await classAdapter.updateClassSettings(currentClass.id, {
                        allowSelfJoin: newVal
                      });
                      showToast('Impostazione iscrizione aggiornata');
                    } catch (err: any) {
                      setAllowSelfJoin(!newVal);
                      showToast(err?.message || 'Errore salvataggio impostazione');
                    }
                  }
                }}
                disabled={!isAdmin}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  allowSelfJoin ? 'bg-[#2563EB]' : 'bg-slate-300'
                } ${!isAdmin ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white block transition-transform shadow-xs ${
                    allowSelfJoin ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Controller Notices */}
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">Permessi Controller</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  I controller pubblicano avvisi e circolari
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!isAdmin) {
                    showToast("Riservato all'Admin");
                    return;
                  }
                  const newVal = !controllerNotices;
                  setControllerNotices(newVal);
                  if (currentClass?.id) {
                    try {
                      await classAdapter.updateClassSettings(currentClass.id, {
                        controllerCanCreateNotices: newVal
                      });
                      showToast('Permessi controller aggiornati');
                    } catch (err: any) {
                      setControllerNotices(!newVal);
                      showToast(err?.message || 'Errore salvataggio impostazione');
                    }
                  }
                }}
                disabled={!isAdmin}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  controllerNotices ? 'bg-[#2563EB]' : 'bg-slate-300'
                } ${!isAdmin ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white block transition-transform shadow-xs ${
                    controllerNotices ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Lock Volunteers */}
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">Blocco Volontari 24h</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Blocca modifiche alle liste a 24h dall'orale
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!isAdmin) {
                    showToast("Riservato all'Admin");
                    return;
                  }
                  const newVal = !lockVolunteers;
                  setLockVolunteers(newVal);
                  if (currentClass?.id) {
                    try {
                      await classAdapter.updateClassSettings(currentClass.id, {
                        lockVolunteersOnDeadline: newVal
                      });
                      showToast('Blocco volontari aggiornato');
                    } catch (err: any) {
                      setLockVolunteers(!newVal);
                      showToast(err?.message || 'Errore salvataggio impostazione');
                    }
                  }
                }}
                disabled={!isAdmin}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  lockVolunteers ? 'bg-[#2563EB]' : 'bg-slate-300'
                } ${!isAdmin ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white block transition-transform shadow-xs ${
                    lockVolunteers ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>Studenti: <strong className="text-slate-900">{studentsCount}</strong></span>
            <span>Controller: <strong className="text-[#2563EB]">{controllersCount}</strong></span>
            <span>Admin: <strong className="text-purple-700">{adminsCount}</strong></span>
          </div>
        </SurfaceCard>

        {/* Right: Members Directory */}
        <SurfaceCard padding="none" className="lg:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2 tabular-nums">
                <Users className="w-4 h-4 text-purple-600" />
                <span>Registro Iscritti ({displayMembers.length})</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAdmin
                  ? 'Gestisci i ruoli dei partecipanti alla classe.'
                  : 'Elenco dei compagni e rappresentanti di classe.'}
              </p>
            </div>

            <div className="relative w-full sm:w-56 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Cerca studente..."
                value={searchMember}
                onChange={(e) => setSearchMember(e.target.value)}
                className="block w-full min-w-0 max-w-full box-border h-[40px] pl-9 pr-3 py-1.5 text-base sm:text-xs bg-slate-50/70 focus:bg-white border rounded-xl border-slate-200/90 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
            {filteredMembers.map((member: any) => {
              const memberUid = member.uid || member.userId;
              const isCurrentUser = memberUid === profile?.uid;
              const initials = `${member.firstName?.[0] || ''}${member.lastName?.[0] || ''}`;

              return (
                <div
                  key={memberUid}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 hover:bg-slate-50/60 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarIcon
                      avatarId={member.avatarId || 'avatar-blue'}
                      initials={initials}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {member.firstName} {member.lastName}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[11px] font-semibold text-[#2563EB] shrink-0">
                            (Tu)
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 truncate block">
                        {member.email}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center justify-between sm:justify-end gap-2 pl-11 sm:pl-0">
                    {updatingRoleUid === memberUid && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                    )}

                    {isAdmin ? (
                      <div className="w-full sm:w-40">
                        <FormSelect
                          value={member.role}
                          onChange={(val) => handleRoleChange(memberUid, val as UserRole)}
                          options={ROLE_OPTIONS}
                          compact
                        />
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-slate-600">
                        {ROLE_LABELS[member.role]?.title || member.role}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      </div>

      {/* Admin Diagnostic Console */}
      {isAdmin && (
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-500" />
              <SectionLabel>Diagnostica & Log</SectionLabel>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDebugConsole(!showDebugConsole)}
            >
              {showDebugConsole ? 'Nascondi Console' : 'Mostra Console Log'}
            </Button>
          </div>

          {showDebugConsole && <DebugConsole />}
        </div>
      )}

      {/* Projector / LIM Fullscreen Code Modal */}
      <AnimatePresence>
        {showProjectorModal && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="bg-white rounded-3xl p-8 sm:p-12 max-w-xl w-full text-center space-y-6 shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setShowProjectorModal(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="w-16 h-16 rounded-2xl bg-blue-100 text-[#2563EB] flex items-center justify-center mx-auto">
                <GraduationCap className="w-8 h-8" />
              </div>

              <div>
                <p className="text-xs uppercase font-bold tracking-widest text-[#2563EB] mb-1">
                  Accesso Classe Virtuale ClassHub
                </p>
                <h3 className="text-2xl font-bold text-slate-900">{className}</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Inserisci questo codice su ClassHub per unirti alla classe
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="font-mono text-5xl sm:text-6xl font-black tracking-widest text-[#2563EB] tabular-nums">
                  {classCode}
                </span>
              </div>

              <div className="flex items-center justify-center gap-3">
                <Button
                  variant="primary"
                  size="md"
                  icon={<Copy className="w-4 h-4" />}
                  onClick={handleCopyCode}
                >
                  {copied ? 'Copiato!' : 'Copia Codice'}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowProjectorModal(false)}
                >
                  Chiudi
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageShell>
  );
};
