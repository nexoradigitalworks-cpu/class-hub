import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Plus, AlertTriangle, Trash2, Search, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { noticesAdapter } from '../services/adapters';
import { Notice } from '../types';
import { CreateNoticeModal } from '../components/CreateNoticeModal';
import { OFFLINE_SYNCED_EVENT } from '../utils/offlineQueue';
import { ListSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SegmentedControl,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const NoticesPage: React.FC = () => {
  const { profile, currentClass, isController, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noticeToEdit, setNoticeToEdit] = useState<Notice | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | 'HIGH' | 'NORMAL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const list = await noticesAdapter.getNotices(targetClassId);
      setNotices(list);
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

  const handleDelete = async (id: string) => {
    if (!isController && !isAdmin) return;
    const confirmed = await confirmAction({
      title: 'Elimina avviso',
      message: 'Vuoi eliminare definitivamente questo avviso dalla bacheca?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await noticesAdapter.deleteNotice(id);
      showToast('Avviso eliminato');
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Errore durante l'eliminazione", 'error');
    }
  };

  const filtered = notices.filter((n) => {
    if (priorityFilter === 'HIGH' && n.priority !== 'HIGH') return false;
    if (priorityFilter === 'NORMAL' && n.priority === 'HIGH') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    }
    return true;
  });

  const urgentCount = notices.filter((n) => n.priority === 'HIGH').length;

  return (
    <PageShell maxWidth="lg">
      <PageHeader
        meta={`${notices.length} ${notices.length === 1 ? 'comunicato' : 'comunicati'}${urgentCount > 0 ? ` · ${urgentCount} urgenti` : ''}`}
        title="Avvisi & Circolari"
        subtitle="Bacheca ufficiale per circolari scolastiche, variazioni orario e scadenze di classe."
        actions={
          isController ? (
            <Button
              variant="primary"
              size="md"
              className="!bg-rose-600 hover:!bg-rose-700"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setNoticeToEdit(null);
                setIsModalOpen(true);
              }}
            >
              Nuovo Avviso
            </Button>
          ) : undefined
        }
      />

      {/* Clean Compact Filter & Search Toolbar */}
      <SurfaceCard padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedControl
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: 'ALL', label: `Tutti (${notices.length})` },
              { value: 'HIGH', label: `Urgenti (${urgentCount})` },
              { value: 'NORMAL', label: 'Ordinari' }
            ]}
          />

          <div className="relative w-full sm:w-64 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca negli avvisi..."
              className="block w-full min-w-0 max-w-full box-border h-[42px] pl-10 pr-3.5 py-2 text-base sm:text-sm bg-slate-50/70 focus:bg-white border border-slate-200/90 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
            />
          </div>
        </div>
      </SurfaceCard>

      {/* Notices Feed */}
      {loading ? (
        <ListSkeleton rows={3} />
      ) : filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((notice) => {
            const isHigh = notice.priority === 'HIGH';

            return (
              <article
                key={notice.id}
                className={`p-5 sm:p-6 rounded-2xl border transition-colors bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 ${
                  isHigh
                    ? 'border-rose-200/90 bg-rose-50/20'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    {isHigh ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Urgente
                      </span>
                    ) : (
                      <span className="font-semibold text-[#2563EB]">Comunicazione</span>
                    )}
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500 tabular-nums">{notice.date}</span>
                    {notice.authorName && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">{notice.authorName}</span>
                      </>
                    )}
                  </div>

                  {(isController || isAdmin) && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNoticeToEdit(notice);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 rounded-lg transition cursor-pointer"
                        title="Modifica avviso"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(notice.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Elimina avviso"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {notice.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line max-w-prose">
                    {notice.content}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="Nessun avviso trovato"
          description={
            searchQuery || priorityFilter !== 'ALL'
              ? 'Nessun comunicato corrisponde ai filtri o alla ricerca impostata.'
              : 'Quando verranno pubblicate circolari o comunicazioni di classe appariranno qui.'
          }
          action={
            (searchQuery || priorityFilter !== 'ALL') ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setPriorityFilter('ALL');
                }}
              >
                Ripristina filtri
              </Button>
            ) : undefined
          }
        />
      )}

      <CreateNoticeModal
        isOpen={isModalOpen}
        noticeToEdit={noticeToEdit}
        onClose={() => {
          setIsModalOpen(false);
          setNoticeToEdit(null);
        }}
        onCreated={() => {
          showToast(noticeToEdit ? 'Avviso aggiornato con successo!' : 'Avviso pubblicato con successo!');
          loadData();
        }}
      />
    </PageShell>
  );
};
