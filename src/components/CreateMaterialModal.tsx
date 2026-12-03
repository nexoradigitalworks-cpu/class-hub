import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { materialsAdapter, timetableAdapter } from '../services/adapters';
import { X, BookOpen, Upload, FileText, Image, AlertCircle } from 'lucide-react';
import { FormSelect } from './ui/FormSelect';
import { FILE_FORMAT_OPTIONS, SUBJECT_OPTIONS, formatSubjectToOption } from '../utils/dropdownPresets';
import { SubjectItem } from '../types';
import { SelectOption } from './ui/CustomSelect';
import { ModalPortal } from './ui/ModalPortal';
import { validateRequired, validateUrl } from '../utils/formValidation';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const CreateMaterialModal: React.FC<Props> = ({ isOpen, onClose, onCreated }) => {
  const { profile, activeClassId, currentClass } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const targetClassId = activeClassId || profile?.classId || profile?.activeClassId || currentClass?.id || '';

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [subject, setSubject] = useState('Matematica');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [fileType, setFileType] = useState<'PDF' | 'PNG' | 'DOC' | 'SLIDES' | 'LINK'>('PDF');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [localFileSize, setLocalFileSize] = useState<string | null>(null);
  const [localFileData, setLocalFileData] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string | null; url?: string | null }>({});

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFieldErrors({});
    timetableAdapter.getSubjects(targetClassId).then((classSubs) => {
      setSubjects(classSubs);
      if (classSubs.length > 0) {
        setSubject((prev) => (classSubs.some((s) => s.name === prev) ? prev : classSubs[0].name));
      }
    });
  }, [isOpen, targetClassId]);

  const handleClearFile = () => {
    setSelectedFile(null);
    setLocalFileName(null);
    setLocalFileSize(null);
    setLocalFileData(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      handleClearFile();
      setError('Il file supera la dimensione massima consentita di 10 MB.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    const detectedType = isPdf ? 'PDF' : isImage ? 'PNG' : 'DOC';
    setFileType(detectedType as any);
    setLocalFileName(file.name);

    const sizeStr = file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`;
    setLocalFileSize(sizeStr);

    if (!title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
      setTitle(cleanName);
      setFieldErrors((p) => ({ ...p, title: null }));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLocalFileData(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);

    const titleErr = validateRequired(title, 'il titolo del materiale');
    const needsUrl = fileType === 'LINK' && !selectedFile;
    const urlErr = url.trim() || needsUrl ? validateUrl(url, needsUrl) : null;

    if (titleErr || urlErr) {
      setFieldErrors({ title: titleErr, url: urlErr });
      return;
    }

    const normalizedUrl = url.trim()
      ? (url.trim().startsWith('http://') || url.trim().startsWith('https://')
          ? url.trim()
          : `https://${url.trim()}`)
      : undefined;

    try {
      setIsUploading(true);
      await materialsAdapter.uploadAndAddMaterial(
        {
          subject,
          title: title.trim(),
          description: description.trim(),
          url: normalizedUrl,
          fileData: localFileData || undefined,
          fileName: localFileName || undefined,
          fileSize: localFileSize || undefined,
          fileType,
          date: new Date().toISOString().split('T')[0],
          authorName: `${profile.firstName} ${profile.lastName}`,
          classId: targetClassId || undefined
        },
        selectedFile,
        profile.uid
      );

      setTitle('');
      setDescription('');
      setUrl('');
      handleClearFile();
      onCreated?.();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Errore nel salvataggio del materiale.');
    } finally {
      setIsUploading(false);
    }
  };

  const subjectOptions: SelectOption[] =
    subjects.length > 0 ? subjects.map(formatSubjectToOption) : SUBJECT_OPTIONS;

  return (
    <ModalPortal isOpen={isOpen && Boolean(profile)} onClose={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200/90 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-600" />
              <span>Carica Dispensa o Materiale</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Supporta caricamento di file PDF e immagini PNG/JPG fino a 10MB o link online.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Chiudi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-4">
          {/* File Upload Zone */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              File dal Dispositivo (PDF o Immagine PNG/JPG)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
              id="file-upload-input"
            />

            {!localFileName ? (
              <label
                htmlFor="file-upload-input"
                className="flex flex-col items-center justify-center border-2 border-dashed border-cyan-200 hover:border-cyan-400 rounded-2xl p-5 bg-cyan-50/30 hover:bg-cyan-50/60 cursor-pointer transition text-center group"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-cyan-900">
                  Clicca per selezionare un file locale
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  PDF, PNG, JPG fino a 10MB
                </span>
              </label>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-cyan-50 border border-cyan-200">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-600 text-white flex items-center justify-center font-bold text-xs">
                    {fileType === 'PDF' ? <FileText className="w-5 h-5" /> : <Image className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 truncate max-w-[230px]">
                      {localFileName}
                    </p>
                    <p className="text-[11px] text-cyan-700 font-medium">
                      {fileType} · {localFileSize} {isUploading && '(Caricamento su Cloud...)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearFile}
                  className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-white transition cursor-pointer"
                  title="Rimuovi file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
            <div className="w-full min-w-0">
              <FormSelect
                label="Materia"
                value={subject}
                onChange={(val) => setSubject(val)}
                options={subjectOptions}
                required
              />
            </div>

            <div className="w-full min-w-0">
              <FormSelect
                label="Formato / Tipo"
                value={fileType}
                onChange={(val) => setFileType(val as any)}
                options={FILE_FORMAT_OPTIONS}
                required
              />
            </div>
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Titolo del Materiale <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: null }));
              }}
              className={`block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 shadow-2xs ${
                fieldErrors.title
                  ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-cyan-500/20 focus:border-cyan-500'
              }`}
              placeholder="Es. Formulario Completo Limiti e Continuità"
            />
            {fieldErrors.title && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.title}</span>
              </p>
            )}
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Link Drive o Web {fileType === 'LINK' && !selectedFile ? <span className="text-red-500">*</span> : '(opzionale)'}
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (fieldErrors.url) setFieldErrors((p) => ({ ...p, url: null }));
              }}
              className={`block w-full min-w-0 max-w-full box-border h-[44px] sm:h-[42px] px-3 sm:px-3.5 py-2 text-base sm:text-sm bg-white border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 shadow-2xs ${
                fieldErrors.url
                  ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-cyan-500/20 focus:border-cyan-500'
              }`}
              placeholder="https://drive.google.com/..."
            />
            {fieldErrors.url && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{fieldErrors.url}</span>
              </p>
            )}
          </div>

          <div className="w-full min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Descrizione o Argomenti trattati</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="block w-full min-w-0 max-w-full box-border px-3 sm:px-3.5 py-2.5 text-base sm:text-sm bg-white border rounded-xl border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 shadow-2xs"
              placeholder="Spiegazione dei contenuti, pagine o formule..."
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isUploading ? 'Caricamento...' : 'Pubblica Dispensa'}
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
};
