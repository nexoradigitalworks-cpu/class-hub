import React, { useEffect, useState } from 'react';
import {
  Download, FileSpreadsheet, FileText, FileJson, Lock, Users, X, ShieldCheck
} from 'lucide-react';
import { StudentProfileBundle } from '../types';
import { StudentExportFormat } from '../utils/studentExport';
import { Button, InlineAlert, SectionLabel } from './ui/DesignSystem';
import { ModalPortal } from './ui/ModalPortal';

export type StudentExportScope = 'ALL' | 'COMPLETE' | 'INCOMPLETE' | 'FILTERED';

export interface StudentExportConfig {
  format: StudentExportFormat;
  scope: StudentExportScope;
  includeFamily: boolean;
  includeSensitive: boolean;
}

interface StudentExportModalProps {
  isOpen: boolean;
  mode: 'single' | 'class';
  className?: string | null;
  singleStudent?: StudentProfileBundle | null;
  totalCount?: number;
  completeCount?: number;
  incompleteCount?: number;
  filteredCount?: number;
  hasActiveFilter?: boolean;
  defaultIncludeSensitive?: boolean;
  exporting?: boolean;
  onClose: () => void;
  onExport: (config: StudentExportConfig) => Promise<void> | void;
}

export const StudentExportModal: React.FC<StudentExportModalProps> = ({
  isOpen,
  mode,
  className,
  singleStudent,
  totalCount = 0,
  completeCount = 0,
  incompleteCount = 0,
  filteredCount,
  hasActiveFilter = false,
  defaultIncludeSensitive = false,
  exporting = false,
  onClose,
  onExport
}) => {
  const [scope, setScope] = useState<StudentExportScope>('ALL');
  const [includeFamily, setIncludeFamily] = useState(true);
  const [includeSensitive, setIncludeSensitive] = useState(defaultIncludeSensitive);
  const [activeFormat, setActiveFormat] = useState<StudentExportFormat | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setScope(hasActiveFilter && filteredCount !== undefined ? 'FILTERED' : 'ALL');
    setIncludeFamily(true);
    setIncludeSensitive(defaultIncludeSensitive);
    setActiveFormat(null);
  }, [isOpen, defaultIncludeSensitive, hasActiveFilter, filteredCount]);

  const selectedCount = (() => {
    if (mode === 'single') return singleStudent ? 1 : 0;
    if (scope === 'COMPLETE') return completeCount;
    if (scope === 'INCOMPLETE') return incompleteCount;
    if (scope === 'FILTERED' && filteredCount !== undefined) return filteredCount;
    return totalCount;
  })();

  const handleSelectFormat = async (format: StudentExportFormat) => {
    if (exporting || selectedCount === 0) return;
    setActiveFormat(format);
    try {
      await onExport({
        format,
        scope,
        includeFamily,
        includeSensitive
      });
    } finally {
      setActiveFormat(null);
    }
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={() => {
        if (!exporting) onClose();
      }}
      closeOnBackdrop={!exporting}
      closeOnEscape={!exporting}
      containerClassName="flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        aria-labelledby="student-export-modal-title"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="student-export-modal-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                {mode === 'single' ? 'Esporta scheda studente' : 'Esporta dati studenti'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {mode === 'single'
                  ? `${singleStudent?.fullName || 'Studente'} · ${
                      singleStudent?.className || className || 'Classe attiva'
                    }`
                  : `${className || 'Classe attiva'} · ${selectedCount} ${
                      selectedCount === 1 ? 'studente selezionato' : 'studenti selezionati'
                    }`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-40"
            aria-label="Chiudi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Scope Selector for Bulk Class Export */}
          {mode === 'class' && (
            <div className="space-y-2.5">
              <SectionLabel>Chi includere nell'esportazione</SectionLabel>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('ALL')}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    scope === 'ALL'
                      ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">Tutti gli studenti</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">{totalCount} profili</div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('COMPLETE')}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    scope === 'COMPLETE'
                      ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">Solo schede complete</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">{completeCount} ricevute (100%)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('INCOMPLETE')}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    scope === 'INCOMPLETE'
                      ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold">Solo incompleti</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">{incompleteCount} da completare</div>
                </button>

                {hasActiveFilter && filteredCount !== undefined && (
                  <button
                    type="button"
                    onClick={() => setScope('FILTERED')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                      scope === 'FILTERED'
                        ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">Vista filtrata attuale</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{filteredCount} in elenco</div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Privacy & Content Options */}
          <div className="space-y-2.5">
            <SectionLabel>Contenuto & Privacy</SectionLabel>
            <div className="space-y-2">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 transition cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFamily}
                  onChange={(e) => setIncludeFamily(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-blue-500"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    Includi referenti familiari
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Esporta nomi, gradi di parentela, telefoni ed email dei contatti di famiglia registrati.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200/90 bg-amber-50/40 hover:bg-amber-50/60 transition cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSensitive}
                  onChange={(e) => setIncludeSensitive(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-blue-500"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    Includi dati riservati (allergie e note mediche)
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Esporta anche allergie, intolleranze e note importanti protette. Conserva il file in un luogo sicuro.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {selectedCount === 0 && (
            <InlineAlert tone="warning">
              Nessuno studente corrisponde all'opzione selezionata. Scegli un altro gruppo prima di esportare.
            </InlineAlert>
          )}

          {/* Export Format Buttons */}
          <div className="space-y-2.5">
            <SectionLabel>Scegli il formato di esportazione</SectionLabel>
            <div className="space-y-2">
              <button
                type="button"
                disabled={exporting || selectedCount === 0}
                onClick={() => handleSelectFormat('csv')}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">
                      Tabella CSV (Excel / Numbers / Fogli)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      File tabellare completo con accenti italiani corretti, pronto per fogli di calcolo.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={exporting && activeFormat === 'csv'}
                  className="pointer-events-none"
                >
                  Scarica CSV
                </Button>
              </button>

              <button
                type="button"
                disabled={exporting || selectedCount === 0}
                onClick={() => handleSelectFormat('html')}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">
                      Scheda stampabile / PDF (.html)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Documento impaginato da aprire e stampare o salvare in PDF con un clic.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={exporting && activeFormat === 'html'}
                  className="pointer-events-none"
                >
                  Scarica Scheda
                </Button>
              </button>

              <button
                type="button"
                disabled={exporting || selectedCount === 0}
                onClick={() => handleSelectFormat('json')}
                className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <FileJson className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">
                      Archivio strutturato (.json)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Backup completo dei profili in formato JSON leggibile da altri software.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={exporting && activeFormat === 'json'}
                  className="pointer-events-none"
                >
                  Scarica JSON
                </Button>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Il file viene generato localmente sul tuo dispositivo senza condividere dati all'esterno.</span>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={exporting}>
            Chiudi
          </Button>
        </div>
      </div>
    </ModalPortal>
  );
};
