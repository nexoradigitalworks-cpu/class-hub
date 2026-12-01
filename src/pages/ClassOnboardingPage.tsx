import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  Users,
  PlusCircle,
  ArrowRight,
  ArrowLeft,
  Key,
  Check,
  Copy,
  AlertCircle,
  Loader2,
  LogOut,
  School
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AvatarIcon } from '../components/AvatarIcon';
import { ClassHubLogo } from '../components/ClassHubLogo';

type OnboardingStep = 'select' | 'join' | 'create' | 'created_success' | 'joined_success';

interface ClassOnboardingPageProps {
  initialSuccessInfo?: { classId: string; code: string; name: string } | null;
  onClassCreated?: (info: { classId: string; code: string; name: string }) => void;
  onComplete?: () => void;
}

export const ClassOnboardingPage: React.FC<ClassOnboardingPageProps> = ({
  initialSuccessInfo = null,
  onClassCreated,
  onComplete
}) => {
  const { profile, joinClass, createClass, logout } = useAuth();

  const [step, setStep] = useState<OnboardingStep>(
    initialSuccessInfo ? 'created_success' : 'select'
  );
  const [classCode, setClassCode] = useState('');
  const [className, setClassName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [academicYear, setAcademicYear] = useState('2026/2027');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdClassInfo, setCreatedClassInfo] = useState<{
    classId: string;
    code: string;
    name: string;
  } | null>(initialSuccessInfo);
  const [joinedClassInfo, setJoinedClassInfo] = useState<{
    className: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const clearError = () => setError(null);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    const clean = classCode.trim().toUpperCase();
    if (!clean) {
      setError('Inserisci il codice della classe.');
      return;
    }

    try {
      setLoading(true);
      const res = await joinClass(clean);
      const targetClassName = res?.className || 'Classe';
      setJoinedClassInfo({ className: targetClassName });
      setStep('joined_success');
    } catch (err: any) {
      setError(err?.message || 'Codice classe non valido. Controlla il codice e riprova.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    const clean = className.trim();
    if (!clean) {
      setError('Inserisci il nome della classe.');
      return;
    }

    try {
      setLoading(true);
      const res = await createClass(clean, schoolName, academicYear);
      setCreatedClassInfo(res);
      setStep('created_success');
      if (onClassCreated) {
        onClassCreated(res);
      }
    } catch (err: any) {
      setError(err?.message || 'Errore durante la creazione della classe. Riprova.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (createdClassInfo?.code) {
      navigator.clipboard.writeText(createdClassInfo.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-between p-4 sm:p-6 bg-[#F7F8FA] text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      {/* Top Bar */}
      <header className="w-full max-w-4xl flex items-center justify-between py-2 px-1">
        <div className="flex items-center gap-2.5">
          <ClassHubLogo size="xs" />
          <span className="font-bold text-base tracking-tight text-slate-900">ClassHub</span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/80">
            <AvatarIcon avatarId={profile?.avatarId || 'avatar-blue'} size="xs" />
            <span className="text-xs font-semibold text-slate-700 hidden sm:inline">
              {profile?.firstName} {profile?.lastName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100/80 border border-slate-200/80 transition cursor-pointer"
            title="Esci dall'account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Esci</span>
          </button>
        </div>
      </header>

      {/* Main Centered Surface */}
      <main className="w-full max-w-[440px] my-auto py-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(15,23,42,0.05)] border border-slate-200/80">
          <AnimatePresence mode="wait">
            {/* STEP 1: SELECT */}
            {step === 'select' && (
              <motion.div
                key="step-select"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                <div className="text-center space-y-1.5">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] mb-2">
                    <School className="w-6 h-6" />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                    Inizia con la tua classe
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Entra in una classe esistente tramite codice oppure crea un nuovo spazio.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setStep('join');
                    }}
                    className="w-full p-4 rounded-2xl border border-slate-200/90 hover:border-blue-400 bg-slate-50/40 hover:bg-blue-50/30 transition text-left group flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#2563EB] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition">
                          Unisciti a una classe
                        </h3>
                        <p className="text-xs text-slate-500">
                          Usa il codice fornito dal tuo rappresentante
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] transition group-hover:translate-x-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setStep('create');
                    }}
                    className="w-full p-4 rounded-2xl border border-slate-200/90 hover:border-purple-400 bg-slate-50/40 hover:bg-purple-50/30 transition text-left group flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition">
                        <PlusCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition">
                          Crea una classe
                        </h3>
                        <p className="text-xs text-slate-500">
                          Avvia lo spazio della sezione e genera il codice
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition group-hover:translate-x-0.5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: JOIN */}
            {step === 'join' && (
              <motion.div
                key="step-join"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setStep('select');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition mb-3 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Indietro</span>
                  </button>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Unisciti alla tua classe
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Inserisci il codice alfanumerico della classe.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleJoinClass} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Codice classe
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={classCode}
                        onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                        placeholder="Es. ABC123"
                        maxLength={12}
                        required
                        disabled={loading}
                        autoFocus
                        className="block w-full min-w-0 max-w-full box-border min-h-[48px] pl-10 pr-10 py-2.5 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-base sm:text-lg font-mono font-bold tracking-widest text-slate-900 placeholder:text-slate-300 placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 text-center uppercase transition"
                      />
                      <Key className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !classCode.trim()}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifica codice...</span>
                      </>
                    ) : (
                      <>
                        <span>Continua</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </motion.div>
            )}

            {/* STEP 3: CREATE */}
            {step === 'create' && (
              <motion.div
                key="step-create"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setStep('select');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition mb-3 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Indietro</span>
                  </button>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Crea la tua classe
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Inserisci i dettagli per avviare il nuovo spazio.
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleCreateClass} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nome della classe *
                    </label>
                    <input
                      type="text"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="Es. 4° Liceo Scientifico A"
                      required
                      disabled={loading}
                      autoFocus
                      className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nome Istituto / Scuola (opzionale)
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Es. Liceo Leonardo da Vinci"
                      disabled={loading}
                      className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Anno Scolastico
                    </label>
                    <input
                      type="text"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      placeholder="2026/2027"
                      disabled={loading}
                      className="block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
                    />
                  </div>

                  <p className="p-3 bg-purple-50/70 border border-purple-200/60 rounded-xl text-xs text-purple-900 leading-relaxed">
                    Come creatore riceverai il ruolo di <strong>Admin</strong> per gestire permessi e iscritti.
                  </p>

                  <button
                    type="submit"
                    disabled={loading || !className.trim()}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-purple-600 hover:bg-purple-700 active:scale-[0.99] text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creazione classe...</span>
                      </>
                    ) : (
                      <>
                        <span>Crea classe</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </motion.div>
            )}

            {/* STEP 4: CREATED SUCCESS */}
            {step === 'created_success' && createdClassInfo && (
              <motion.div
                key="step-success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="text-center space-y-5"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mx-auto">
                  <Check className="w-7 h-7 stroke-[2.5]" />
                </div>

                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Classe creata
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    La tua classe <strong className="text-slate-800">{createdClassInfo.name}</strong> è pronta.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-center space-y-2">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                    Codice classe
                  </span>

                  <div className="flex items-center justify-center gap-2">
                    <span className="font-mono text-2xl font-bold tracking-widest text-slate-900 select-all tabular-nums">
                      {createdClassInfo.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition cursor-pointer"
                      title="Copia codice"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {copied && (
                    <p className="text-[11px] font-semibold text-emerald-600">
                      Codice copiato negli appunti!
                    </p>
                  )}
                </div>

                <p className="text-xs text-slate-500 leading-relaxed px-2">
                  Condividi questo codice con i tuoi compagni per permettere loro di accedere.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    if (onComplete) {
                      onComplete();
                    } else {
                      window.location.reload();
                    }
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continua a ClassHub</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {/* STEP 5: JOINED SUCCESS */}
            {step === 'joined_success' && (
              <motion.div
                key="step-joined-success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="text-center space-y-6"
              >
                <div className="relative inline-flex items-center justify-center mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-blue-100 text-[#2563EB] flex items-center justify-center">
                    <GraduationCap className="w-8 h-8" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#2563EB]">Iscrizione completata</p>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    {profile?.firstName ? `Benvenuto, ${profile.firstName}` : 'Benvenuto'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Ti sei unito con successo alla tua classe.
                  </p>
                </div>

                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 text-left space-y-3">
                  <div className="flex items-center gap-3">
                    <AvatarIcon avatarId={profile?.avatarId || 'avatar-blue'} size="md" />
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Studente
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {profile?.firstName} {profile?.lastName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                      <School className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] block">
                        Classe assegnata
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {joinedClassInfo?.className || profile?.className || 'La tua Classe'}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onComplete) {
                      onComplete();
                    } else {
                      window.location.reload();
                    }
                  }}
                  className="w-full min-h-[44px] py-3 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white font-semibold rounded-xl text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Entra nella tua Classe</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center py-3 text-[11px] text-slate-400 space-y-1">
        <div>ClassHub © 2026</div>
        <div className="flex items-center justify-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => {
              window.history.pushState({}, '', '/privacy');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="hover:text-slate-600 transition cursor-pointer"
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
            className="hover:text-slate-600 transition cursor-pointer"
          >
            Termini di Servizio
          </button>
        </div>
      </footer>
    </div>
  );
};
