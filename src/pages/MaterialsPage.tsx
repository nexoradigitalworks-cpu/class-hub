import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  FileText,
  Trash2,
  Filter,
  Download,
  Image as ImageIcon,
  Search,
  Eye,
  X,
  HardDrive,
  ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { materialsAdapter } from '../services/adapters';
import { MaterialItem } from '../types';
import { CreateMaterialModal } from '../components/CreateMaterialModal';
import { FormSelect } from '../components/ui/FormSelect';
import { SelectOption } from '../components/ui/CustomSelect';
import { SUBJECT_OPTIONS } from '../utils/dropdownPresets';
import {
  Button,
  EmptyState,
  PageHeader,
  PageShell,
  SurfaceCard,
  ToastBanner
} from '../components/ui/DesignSystem';

export const MaterialsPage: React.FC = () => {
  const { profile, isController, isAdmin } = useAuth();
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async () => {
    if (!profile) return;
    try {
      const list = await materialsAdapter.getMaterials(
        profile.classId || profile.activeClassId || 'cls-dev-test'
      );
      setMaterials(list);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadData();
  }, [profile?.classId, profile?.activeClassId, profile?.uid]);

  const handleDelete = async (id: string) => {
    if (!isController && !isAdmin) return;
    if (confirm('Rimuovere questo materiale?')) {
      try {
        await materialsAdapter.deleteMaterial(id, profile?.classId || undefined);
        showToast('Materiale eliminato');
        await loadData();
      } catch (err: any) {
        showToast(err.message || "Errore durante l'eliminazione");
      }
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

  const handleDownload = (material: MaterialItem) => {
    if (material.fileData) {
      const a = document.createElement('a');
      a.href = material.fileData;
      a.download = material.fileName || `${material.title}.${material.fileType.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Download avviato!');
    }
  };

  return (
    <PageShell maxWidth="xl">
      <ToastBanner message={toastMessage} icon={<BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />} />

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
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((item) => {
            const hasLocalFile = Boolean(item.fileData);
            const isPdf = item.fileType === 'PDF';
            const isImage = item.fileType === 'PNG';

            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Unboxed 1-line metadata */}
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
                    {hasLocalFile && (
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

                    {hasLocalFile ? (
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

      {/* Preview Modal */}
      <AnimatePresence>
        {previewMaterial && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] shadow-2xl flex flex-col overflow-hidden border border-slate-200"
            >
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
                  <Button
                    variant="primary"
                    size="sm"
                    className="!bg-cyan-600 hover:!bg-cyan-700"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={() => handleDownload(previewMaterial)}
                  >
                    <span className="hidden sm:inline">Scarica</span>
                  </Button>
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
                {previewMaterial.fileType === 'PNG' && previewMaterial.fileData ? (
                  <img
                    src={previewMaterial.fileData}
                    alt={previewMaterial.title}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-md bg-white"
                  />
                ) : previewMaterial.fileType === 'PDF' && previewMaterial.fileData ? (
                  <iframe
                    src={previewMaterial.fileData}
                    title={previewMaterial.title}
                    className="w-full h-full rounded-xl border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="text-center p-6 bg-white rounded-2xl shadow-sm space-y-2">
                    <FileText className="w-10 h-10 text-slate-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">{previewMaterial.title}</p>
                    <p className="text-xs text-slate-400">
                      Anteprima non disponibile inline per questo formato.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      className="!bg-cyan-600 hover:!bg-cyan-700 mt-2"
                      onClick={() => handleDownload(previewMaterial)}
                    >
                      Scarica File
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
