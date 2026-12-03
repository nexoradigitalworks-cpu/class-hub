import React, { useState, useEffect } from 'react';
import {
  User, Calendar, MapPin, Phone, Mail, Users, Plus, Edit3, Trash2,
  ShieldAlert, Lock, Eye, EyeOff, Check, Star, X, ChevronDown, ChevronRight, Sparkles, Download
} from 'lucide-react';
import {
  FamilyRelationType,
  ProfileSectionKey,
  StudentFamilyContact,
  StudentProfileBundle,
  UserRole
} from '../types';
import { PREDEFINED_AVATARS, ROLE_LABELS } from '../utils/theme';
import {
  formatRelationDisplay,
  isPlaceholderFirstName,
  isPlaceholderLastName,
  ProfileModuleStep
} from '../utils/profileCompletion';
import { emitProfileUpdatedEvent } from '../utils/adminProfileNotifications';
import { studentProfileAdapter } from '../services/adapters';
import { AvatarIcon } from './AvatarIcon';
import {
  Button,
  InlineAlert,
  InputField,
  SectionLabel,
  SurfaceCard,
  TextareaField
} from './ui/DesignSystem';
import {
  buildProfileMilestones,
  InteractiveCompletionBar
} from './ui/InteractiveCompletionBar';
import { StudentExportConfig, StudentExportModal } from './StudentExportModal';
import { exportStudentsData } from '../utils/studentExport';
import { useConfirm } from '../context/ConfirmContext';
import {
  validateBirthDate,
  validateEmail,
  validatePhone,
  validateRequired
} from '../utils/formValidation';

interface StudentProfileSectionsProps {
  bundle: StudentProfileBundle;
  viewerUserId: string;
  viewerRole: UserRole;
  isAdminView?: boolean;
  onUpdated: () => Promise<void> | void;
  onIdentitySaved?: (firstName: string, lastName: string, avatarId?: string) => Promise<void> | void;
  onEmailSaved?: (email: string) => Promise<void> | void;
  onOpenModuleAtStep?: (step: ProfileModuleStep) => void;
  onNotify: (message: string) => void;
}

function cleanFirstValue(v?: string | null): string {
  return isPlaceholderFirstName(v) ? '' : (v || '').trim();
}

function cleanLastValue(v?: string | null): string {
  return isPlaceholderLastName(v) ? '' : (v || '').trim();
}

export const StudentProfileSections: React.FC<StudentProfileSectionsProps> = ({
  bundle,
  viewerUserId,
  viewerRole,
  isAdminView = false,
  onUpdated,
  onIdentitySaved,
  onEmailSaved,
  onOpenModuleAtStep,
  onNotify
}) => {
  const { confirmAction } = useConfirm();
  // Active editing section
  const [editingSection, setEditingSection] = useState<ProfileSectionKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});

  const canEditOwnerAccountFields = bundle.userId === viewerUserId;

  // Identity form
  const [firstName, setFirstName] = useState(() => cleanFirstValue(bundle.firstName));
  const [lastName, setLastName] = useState(() => cleanLastValue(bundle.lastName));
  const [avatarId, setAvatarId] = useState(bundle.avatarId);

  // Anagrafica form
  const [birthDate, setBirthDate] = useState(bundle.details.birthDate || '');
  const [birthPlace, setBirthPlace] = useState(bundle.details.birthPlace || '');
  const [residenceCity, setResidenceCity] = useState(bundle.details.residenceCity || '');

  // Contacts form
  const [phone, setPhone] = useState(bundle.details.phone || '');
  const [email, setEmail] = useState(bundle.email || '');

  // Family contact modal/form
  const [editingFamilyId, setEditingFamilyId] = useState<string | 'NEW' | null>(null);
  const [famFirstName, setFamFirstName] = useState('');
  const [famLastName, setFamLastName] = useState('');
  const [famRelationType, setFamRelationType] = useState<FamilyRelationType>('GENITORE');
  const [famRelationLabel, setFamRelationLabel] = useState('');
  const [famPhone, setFamPhone] = useState('');
  const [famEmail, setFamEmail] = useState('');
  const [famPrimary, setFamPrimary] = useState(false);

  // Sensitive info form & privacy guard
  const [sensitiveRevealed, setSensitiveRevealed] = useState(!isAdminView);
  const [allergies, setAllergies] = useState(bundle.sensitiveInfo?.allergies || '');
  const [medicalNotes, setMedicalNotes] = useState(bundle.sensitiveInfo?.medicalNotes || '');
  const [importantNotes, setImportantNotes] = useState(bundle.sensitiveInfo?.importantNotes || '');
  const [confirmSensitiveSave, setConfirmSensitiveSave] = useState(false);

  useEffect(() => {
    setFirstName(cleanFirstValue(bundle.firstName));
    setLastName(cleanLastValue(bundle.lastName));
    setAvatarId(bundle.avatarId);
    setBirthDate(bundle.details.birthDate || '');
    setBirthPlace(bundle.details.birthPlace || '');
    setResidenceCity(bundle.details.residenceCity || '');
    setPhone(bundle.details.phone || '');
    setEmail(bundle.email || '');
    setAllergies(bundle.sensitiveInfo?.allergies || '');
    setMedicalNotes(bundle.sensitiveInfo?.medicalNotes || '');
    setImportantNotes(bundle.sensitiveInfo?.importantNotes || '');
    setEditingSection(null);
    setEditingFamilyId(null);
    setConfirmSensitiveSave(false);
    setFieldErrors({});
    setSensitiveRevealed(!isAdminView);
  }, [
    bundle.userId,
    bundle.firstName,
    bundle.lastName,
    bundle.email,
    bundle.avatarId,
    bundle.details,
    bundle.sensitiveInfo,
    isAdminView
  ]);

  const jumpToSection = (section: ProfileSectionKey) => {
    if (onOpenModuleAtStep && (!isAdminView || bundle.userId === viewerUserId)) {
      const map: Record<ProfileSectionKey, ProfileModuleStep> = {
        identity: 1,
        anagrafica: 2,
        contacts: 3,
        family: 4,
        sensitive: 5
      };
      onOpenModuleAtStep(map[section]);
      return;
    }
    setEditingSection(section);
    if (section === 'family') {
      openNewFamilyForm();
    }
    const el = document.getElementById(`profile-section-${section}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    if (!cleanFirst || isPlaceholderFirstName(cleanFirst)) {
      setFieldErrors((p) => ({ ...p, firstName: 'Inserisci un nome valido.' }));
      return;
    }
    try {
      setSaving(true);
      await studentProfileAdapter.saveStudentIdentity(
        bundle.userId,
        viewerUserId,
        viewerRole,
        { firstName: cleanFirst, lastName: cleanLast, avatarId }
      );
      if (onIdentitySaved) {
        await onIdentitySaved(cleanFirst, cleanLast, avatarId);
      }
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      setEditingSection(null);
      setFieldErrors({});
      onNotify('Identità aggiornata');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAnagrafica = async (e: React.FormEvent) => {
    e.preventDefault();
    const bDateErr = validateBirthDate(birthDate, false);
    if (bDateErr) {
      setFieldErrors((p) => ({ ...p, birthDate: bDateErr }));
      return;
    }
    try {
      setSaving(true);
      await studentProfileAdapter.saveStudentDetails(bundle.userId, viewerUserId, viewerRole, {
        birthDate: birthDate.trim(),
        birthPlace: birthPlace.trim(),
        residenceCity: residenceCity.trim()
      });
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      setEditingSection(null);
      setFieldErrors({});
      onNotify('Dati anagrafici salvati');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const phoneErr = validatePhone(cleanPhone, false);
    const emailErr = canEditOwnerAccountFields ? validateEmail(cleanEmail, false) : null;
    if (phoneErr || emailErr) {
      setFieldErrors((p) => ({ ...p, phone: phoneErr, email: emailErr }));
      return;
    }
    try {
      setSaving(true);
      if (canEditOwnerAccountFields && cleanEmail && cleanEmail !== (bundle.email || '').trim()) {
        await studentProfileAdapter.saveStudentEmail(
          bundle.userId,
          viewerUserId,
          viewerRole,
          cleanEmail
        );
        if (onEmailSaved) {
          await onEmailSaved(cleanEmail);
        }
      }
      await studentProfileAdapter.saveStudentDetails(bundle.userId, viewerUserId, viewerRole, {
        phone: cleanPhone
      });
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      setEditingSection(null);
      setFieldErrors({});
      onNotify('Contatti studente aggiornati');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const openNewFamilyForm = () => {
    setFieldErrors({});
    setEditingFamilyId('NEW');
    setFamFirstName('');
    setFamLastName(cleanLastValue(bundle.lastName));
    setFamRelationType('GENITORE');
    setFamRelationLabel('');
    setFamPhone('');
    setFamEmail('');
    setFamPrimary(bundle.familyContacts.length === 0);
  };

  const openEditFamilyForm = (c: StudentFamilyContact) => {
    setFieldErrors({});
    setEditingFamilyId(c.id);
    setFamFirstName(c.firstName);
    setFamLastName(c.lastName);
    setFamRelationType(c.relationType);
    setFamRelationLabel(c.relationLabel || '');
    setFamPhone(c.phone);
    setFamEmail(c.email);
    setFamPrimary(Boolean(c.isPrimary));
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    const famFirstErr = validateRequired(famFirstName, 'il nome del referente');
    const famPhoneErr = famPhone.trim() ? validatePhone(famPhone, false) : null;
    const famEmailErr = famEmail.trim() ? validateEmail(famEmail, false) : null;
    const missingContact =
      !famPhone.trim() && !famEmail.trim()
        ? 'Inserisci almeno un numero di telefono o una email.'
        : null;

    if (famFirstErr || famPhoneErr || famEmailErr || missingContact) {
      setFieldErrors((p) => ({
        ...p,
        famFirstName: famFirstErr,
        famPhone: famPhoneErr || missingContact,
        famEmail: famEmailErr
      }));
      return;
    }

    try {
      setSaving(true);
      await studentProfileAdapter.upsertFamilyContact(bundle.userId, viewerUserId, viewerRole, {
        ...(editingFamilyId && editingFamilyId !== 'NEW' ? { id: editingFamilyId } : {}),
        firstName: famFirstName.trim(),
        lastName: famLastName.trim(),
        relationType: famRelationType,
        relationLabel: famRelationType === 'ALTRO' ? famRelationLabel.trim() : undefined,
        phone: famPhone.trim(),
        email: famEmail.trim(),
        isPrimary: famPrimary
      });
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      setEditingFamilyId(null);
      setFieldErrors({});
      onNotify('Referente familiare salvato');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante il salvataggio del referente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFamily = async (contactId: string) => {
    const confirmed = await confirmAction({
      title: 'Rimuovi referente familiare',
      message: 'Sei sicuro di voler rimuovere questo referente familiare dal profilo?',
      confirmLabel: 'Rimuovi',
      tone: 'danger'
    });
    if (!confirmed) return;
    try {
      setSaving(true);
      await studentProfileAdapter.deleteFamilyContact(bundle.userId, viewerUserId, viewerRole, contactId);
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      onNotify('Referente familiare rimosso');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante la rimozione.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSensitive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmSensitiveSave) {
      setConfirmSensitiveSave(true);
      return;
    }
    try {
      setSaving(true);
      await studentProfileAdapter.saveSensitiveInfo(bundle.userId, viewerUserId, viewerRole, {
        allergies,
        medicalNotes,
        importantNotes
      });
      emitProfileUpdatedEvent(bundle.userId);
      await onUpdated();
      setEditingSection(null);
      setConfirmSensitiveSave(false);
      onNotify('Informazioni riservate aggiornate in sicurezza');
    } catch (err: any) {
      onNotify(err?.message || 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const roleMeta = ROLE_LABELS[bundle.role] || ROLE_LABELS.STUDENT;
  const { completion } = bundle;
  const formattedBirthDate = bundle.details.birthDate
    ? (() => {
        const [y, m, d] = bundle.details.birthDate.split('-');
        return y && m && d ? `${d}/${m}/${y}` : bundle.details.birthDate;
      })()
    : null;

  return (
    <div className="space-y-5">
      {/* Identity & Progressive Completion Summary */}
      <SurfaceCard padding="lg" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarIcon avatarId={bundle.avatarId} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                  {bundle.fullName || 'Studente'}
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  · {roleMeta.title}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {bundle.className || 'Classe attiva'} · {bundle.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={() => setShowExportModal(true)}
            >
              Esporta dati
            </Button>
            {(!isAdminView || bundle.userId === viewerUserId) && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit3 className="w-3.5 h-3.5" />}
                onClick={() => setEditingSection(editingSection === 'identity' ? null : 'identity')}
              >
                {editingSection === 'identity' ? 'Chiudi' : 'Modifica identità'}
              </Button>
            )}
          </div>
        </div>

        {/* Interactive Progressive Completion Bar */}
        <div className="pt-4 border-t border-slate-100">
          <InteractiveCompletionBar
            variant="overview"
            completion={completion}
            onSelectSection={jumpToSection}
            milestones={buildProfileMilestones({
              firstName: bundle.firstName,
              lastName: bundle.lastName,
              email: bundle.email,
              birthDate: bundle.details.birthDate,
              birthPlace: bundle.details.birthPlace,
              phone: bundle.details.phone,
              hasFamilyContact: bundle.familyContacts.some(
                (c) =>
                  c.firstName.trim().length > 0 &&
                  (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
              ),
              hasSensitiveInfo: bundle.completion.hasSensitiveInfo
            })}
          />
        </div>

        {/* Inline Identity Edit Form */}
        {editingSection === 'identity' && (
          <form
            id="profile-section-identity"
            onSubmit={handleSaveIdentity}
            noValidate
            className="pt-4 border-t border-slate-100 space-y-4"
          >
            <SectionLabel>Modifica Identità & Avatar</SectionLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
              <InputField
                label="Nome"
                value={firstName}
                error={fieldErrors.firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (fieldErrors.firstName) setFieldErrors((p) => ({ ...p, firstName: null }));
                }}
              />
              <InputField
                label="Cognome"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            {!isAdminView && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700">Avatar</span>
                <div className="flex flex-wrap gap-2">
                  {PREDEFINED_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`p-1 rounded-xl border transition cursor-pointer ${
                        avatarId === av.id
                          ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                      title={av.name}
                    >
                      <AvatarIcon avatarId={av.id} size="sm" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setEditingSection(null)}>
                Annulla
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving} icon={<Check className="w-3.5 h-3.5" />}>
                Salva identità
              </Button>
            </div>
          </form>
        )}
      </SurfaceCard>

      {/* Two-Column Grid on Tablet/iPad & Desktop for Anagrafica + Contatti */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 [&>*]:min-w-0">
        {/* Dati Anagrafici */}
        <SurfaceCard id="profile-section-anagrafica" className="space-y-4 flex flex-col justify-between min-w-0">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Dati Anagrafici</h3>
                  <p className="text-[11px] text-slate-500">Nascita e residenza</p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingSection(editingSection === 'anagrafica' ? null : 'anagrafica')}
              >
                {editingSection === 'anagrafica' ? 'Chiudi' : 'Modifica'}
              </Button>
            </div>

            {editingSection === 'anagrafica' ? (
              <form onSubmit={handleSaveAnagrafica} noValidate className="space-y-3 pt-1">
                <InputField
                  label="Data di nascita"
                  type="date"
                  value={birthDate}
                  error={fieldErrors.birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value);
                    if (fieldErrors.birthDate) setFieldErrors((p) => ({ ...p, birthDate: null }));
                  }}
                />
                <InputField
                  label="Luogo di nascita"
                  placeholder="Es. Milano (MI)"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                />
                <InputField
                  label="Città di residenza (opzionale)"
                  placeholder="Es. Milano"
                  value={residenceCity}
                  onChange={(e) => setResidenceCity(e.target.value)}
                />
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button variant="ghost" size="sm" type="button" onClick={() => setEditingSection(null)}>
                    Annulla
                  </Button>
                  <Button variant="primary" size="sm" type="submit" loading={saving}>
                    Salva
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Data di nascita</dt>
                  <dd className={`font-semibold tabular-nums ${formattedBirthDate ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                    {formattedBirthDate || 'Non inserita'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Luogo di nascita</dt>
                  <dd className={`font-semibold text-right ${bundle.details.birthPlace ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                    {bundle.details.birthPlace || 'Non inserito'}
                  </dd>
                </div>
                {bundle.details.residenceCity && (
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Residenza</dt>
                    <dd className="font-semibold text-slate-900 text-right">{bundle.details.residenceCity}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </SurfaceCard>

        {/* Contatti Studente */}
        <SurfaceCard id="profile-section-contacts" className="space-y-4 flex flex-col justify-between min-w-0">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Contatti Studente</h3>
                  <p className="text-[11px] text-slate-500">Recapiti personali diretti</p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingSection(editingSection === 'contacts' ? null : 'contacts')}
              >
                {editingSection === 'contacts' ? 'Chiudi' : 'Modifica'}
              </Button>
            </div>

            {editingSection === 'contacts' ? (
              <form onSubmit={handleSaveContacts} noValidate className="space-y-3 pt-1">
                <InputField
                  label="Numero di telefono"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+39 340 000 0000"
                  value={phone}
                  error={fieldErrors.phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: null }));
                  }}
                />
                <InputField
                  label="Email studente"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={canEditOwnerAccountFields ? email : bundle.email}
                  error={fieldErrors.email}
                  onChange={canEditOwnerAccountFields ? (e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: null }));
                  } : undefined}
                  disabled={!canEditOwnerAccountFields}
                  placeholder="nome@studente.it"
                  hint={
                    canEditOwnerAccountFields
                      ? 'Puoi aggiornare il tuo indirizzo email di contatto.'
                      : 'Solo lo studente può modificare l\'email del proprio account.'
                  }
                  className={!canEditOwnerAccountFields ? 'bg-slate-50 text-slate-500' : undefined}
                />
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button variant="ghost" size="sm" type="button" onClick={() => setEditingSection(null)}>
                    Annulla
                  </Button>
                  <Button variant="primary" size="sm" type="submit" loading={saving}>
                    Salva
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Telefono</dt>
                  <dd className={`font-semibold tabular-nums ${bundle.details.phone ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                    {bundle.details.phone || 'Non inserito'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-semibold text-slate-900 truncate max-w-[220px]">{bundle.email}</dd>
                </div>
              </dl>
            )}
          </div>
        </SurfaceCard>
      </div>

      {/* Famiglia & Referenti Autorizzati */}
      <SurfaceCard id="profile-section-family" className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Famiglia & Referenti ({bundle.familyContacts.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                Genitori, tutori o referenti autorizzati per comunicazioni ed emergenze.
              </p>
            </div>
          </div>

          {!editingFamilyId && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={openNewFamilyForm}
            >
              Aggiungi referente
            </Button>
          )}
        </div>

        {/* Add/Edit Family Contact Form */}
        {editingFamilyId && (
          <form
            onSubmit={handleSaveFamily}
            noValidate
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <SectionLabel>
                {editingFamilyId === 'NEW' ? 'Nuovo referente familiare' : 'Modifica referente'}
              </SectionLabel>
              <button
                type="button"
                onClick={() => setEditingFamilyId(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                aria-label="Chiudi modulo referente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
              <InputField
                label="Nome *"
                placeholder="Nome"
                value={famFirstName}
                error={fieldErrors.famFirstName}
                onChange={(e) => {
                  setFamFirstName(e.target.value);
                  if (fieldErrors.famFirstName) setFieldErrors((p) => ({ ...p, famFirstName: null }));
                }}
              />
              <InputField
                label="Cognome"
                placeholder="Cognome"
                value={famLastName}
                onChange={(e) => setFamLastName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
              <div className="space-y-1.5 w-full min-w-0">
                <label className="block text-xs font-semibold text-slate-700">Relazione</label>
                <div className="relative w-full min-w-0">
                  <select
                    value={famRelationType}
                    onChange={(e) => setFamRelationType(e.target.value as FamilyRelationType)}
                    className="block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] pl-3 sm:pl-3.5 pr-9 sm:pr-10 py-2 rounded-xl border border-slate-200/90 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
                  >
                    <option value="GENITORE">Genitore</option>
                    <option value="TUTORE">Tutore legale</option>
                    <option value="ALTRO">Altro referente autorizzato</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {famRelationType === 'ALTRO' && (
                <InputField
                  label="Specifica relazione"
                  placeholder="Es. Nonno, Zio, Sorella maggiorenne"
                  value={famRelationLabel}
                  onChange={(e) => setFamRelationLabel(e.target.value)}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
              <InputField
                label="Telefono"
                type="tel"
                placeholder="+39 335 000 0000"
                value={famPhone}
                error={fieldErrors.famPhone}
                onChange={(e) => {
                  setFamPhone(e.target.value);
                  if (fieldErrors.famPhone) setFieldErrors((p) => ({ ...p, famPhone: null }));
                }}
              />
              <InputField
                label="Email"
                type="email"
                placeholder="nome@esempio.it"
                value={famEmail}
                error={fieldErrors.famEmail}
                onChange={(e) => {
                  setFamEmail(e.target.value);
                  if (fieldErrors.famEmail || fieldErrors.famPhone) {
                    setFieldErrors((p) => ({ ...p, famEmail: null, famPhone: null }));
                  }
                }}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={famPrimary}
                onChange={(e) => setFamPrimary(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Imposta come contatto familiare principale</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" type="button" onClick={() => setEditingFamilyId(null)}>
                Annulla
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                Salva referente
              </Button>
            </div>
          </form>
        )}

        {/* Family Contacts List */}
        {bundle.familyContacts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center space-y-2">
            <p className="text-xs text-slate-500">
              Nessun referente familiare inserito. Aggiungi un genitore, tutore o altro referente autorizzato.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {bundle.familyContacts.map((contact) => (
              <div
                key={contact.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900">
                      {contact.firstName} {contact.lastName}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {formatRelationDisplay(contact.relationType, contact.relationLabel)}
                    </span>
                    {contact.isPrimary && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                        · <Star className="w-3 h-3 fill-blue-600 text-blue-600" /> Principale
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                    {contact.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {contact.phone}
                      </span>
                    )}
                    {contact.email && (
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {contact.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditFamilyForm(contact)}
                    icon={<Edit3 className="w-3.5 h-3.5" />}
                  >
                    Modifica
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFamily(contact.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Rimuovi referente"
                    aria-label="Rimuovi referente"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Informazioni Importanti — Strictly Protected Sensitive Data */}
      <SurfaceCard id="profile-section-sensitive" className="space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Informazioni Importanti · Dati Riservati
              </h3>
              <p className="text-[11px] text-slate-500">
                Facoltativo · Visibile esclusivamente a {isAdminView ? 'te (Admin) e allo studente' : 'te e all\'Admin della classe'}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdminView && (
              <Button
                variant="secondary"
                size="sm"
                icon={sensitiveRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                onClick={() => setSensitiveRevealed(!sensitiveRevealed)}
              >
                {sensitiveRevealed ? 'Nascondi' : 'Visualizza dati'}
              </Button>
            )}
            {sensitiveRevealed && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditingSection(editingSection === 'sensitive' ? null : 'sensitive');
                  setConfirmSensitiveSave(false);
                }}
              >
                {editingSection === 'sensitive' ? 'Chiudi' : 'Modifica'}
              </Button>
            )}
          </div>
        </div>

        <InlineAlert tone="info">
          Questi dati sono isolati dal resto della classe: non compaiono mai in calendario, liste pubbliche, notifiche o statistiche.
        </InlineAlert>

        {!sensitiveRevealed ? (
          <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-4 py-5 text-center space-y-2">
            <p className="text-xs text-slate-600">
              Contenuto protetto. Tocca <strong>Visualizza dati</strong> per consultare eventuali allergie o note importanti.
            </p>
          </div>
        ) : editingSection === 'sensitive' ? (
          <form onSubmit={handleSaveSensitive} className="space-y-3.5 pt-1">
            <TextareaField
              label="Allergie o intolleranze dichiarate"
              rows={2}
              placeholder="Es. Allergia alle arachidi, intolleranza al lattosio (lascia vuoto se nessuna)"
              value={allergies}
              onChange={(e) => {
                setAllergies(e.target.value);
                setConfirmSensitiveSave(false);
              }}
            />
            <TextareaField
              label="Note mediche o esigenze rilevanti"
              rows={2}
              placeholder="Informazioni utili per uscite didattiche o emergenze"
              value={medicalNotes}
              onChange={(e) => {
                setMedicalNotes(e.target.value);
                setConfirmSensitiveSave(false);
              }}
            />
            <TextareaField
              label="Altre informazioni importanti"
              rows={2}
              placeholder="Eventuali autorizzazioni o note riservate per la classe"
              value={importantNotes}
              onChange={(e) => {
                setImportantNotes(e.target.value);
                setConfirmSensitiveSave(false);
              }}
            />

            {confirmSensitiveSave && (
              <InlineAlert tone="warning" title="Conferma salvataggio dati riservati">
                Confermi di voler salvare queste informazioni nell'area riservata protetta? Saranno accessibili solo allo studente interessato e all'Admin di classe.
              </InlineAlert>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                type="button"
                onClick={() => {
                  setEditingSection(null);
                  setConfirmSensitiveSave(false);
                }}
              >
                Annulla
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {confirmSensitiveSave ? 'Conferma e salva' : 'Salva informazioni'}
              </Button>
            </div>
          </form>
        ) : (
          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2.5 space-y-1">
              <dt className="text-slate-500">Allergie / Intolleranze</dt>
              <dd className={bundle.sensitiveInfo?.allergies ? 'font-medium text-slate-900' : 'text-slate-400 italic'}>
                {bundle.sensitiveInfo?.allergies || 'Nessuna informazione dichiarata'}
              </dd>
            </div>
            <div className="py-2.5 space-y-1">
              <dt className="text-slate-500">Note mediche / Esigenze</dt>
              <dd className={bundle.sensitiveInfo?.medicalNotes ? 'font-medium text-slate-900' : 'text-slate-400 italic'}>
                {bundle.sensitiveInfo?.medicalNotes || 'Nessuna nota inserita'}
              </dd>
            </div>
            <div className="py-2.5 space-y-1">
              <dt className="text-slate-500">Altre note importanti</dt>
              <dd className={bundle.sensitiveInfo?.importantNotes ? 'font-medium text-slate-900' : 'text-slate-400 italic'}>
                {bundle.sensitiveInfo?.importantNotes || 'Nessuna nota aggiuntiva'}
              </dd>
            </div>
          </dl>
        )}
      </SurfaceCard>

      <StudentExportModal
        isOpen={showExportModal}
        mode="single"
        className={bundle.className}
        singleStudent={bundle}
        defaultIncludeSensitive={!isAdminView || sensitiveRevealed}
        onClose={() => setShowExportModal(false)}
        onExport={(config: StudentExportConfig) => {
          const fileName = exportStudentsData(config.format, {
            students: [bundle],
            className: bundle.className,
            includeFamily: config.includeFamily,
            includeSensitive: config.includeSensitive
          });
          setShowExportModal(false);
          onNotify(`Scheda esportata: ${fileName}`);
        }}
      />
    </div>
  );
};
