import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Vote, Plus, Trash2, Lock, Unlock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { surveysAdapter } from '../services/adapters';
import { Survey } from '../types';
import { CreateSurveyModal } from '../components/CreateSurveyModal';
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
  PageShell
} from '../components/ui/DesignSystem';

export const SurveysPage: React.FC = () => {
  const { profile, currentClass, isController, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const list = await surveysAdapter.getSurveys(targetClassId, profile.uid);
      setSurveys(list);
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

  const handleVote = async (surveyId: string, optionId: string) => {
    if (!profile) return;
    const previousSurveys = surveys;
    const targetSurvey = surveys.find((s) => s.id === surveyId);

    setSurveys((prev) =>
      prev.map((s) => {
        if (s.id !== surveyId) return s;
        let alreadyVotedOptionId: string | null = null;
        s.options.forEach((opt) => {
          if (opt.votedUserIds?.includes(profile.uid)) {
            alreadyVotedOptionId = opt.id;
          }
        });

        const updatedOptions = s.options.map((opt) => {
          let userIds = [...(opt.votedUserIds || [])];
          let votes = opt.votesCount;
          if (alreadyVotedOptionId && opt.id === alreadyVotedOptionId) {
            userIds = userIds.filter((id) => id !== profile.uid);
            votes = Math.max(0, votes - 1);
          }
          if (opt.id === optionId) {
            if (!userIds.includes(profile.uid)) {
              userIds.push(profile.uid);
              votes += 1;
            }
          }
          return { ...opt, votesCount: votes, votedUserIds: userIds };
        });

        const totalVotes = updatedOptions.reduce((acc, o) => acc + o.votesCount, 0);
        return { ...s, options: updatedOptions, totalVotes };
      })
    );

    try {
      await surveysAdapter.voteSurvey(surveyId, optionId, profile.uid);
      showToast('Voto registrato con successo!');
      await loadData();
    } catch (err: any) {
      if (isOfflineOrNetworkError(err)) {
        enqueueOfflineAction(
          'VOTE_SURVEY',
          `Voto "${targetSurvey?.title || 'Sondaggio'}"`,
          { surveyId, optionId, userId: profile.uid }
        );
        showToast('Offline: voto salvato in coda, verrà inviato al ripristino della rete.', 'info');
        return;
      }
      setSurveys(previousSurveys);
      showToast(err.message || 'Errore nella registrazione del voto', 'error');
    }
  };

  const handleToggleStatus = async (surveyId: string, currentStatus?: 'OPEN' | 'CLOSED') => {
    if (!isController && !isAdmin) return;
    const newStatus = currentStatus === 'CLOSED' ? 'OPEN' : 'CLOSED';
    setSurveys((prev) =>
      prev.map((s) => (s.id === surveyId ? { ...s, status: newStatus } : s))
    );

    try {
      await surveysAdapter.toggleSurveyStatus(surveyId, currentStatus);
      showToast('Stato sondaggio aggiornato');
      await loadData();
    } catch (err: any) {
      await loadData();
      showToast(err.message || "Errore nell'aggiornamento dello stato", 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!isController && !isAdmin) return;
    const confirmed = await confirmAction({
      title: 'Elimina sondaggio',
      message: 'Vuoi eliminare questo sondaggio e tutti i voti raccolti?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await surveysAdapter.deleteSurvey(id);
      showToast('Sondaggio eliminato');
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Errore nell'eliminazione del sondaggio", 'error');
    }
  };

  const openCount = surveys.filter((s) => s.status !== 'CLOSED').length;

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`${surveys.length} ${surveys.length === 1 ? 'sondaggio' : 'sondaggi'} · ${openCount} aperti`}
        title="Sondaggi di Classe"
        subtitle="Votazioni rapide per decisioni su gite, recuperi, orari e iniziative della classe."
        actions={
          isController ? (
            <Button
              variant="primary"
              size="md"
              className="!bg-amber-600 hover:!bg-amber-700"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsModalOpen(true)}
            >
              Nuovo Sondaggio
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <CardGridSkeleton cards={4} columnsClass="grid-cols-1 lg:grid-cols-2" />
      ) : surveys.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {surveys.map((survey) => {
            const isClosed = survey.status === 'CLOSED';
            const totalVotes =
              survey.totalVotes || survey.options.reduce((acc, o) => acc + o.votesCount, 0);

            return (
              <div
                key={survey.id}
                className={`p-5 sm:p-6 rounded-2xl border transition bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between space-y-4 ${
                  isClosed ? 'border-slate-200/70 bg-slate-50/40' : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            isClosed ? 'text-slate-500' : 'text-emerald-700'
                          }`}
                        >
                          {isClosed ? 'Concluso' : 'Aperto'}
                        </span>
                        {survey.deadline && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-500 tabular-nums">
                              Scadenza {survey.deadline}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {survey.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600">{survey.question}</p>
                    </div>

                    {isController && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(survey.id, survey.status)}
                          className={`p-1.5 rounded-lg transition cursor-pointer ${
                            isClosed
                              ? 'text-purple-600 bg-purple-50 hover:bg-purple-100 hover:text-purple-700'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                          title={isClosed ? 'Riapri sondaggio' : 'Chiudi sondaggio'}
                        >
                          {isClosed ? (
                            <Unlock className="w-4 h-4" />
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(survey.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                          title="Elimina"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Options & Progress Bars */}
                  <div className="space-y-2">
                    {survey.options.map((opt) => {
                      const hasVoted = opt.votedUserIds?.includes(profile?.uid || '');
                      const pct = totalVotes > 0 ? Math.round((opt.votesCount / totalVotes) * 100) : 0;

                      return (
                        <motion.button
                          key={opt.id}
                          type="button"
                          disabled={isClosed}
                          whileHover={isClosed ? undefined : { y: -1 }}
                          whileTap={isClosed ? undefined : { scale: 0.99 }}
                          onClick={() => !isClosed && handleVote(survey.id, opt.id)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-colors relative overflow-hidden ${
                            isClosed ? 'cursor-default' : 'cursor-pointer hover:border-amber-300'
                          } ${
                            hasVoted
                              ? 'border-amber-400 bg-amber-50/35 font-semibold'
                              : 'border-slate-200/80 bg-slate-50/50'
                          }`}
                        >
                          <motion.div
                            initial={false}
                            animate={{ width: `${pct}%` }}
                            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                            className={`absolute inset-y-0 left-0 ${
                              hasVoted ? 'bg-amber-200/50' : 'bg-amber-100/50'
                            }`}
                          />

                          <div className="relative flex items-center justify-between gap-2 text-xs sm:text-sm z-10">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <motion.span
                                animate={{ scale: hasVoted ? [0.85, 1.08, 1] : 1 }}
                                transition={{ duration: 0.2 }}
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                  hasVoted
                                    ? 'border-amber-600 bg-amber-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {hasVoted && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                              </motion.span>
                              <span className="text-slate-900 truncate">{opt.text}</span>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                              <span>{opt.votesCount}</span>
                              <span className="text-slate-500">({pct}%)</span>
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-100 tabular-nums">
                  <span>{totalVotes} {totalVotes === 1 ? 'voto espresso' : 'voti espressi'}</span>
                  {survey.authorName && <span>Da {survey.authorName}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Vote className="w-5 h-5" />}
          title="Nessun sondaggio attivo"
          description="Quando i rappresentanti pubblicheranno una votazione per la classe, potrai esprimere qui la tua preferenza."
          action={
            isController ? (
              <Button
                variant="primary"
                size="sm"
                className="!bg-amber-600 hover:!bg-amber-700"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsModalOpen(true)}
              >
                Avvia il primo sondaggio
              </Button>
            ) : undefined
          }
        />
      )}

      <CreateSurveyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          showToast('Nuovo sondaggio aperto!');
          loadData();
        }}
      />
    </PageShell>
  );
};
