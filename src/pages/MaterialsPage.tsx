import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Plus,
  FileText,
  Trash2,
  Filter,
  Download,
  Search,
  Eye,
  X,
  HardDrive,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { materialsAdapter } from '../services/adapters';
import { MaterialItem } from '../types';
import { CreateMaterialModal } from '../components/CreateMaterialModal';
import { FormSelect } from '../components/ui/FormSelect';
import { SelectOption } from '../components/ui/CustomSelect';
import { SUBJECT_OPTIONS } from '../utils/dropdownPresets';
import { OFFLINE_SYNCED_EVENT } from '../utils/offlineQueue';
import { ModalPortal } from '../components/ui/ModalPortal';
import { CardGridSkeleton } from '../components/ui/Skeletons';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SurfaceCard
} from '../components/ui/DesignSystem';

export const MaterialsPage: React.FC = () => {
  const { profile, currentClass, isController, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { confirmAction } = useConfirm();
  const targetClassId = profile?.activeClassId || profile?.classId || currentClass?.id || 'cls-dev-test';

  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);

  const loadData = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const list = await materialsAdapter.getMaterials(targetClassId);
      setMaterials(list);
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
      title: 'Elimina materiale',
      message: 'Rimuovere definitivamente questo materiale dalla classe?',
      confirmLabel: 'Elimina',
      tone: 'danger'
    });
    if (!confirmed) return;

    try {
      await materialsAdapter.deleteMaterial(id, targetClassId || undefined);
      showToast('Materiale eliminato');
      await loadData();
    } catch (err: any) {
      showToast(err.message || "Errore durante l'eliminazione", 'error');
    }
  };

  const subjects = Array.from(new Set(materials.map((m) => m.subject)));

  const subjectFilterOptions: SelectOption[] = [
    {
      value: 'ALL',
      label: `Tutte le materie (${materials.length})`,
      icon: <Filter className="w-3.5 h-3.5 text-slate-400" />
    },
    ...subjects.map((s) => {
      const preset = SUBJECT_OPTIONS.find((p) => p.value === s);
      const count = materials.filter((m) => m.subject === s).length;
      return {
        value: s,
        label: `${s} (${count})`,
        icon: preset?.icon,
        colorDot: preset?.colorDot,
        description: preset?.description
      };
    })
  ];

  const filtered = materials.filter((m) => {
    const matchesSubject = selectedSubject === 'ALL' || m.subject === selectedSubject;
    const matchesSearch =
      searchQuery === '' ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.description && m.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (m.fileName && m.fileName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSubject && matchesSearch;
  });

  const handleDownload = async (material: MaterialItem) => {
    const source = material.fileData || (material.fileType !== 'LINK' ? material.url : undefined);
    if (!source) return;
    const fileName =
      material.fileName || `${material.title}.${(material.fileType || 'pdf').toLowerCase()}`;

    if (material.fileData) {
      const a = document.createElement('a');
      a.href = material.fileData;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Download avviato!');
      return;
    }

    // Cloud signed URL: fetch blob to trigger direct download cleanly
    try {
      const resp = await fetch(source);
      if (!resp.ok) throw new Error('fetch failed');
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objUrl);
      showToast('Download avviato!');
    } catch {
      const a = document.createElement('a');
      a.href = source;
      a.download = fileName;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Apertura file avviata!');
    }
  };

  const previewSource = previewMaterial
    ? previewMaterial.fileData || previewMaterial.url || ''
    : '';
  const previewIsImage = previewMaterial
    ? previewMaterial.fileType === 'PNG' ||
      /\.(png|jpe?g|webp|gif)(\?|$)/i.test(previewMaterial.fileName || previewSource)
    : false;
  const previewIsPdf = previewMaterial
    ? previewMaterial.fileType === 'PDF' ||
      /\.pdf(\?|$)/i.test(previewMaterial.fileName || previewSource)
    : false;

  return (
    <PageShell maxWidth="xl">
      <PageHeader
        meta={`${materials.length} ${materials.length === 1 ? 'documento' : 'documenti'}`}
        title="Dispense & Materiali"
        subtitle="Archivio file condivisi della classe con supporto a PDF, immagini e collegamenti didattici."
        actions={
          <Button
            variant="primary"
            size="md"
            className="!bg-cyan-600 hover:!bg-cyan-700"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Carica File
          </Button>
        }
      />

      {/* Search & Subject Filter */}
      <SurfaceCard padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
          <div className="w-full min-w-0">
            <FormSelect
              label="Materia"
              value={selectedSubject}
              onChange={setSelectedSubject}
              options={subjectFilterOptions}
              compact
            />
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cerca nel titolo o file
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca titolo, argomento o file..."
                className="block w-full min-w-0 max-w-full box-border h-[42px] pl-10 pr-3.5 py-2 text-base sm:text-sm bg-slate-50/70 focus:bg-white border border-slate-200/90 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition"
              />
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Materials Grid */}
      {loading ? (
        <CardGridSkeleton cards={6} />
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((item) => {
            const fileSource = item.fileData || (item.fileType !== 'LINK' ? item.url : undefined);
            const hasPreviewableFile = Boolean(fileSource);

            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-cyan-700 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-cyan-600 shrink-0" />
                      <span className="truncate">{item.subject}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500 uppercase tracking-wide text-[11px] shrink-0">
                        {item.fileType}
                      </span>
                    </div>

                    {(isController || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                        title="Elimina materiale"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-bold text-base text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {item.fileName && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <HardDrive className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      <span className="truncate font-medium">{item.fileName}</span>
                      {item.fileSize && (
                        <span className="text-[11px] text-slate-400 ml-auto shrink-0 tabular-nums">
                          {item.fileSize}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 truncate tabular-nums">
                    {item.date} {item.authorName && `· ${item.authorName}`}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasPreviewableFile && (
                      <button
                        type="button"
                        onClick={() => setPreviewMaterial(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 min-h-[34px] rounded-xl transition cursor-pointer"
                        title="Anteprima file"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Apri</span>
                      </button>
                    )}

                    {hasPreviewableFile ? (
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 px-2.5 min-h-[34px] rounded-xl border border-cyan-200/70 transition cursor-pointer"
                        title="Scarica file"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Scarica</span>
                      </button>
                    ) : item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 px-2.5 min-h-[34px] rounded-xl border border-cyan-200/70 transition"
                        title="Apri collegamento esterno"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Apri link</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="Nessun materiale trovato"
          description={
            searchQuery || selectedSubject !== 'ALL'
              ? 'Nessun documento corrisponde ai filtri o alla ricerca.'
              : 'Carica dispense PDF, schemi o appunti per condividerli con tutta la classe.'
          }
          action={
            searchQuery || selectedSubject !== 'ALL' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSubject('ALL');
                }}
              >
                Ripristina filtri
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                className="!bg-cyan-600 hover:!bg-cyan-700"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsModalOpen(true)}
              >
                Carica il primo file
              </Button>
            )
          }
        />
      )}

      {/* Consultative File Preview Modal (Portaled to escape Framer Motion transform context) */}
      <ModalPortal
        isOpen={Boolean(previewMaterial)}
        onClose={() => setPreviewMaterial(null)}
        maxWidthClass="max-w-4xl"
        backdropClassName="bg-slate-900/60 backdrop-blur-sm"
      >
        {previewMaterial && (
          <div className="bg-white rounded-2xl w-full h-[85vh] shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-semibold text-cyan-700 uppercase shrink-0">
                  {previewMaterial.fileType}
                </span>
                <span className="text-slate-300 shrink-0">·</span>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                  {previewMaterial.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {previewSource && previewMaterial.fileType !== 'LINK' && (
                  <Button
                    variant="primary"
                    size="sm"
                    className="!bg-cyan-600 hover:!bg-cyan-700"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={() => handleDownload(previewMaterial)}
                  >
                    <span className="hidden sm:inline">Scarica</span>
                  </Button>
                )}
                {previewMaterial.url && (
                  <a
                    href={previewMaterial.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                    title="Apri in nuova scheda"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Esterno</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewMaterial(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 overflow-auto p-4 flex items-center justify-center">
              {previewIsImage && previewSource ? (
                <img
                  src={previewSource}
                  alt={previewMaterial.title}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-md bg-white"
                />
              ) : previewIsPdf && previewSource ? (
                <iframe
                  src={previewSource}
                  title={previewMaterial.title}
                  className="w-full h-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="text-center p-6 bg-white rounded-2xl shadow-sm space-y-3 max-w-sm">
                  <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">{previewMaterial.title}</p>
                  <p className="text-xs text-slate-500">
                    Anteprima inline non supportata direttamente per questo formato.
                  </p>
                  {previewSource && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="!bg-cyan-600 hover:!bg-cyan-700"
                      icon={<Download className="w-3.5 h-3.5" />}
                      onClick={() => handleDownload(previewMaterial)}
                    >
                      Scarica File
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </ModalPortal>

      <CreateMaterialModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          showToast('Nuova dispensa caricata!');
          loadData();
        }}
      />
    </PageShell>
  );
};
