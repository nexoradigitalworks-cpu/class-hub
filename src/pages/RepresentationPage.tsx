import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Landmark, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { representationAdapter } from '../services/adapters';
import { RepresentationItem } from '../types';
import { CreateRepresentationModal } from '../components/CreateRepresentationModal';
import { FormSelect } from '../components/ui/FormSelect';
import { STATUS_OPTIONS } from '../utils/dropdownPresets';
import { OFFLINE_SYNCED_EVENT } from '../utils/offlineQueue';
import { CardGridSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const RepresentationPage: React.FC = () => {
  const { profile, currentClass, isController, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  const [items, setItems] = useState<RepresentationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const list = await representationAdapter.getRepresentationItems(targetClassId);
      setItems(list);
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

  const handleStatusChange = async (id: string, newStatus: RepresentationItem['status']) => {
    if (!isController && !isAdmin) return;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );

    try {
      await representationAdapter.updateRepresentationStatus(id, newStatus);
      showToast('Stato richiesta aggiornato');
      await loadData();
    } catch (err: any) {
      await loadData();
      showToast(err.message || "Errore nell'aggiornamento dello stato", 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!isController && !isAdmin) return;
    const confirmed = await confirmAction({
      title: 'Elimina istanza',
      message: 'Vuoi rimuovere questa istanza di rappresentanza?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await representationAdapter.deleteRepresentationItem(id);
      showToast('Voce rimossa');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Errore nella rimozione', 'error');
    }
  };

  const categoryLabels: Record<string, string> = {
    PROPOSTA: 'Proposta',
    DOMANDA_PROF: 'Richiesta a Docente',
    ASSEMBLEA: 'Punto Assemblea',
    OBIETTIVO: 'Obiettivo',
    ATTIVITA: 'Attività'
  };

  const statusMeta: Record<string, { label: string; color: string }> = {
    APPROVATO: { label: 'Approvato', color: 'text-emerald-700' },
    RESPINTO: { label: 'Respinto', color: 'text-rose-700' },
    DISCUSSO: { label: 'Discusso', color: 'text-[#2563EB]' },
    IN_CORSO: { label: 'In corso', color: 'text-amber-700' }
  };

  const filtered =
    categoryFilter === 'ALL' ? items : items.filter((i) => i.category === categoryFilter);

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`${items.length} ${items.length === 1 ? 'istanza' : 'istanze'}`}
        title="Rappresentanza di Classe"
        subtitle="Spazio di dialogo tra studenti e rappresentanti per proposte, richieste ai docenti e ordini del giorno."
        actions={
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Nuova Istanza
          </Button>
        }
      />

      {/* Interactive Category Filter Strip */}
      <SurfaceCard padding="sm">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          {[
            { id: 'ALL', label: `Tutte (${items.length})` },
            ...Object.entries(categoryLabels).map(([id, label]) => ({ id, label }))
          ].map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`relative px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#2563EB]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="rep-category-tab"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 bg-blue-50 border border-blue-200/70 rounded-xl"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Items List */}
      {loading ? (
        <CardGridSkeleton cards={4} columnsClass="grid-cols-1 md:grid-cols-2" />
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filtered.map((item) => {
            const statusInfo = statusMeta[item.status || 'IN_CORSO'] || statusMeta.IN_CORSO;

            return (
              <div
                key={item.id}
                className="p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 flex flex-col justify-between transition space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] min-w-0">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB] shrink-0" />
                      <span className="truncate">
                        {categoryLabels[item.category] || item.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isController ? (
                        <div className="w-36 sm:w-44">
                          <FormSelect
                            value={item.status || 'IN_CORSO'}
                            onChange={(val) => handleStatusChange(item.id, val as any)}
                            options={STATUS_OPTIONS}
                            compact
                          />
                        </div>
                      ) : (
                        <span className={`text-xs font-semibold ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      )}

                      {(isController || isAdmin) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Elimina"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>Presentata il {item.date}</span>
                  {item.authorName && <span>Da {item.authorName}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Landmark className="w-5 h-5" />}
          title="Nessuna istanza presente"
          description={
            categoryFilter !== 'ALL'
              ? 'Nessuna proposta trovata in questa categoria.'
              : 'Invia una proposta, un punto per l’assemblea o una richiesta ai rappresentanti di classe.'
          }
          action={
            categoryFilter !== 'ALL' ? (
              <Button variant="secondary" size="sm" onClick={() => setCategoryFilter('ALL')}>
                Mostra tutte
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsModalOpen(true)}
              >
                Nuova Istanza
              </Button>
            )
          }
        />
      )}

      <CreateRepresentationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          showToast('Nuova proposta aggiunta!');
          loadData();
        }}
      />
    </PageShell>
  );
};
