import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Lock,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  User,
  Users,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FamilyRelationType,
  StudentFamilyContact,
  StudentPersonalDetails,
  StudentProfileBundle,
  UserRole
} from '../types';
import { studentProfileAdapter } from '../services/adapters';
import {
  calculateProfileCompletion,
  formatRelationDisplay,
  getFirstIncompleteModuleStep,
  hasValidStudentIdentity,
  isPlaceholderFirstName,
  isPlaceholderLastName,
  markProfileLocallyCompleted,
  ProfileModuleStep
} from '../utils/profileCompletion';
import {
  emitProfileCompletedEvent,
  emitProfileUpdatedEvent
} from '../utils/adminProfileNotifications';
import { PREDEFINED_AVATARS, ROLE_LABELS } from '../utils/theme';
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
import { useConfirm } from '../context/ConfirmContext';
import {
  validateBirthDate,
  validateEmail,
  validatePhone,
  isValidEmailInput,
  isValidPhoneInput
} from '../utils/formValidation';
import { enqueueOfflineAction, isOfflineOrNetworkError } from '../utils/offlineQueue';

interface StudentProfileModuleProps {
  bundle: StudentProfileBundle;
  viewerUserId: string;
  viewerRole: UserRole;
  initialStep?: ProfileModuleStep;
  mandatory?: boolean;
  onRefreshProfile: () => Promise<void> | void;
  onIdentitySaved?: (firstName: string, lastName: string, avatarId?: string) => Promise<void> | void;
  onEmailSaved?: (email: string) => Promise<void> | void;
  onClose: () => void;
  onCompleted: () => void;
  onNotify: (message: string) => void;
}

const STEPS: Array<{ id: ProfileModuleStep; shortTitle: string; title: string; subtitle: string }> = [
  {
    id: 1,
    shortTitle: 'Identità',
    title: 'Identità dello studente',
    subtitle: 'Verifica nome, cognome e avatar associati al tuo account di classe.'
  },
  {
    id: 2,
    shortTitle: 'Anagrafica',
    title: 'Dati anagrafici',
    subtitle: 'Data e luogo di nascita per completare la tua scheda personale.'
  },
  {
    id: 3,
    shortTitle: 'Contatti',
    title: 'Contatti dello studente',
    subtitle: 'I tuoi recapiti diretti, con l\'email già collegata al tuo account.'
  },
  {
    id: 4,
    shortTitle: 'Famiglia',
    title: 'Referenti familiari',
    subtitle: 'Inserisci uno o più genitori, tutori o referenti autorizzati.'
  },
  {
    id: 5,
    shortTitle: 'Riservate',
    title: 'Informazioni importanti',
    subtitle: 'Sezione facoltativa e protetta per eventuali allergie o note essenziali.'
  }
];

function cleanFirstNameValue(value?: string | null): string {
  return isPlaceholderFirstName(value) ? '' : (value || '').trim();
}

function cleanLastNameValue(value?: string | null): string {
  return isPlaceholderLastName(value) ? '' : (value || '').trim();
}

export const StudentProfileModule: React.FC<StudentProfileModuleProps> = ({
  bundle,
  viewerUserId,
  viewerRole,
  initialStep = 1,
  mandatory = false,
  onRefreshProfile,
  onIdentitySaved,
  onEmailSaved,
  onClose,
  onCompleted,
  onNotify
}) => {
  const { confirmAction } = useConfirm();
  const [step, setStep] = useState<ProfileModuleStep>(initialStep);
  const [saving, setSaving] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});

  const bundleHasSavedIdentity = hasValidStudentIdentity(bundle.firstName, bundle.lastName);

  // Step 1 — Identity (pre-populated from account without placeholders)
  const [firstName, setFirstName] = useState(() => cleanFirstNameValue(bundle.firstName));
  const [lastName, setLastName] = useState(() => cleanLastNameValue(bundle.lastName));
  const [avatarId, setAvatarId] = useState(bundle.avatarId || 'avatar-blue');
  const [editingIdentity, setEditingIdentity] = useState(!bundleHasSavedIdentity);

  // Step 2 — Dati Anagrafici
  const [birthDate, setBirthDate] = useState(bundle.details.birthDate || '');
  const [birthPlace, setBirthPlace] = useState(bundle.details.birthPlace || '');
  const [residenceCity, setResidenceCity] = useState(bundle.details.residenceCity || '');

  // Step 3 — Contatti Studente
  const [email, setEmail] = useState(bundle.email || '');
  const [phone, setPhone] = useState(bundle.details.phone || '');

  // Step 4 — Referenti Familiari
  const [familyContacts, setFamilyContacts] = useState<StudentFamilyContact[]>(bundle.familyContacts || []);
  const [showFamilyForm, setShowFamilyForm] = useState((bundle.familyContacts || []).length === 0);
  const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);
  const [famFirstName, setFamFirstName] = useState('');
  const [famLastName, setFamLastName] = useState(() => cleanLastNameValue(bundle.lastName));
  const [famRelationType, setFamRelationType] = useState<FamilyRelationType>('GENITORE');
  const [famRelationLabel, setFamRelationLabel] = useState('');
  const [famPhone, setFamPhone] = useState('');
  const [famEmail, setFamEmail] = useState('');
  const [famPrimary, setFamPrimary] = useState((bundle.familyContacts || []).length === 0);

  // Step 5 — Informazioni Importanti (strictly explicit, never auto-inferred)
  const [allergies, setAllergies] = useState(bundle.sensitiveInfo?.allergies || '');
  const [medicalNotes, setMedicalNotes] = useState(bundle.sensitiveInfo?.medicalNotes || '');
  const [importantNotes, setImportantNotes] = useState(bundle.sensitiveInfo?.importantNotes || '');
  const [confirmSensitiveConsent, setConfirmSensitiveConsent] = useState(false);

  const prevUserIdRef = useRef<string>(bundle.userId);

  // Sync external bundle updates ONLY when switching users or populating previously empty fields
  // (Never wipe user's active edits while navigating or adding family contacts!)
  useEffect(() => {
    const cleanBundleFirst = cleanFirstNameValue(bundle.firstName);
    const cleanBundleLast = cleanLastNameValue(bundle.lastName);
    const hasIdentity = hasValidStudentIdentity(bundle.firstName, bundle.lastName);

    if (prevUserIdRef.current !== bundle.userId) {
      prevUserIdRef.current = bundle.userId;
      setFirstName(cleanBundleFirst);
      setLastName(cleanBundleLast);
      setAvatarId(bundle.avatarId || 'avatar-blue');
      setEditingIdentity(!hasIdentity);
      setEmail(bundle.email || '');
      setBirthDate(bundle.details.birthDate || '');
      setBirthPlace(bundle.details.birthPlace || '');
      setResidenceCity(bundle.details.residenceCity || '');
      setPhone(bundle.details.phone || '');
      setAllergies(bundle.sensitiveInfo?.allergies || '');
      setMedicalNotes(bundle.sensitiveInfo?.medicalNotes || '');
      setImportantNotes(bundle.sensitiveInfo?.importantNotes || '');
      setFamilyContacts(bundle.familyContacts || []);
      setShowFamilyForm((bundle.familyContacts || []).length === 0);
      return;
    }

    setFamilyContacts(bundle.familyContacts || []);
    setFirstName((prev) => (prev.trim() ? prev : cleanBundleFirst));
    setLastName((prev) => (prev.trim() ? prev : cleanBundleLast));
    setEmail((prev) => (prev.trim() ? prev : bundle.email || ''));
    setBirthDate((prev) => (prev.trim() ? prev : bundle.details.birthDate || ''));
    setBirthPlace((prev) => (prev.trim() ? prev : bundle.details.birthPlace || ''));
    setResidenceCity((prev) => (prev.trim() ? prev : bundle.details.residenceCity || ''));
    setPhone((prev) => (prev.trim() ? prev : bundle.details.phone || ''));
    if (bundle.sensitiveInfo) {
      setAllergies((prev) => (prev.trim() ? prev : bundle.sensitiveInfo?.allergies || ''));
      setMedicalNotes((prev) => (prev.trim() ? prev : bundle.sensitiveInfo?.medicalNotes || ''));
      setImportantNotes((prev) => (prev.trim() ? prev : bundle.sensitiveInfo?.importantNotes || ''));
    }
  }, [bundle]);

  const liveCompletion = useMemo(() => {
    return calculateProfileCompletion({
      firstName,
      lastName,
      email,
      details: {
        birthDate,
        birthPlace,
        phone,
        residenceCity
      },
      familyContacts
    });
  }, [firstName, lastName, email, birthDate, birthPlace, phone, residenceCity, familyContacts]);

  const activeStepMeta = STEPS.find((s) => s.id === step) || STEPS[0];
  const roleMeta = ROLE_LABELS[bundle.role] || ROLE_LABELS.STUDENT;

  const hasSensitiveDraft = Boolean(
    allergies.trim() || medicalNotes.trim() || importantNotes.trim()
  );

  const sensitiveChanged =
    allergies.trim() !== (bundle.sensitiveInfo?.allergies || '').trim() ||
    medicalNotes.trim() !== (bundle.sensitiveInfo?.medicalNotes || '').trim() ||
    importantNotes.trim() !== (bundle.sensitiveInfo?.importantNotes || '').trim();

  const resetFamilyForm = (openForm = false) => {
    setEditingFamilyId(null);
    setFamFirstName('');
    setFamLastName(lastName || bundle.lastName || '');
    setFamRelationType('GENITORE');
    setFamRelationLabel('');
    setFamPhone('');
    setFamEmail('');
    setFamPrimary(familyContacts.length === 0);
    setShowFamilyForm(openForm);
  };

  const startEditFamily = (c: StudentFamilyContact) => {
    setStepError(null);
    setEditingFamilyId(c.id);
    setFamFirstName(c.firstName);
    setFamLastName(c.lastName);
    setFamRelationType(c.relationType);
    setFamRelationLabel(c.relationLabel || '');
    setFamPhone(c.phone);
    setFamEmail(c.email);
    setFamPrimary(Boolean(c.isPrimary));
    setShowFamilyForm(true);
  };

  const persistCurrentStep = async (targetStep: ProfileModuleStep): Promise<boolean> => {
    setStepError(null);
    setFieldErrors({});

    if (targetStep === 1) {
      const cleanFirst = firstName.trim();
      const cleanLast = lastName.trim();
      if (!cleanFirst || isPlaceholderFirstName(cleanFirst)) {
        setFieldErrors({ firstName: 'Inserisci il tuo nome per continuare.' });
        setStepError('Inserisci il tuo nome per continuare.');
        return false;
      }
      if (mandatory && (!cleanLast || isPlaceholderLastName(cleanLast))) {
        setFieldErrors({ lastName: 'Inserisci anche il tuo cognome per continuare.' });
        setStepError('Inserisci anche il tuo cognome per continuare.');
        return false;
      }

      const identityChanged =
        cleanFirst !== cleanFirstNameValue(bundle.firstName) ||
        cleanLast !== cleanLastNameValue(bundle.lastName) ||
        avatarId !== (bundle.avatarId || 'avatar-blue');

      if (identityChanged) {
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
        await onRefreshProfile();
      }
      setEditingIdentity(false);
      return true;
    }

    if (targetStep === 2) {
      const bDateErr = validateBirthDate(birthDate, mandatory);
      const bPlaceErr = mandatory && !birthPlace.trim() ? 'Inserisci il tuo luogo di nascita.' : null;
      if (bDateErr || bPlaceErr) {
        setFieldErrors({ birthDate: bDateErr, birthPlace: bPlaceErr });
        setStepError(bDateErr || bPlaceErr || 'Controlla i dati anagrafici.');
        return false;
      }
      const detailsPatch = {
        birthDate: birthDate.trim(),
        birthPlace: birthPlace.trim(),
        residenceCity: residenceCity.trim()
      };
      try {
        await studentProfileAdapter.saveStudentDetails(bundle.userId, viewerUserId, viewerRole, detailsPatch);
        emitProfileUpdatedEvent(bundle.userId);
        await onRefreshProfile();
      } catch (err) {
        if (isOfflineOrNetworkError(err)) {
          enqueueOfflineAction('SAVE_STUDENT_DETAILS', 'Dati anagrafici profilo', {
            userId: bundle.userId,
            viewerUserId,
            viewerRole,
            details: detailsPatch
          });
          onNotify('Offline: dati anagrafici in coda per sincronizzazione');
          return true;
        }
        throw err;
      }
      return true;
    }

    if (targetStep === 3) {
      const cleanEmail = email.trim();
      const cleanPhone = phone.trim();
      const emailErr = validateEmail(cleanEmail, mandatory);
      const phoneErr = validatePhone(cleanPhone, mandatory);
      if (emailErr || phoneErr) {
        setFieldErrors({ email: emailErr, phone: phoneErr });
        setStepError(emailErr || phoneErr || 'Controlla i contatti inseriti.');
        return false;
      }

      if (cleanEmail && cleanEmail !== (bundle.email || '').trim()) {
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

      try {
        await studentProfileAdapter.saveStudentDetails(bundle.userId, viewerUserId, viewerRole, {
          phone: cleanPhone
        });
        emitProfileUpdatedEvent(bundle.userId);
        await onRefreshProfile();
      } catch (err) {
        if (isOfflineOrNetworkError(err)) {
          enqueueOfflineAction('SAVE_STUDENT_DETAILS', 'Telefono studente', {
            userId: bundle.userId,
            viewerUserId,
            viewerRole,
            details: { phone: cleanPhone }
          });
          onNotify('Offline: numero di telefono salvato in coda');
          return true;
        }
        throw err;
      }
      return true;
    }

    if (targetStep === 4) {
      const hasTypedFamily =
        showFamilyForm &&
        (famFirstName.trim() || famPhone.trim() || famEmail.trim());
      let savedContactNow: StudentFamilyContact | null = null;
      if (hasTypedFamily) {
        savedContactNow = await saveInlineFamilyContact();
        if (!savedContactNow) return false;
      }
      const activeList = savedContactNow
        ? [...familyContacts.filter((c) => c.id !== savedContactNow!.id), savedContactNow]
        : familyContacts;
      const validExisting = activeList.some(
        (c) =>
          c.firstName.trim().length > 0 &&
          (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
      );
      if (mandatory && !validExisting) {
        setStepError('Aggiungi almeno un referente familiare con telefono o email per continuare.');
        return false;
      }
      return true;
    }

    if (targetStep === 5) {
      if ((hasSensitiveDraft || sensitiveChanged) && hasSensitiveDraft && !confirmSensitiveConsent) {
        setStepError(
          'Conferma di voler salvare le informazioni riservate selezionando la casella dedicata qui sotto.'
        );
        return false;
      }

      const cleanFirst = firstName.trim();
      const cleanLast = lastName.trim();
      const cleanEmail = email.trim();

      // Sync any edited identity / email from earlier steps before final completion
      if (
        cleanFirst &&
        !isPlaceholderFirstName(cleanFirst) &&
        (cleanFirst !== cleanFirstNameValue(bundle.firstName) ||
          cleanLast !== cleanLastNameValue(bundle.lastName) ||
          avatarId !== (bundle.avatarId || 'avatar-blue'))
      ) {
        await studentProfileAdapter.saveStudentIdentity(
          bundle.userId,
          viewerUserId,
          viewerRole,
          { firstName: cleanFirst, lastName: cleanLast, avatarId }
        );
        if (onIdentitySaved) {
          await onIdentitySaved(cleanFirst, cleanLast, avatarId);
        }
      }

      if (cleanEmail && isValidEmailInput(cleanEmail) && cleanEmail !== (bundle.email || '').trim()) {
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

      if (hasSensitiveDraft || sensitiveChanged) {
        await studentProfileAdapter.saveSensitiveInfo(bundle.userId, viewerUserId, viewerRole, {
          allergies: allergies.trim() || undefined,
          medicalNotes: medicalNotes.trim() || undefined,
          importantNotes: importantNotes.trim() || undefined
        });
      }

      const effectiveBirthDate = birthDate.trim() || bundle.details.birthDate || '';
      const effectiveBirthPlace = birthPlace.trim() || bundle.details.birthPlace || '';
      const effectiveResidence = residenceCity.trim() || bundle.details.residenceCity || '';
      const effectivePhone = phone.trim() || bundle.details.phone || '';
      const effectiveEmail = cleanEmail || bundle.email || '';

      const finalCheck = calculateProfileCompletion({
        firstName: cleanFirst,
        lastName: cleanLast,
        email: effectiveEmail,
        details: {
          birthDate: effectiveBirthDate,
          birthPlace: effectiveBirthPlace,
          phone: effectivePhone,
          residenceCity: effectiveResidence
        },
        familyContacts
      });

      if (mandatory && finalCheck.percentage < 100) {
        const missingStep = getFirstIncompleteModuleStep({
          firstName: cleanFirst,
          lastName: cleanLast,
          email: effectiveEmail,
          details: {
            birthDate: effectiveBirthDate,
            birthPlace: effectiveBirthPlace,
            phone: effectivePhone
          },
          familyContacts
        });
        setStep(missingStep);
        setStepError(
          `Completa tutti i campi obbligatori prima di confermare (${finalCheck.missingItems.map((i) => i.label).join(', ')}).`
        );
        return false;
      }

      const detailsPatch: Partial<StudentPersonalDetails> = {};
      if (effectiveBirthDate) detailsPatch.birthDate = effectiveBirthDate;
      if (effectiveBirthPlace) detailsPatch.birthPlace = effectiveBirthPlace;
      if (residenceCity.trim() || bundle.details.residenceCity) {
        detailsPatch.residenceCity = residenceCity.trim();
      }
      if (effectivePhone) detailsPatch.phone = effectivePhone;

      await studentProfileAdapter.markProfileCompleted(
        bundle.userId,
        viewerUserId,
        viewerRole,
        detailsPatch
      );
      if (finalCheck.percentage >= 100) {
        markProfileLocallyCompleted(bundle.userId, bundle.classId);
      }
      emitProfileUpdatedEvent(bundle.userId);
      emitProfileCompletedEvent(bundle.userId);
      await onRefreshProfile();
      return true;
    }

    return true;
  };

  const saveInlineFamilyContact = async (): Promise<StudentFamilyContact | null> => {
    setStepError(null);
    if (!famFirstName.trim()) {
      setStepError('Inserisci il nome del referente familiare.');
      return null;
    }
    if (!famPhone.trim() && !famEmail.trim()) {
      setStepError('Inserisci almeno un numero di telefono o un\'email per il referente.');
      return null;
    }
    if (famPhone.trim() && !isValidPhoneInput(famPhone)) {
      setStepError('Il numero di telefono del referente non sembra valido.');
      return null;
    }
    if (famEmail.trim() && !isValidEmailInput(famEmail)) {
      setStepError('L\'indirizzo email del referente non sembra valido.');
      return null;
    }

    const saved = await studentProfileAdapter.upsertFamilyContact(bundle.userId, viewerUserId, viewerRole, {
      ...(editingFamilyId ? { id: editingFamilyId } : {}),
      firstName: famFirstName.trim(),
      lastName: famLastName.trim(),
      relationType: famRelationType,
      relationLabel: famRelationType === 'ALTRO' ? famRelationLabel.trim() : undefined,
      phone: famPhone.trim(),
      email: famEmail.trim(),
      isPrimary: famPrimary
    });
    setFamilyContacts((prev) => {
      const next = prev.some((c) => c.id === saved.id)
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved];
      if (saved.isPrimary) {
        return next.map((c) => (c.id === saved.id ? c : { ...c, isPrimary: false }));
      }
      return next;
    });
    emitProfileUpdatedEvent(bundle.userId);
    await onRefreshProfile();
    resetFamilyForm(false);
    onNotify(editingFamilyId ? 'Referente aggiornato' : 'Referente aggiunto');
    return saved;
  };

  const handleSaveFamilyClick = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await saveInlineFamilyContact();
    } catch (err: any) {
      setStepError(err?.message || 'Impossibile salvare il referente familiare.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFamily = async (contactId: string) => {
    const confirmed = await confirmAction({
      title: 'Rimuovi referente familiare',
      message: 'Vuoi rimuovere questo referente familiare dal profilo?',
      confirmLabel: 'Rimuovi',
      tone: 'danger'
    });
    if (!confirmed) return;
    try {
      setSaving(true);
      await studentProfileAdapter.deleteFamilyContact(
        bundle.userId,
        viewerUserId,
        viewerRole,
        contactId
      );
      setFamilyContacts((prev) => prev.filter((c) => c.id !== contactId));
      emitProfileUpdatedEvent(bundle.userId);
      await onRefreshProfile();
      onNotify('Referente rimosso');
    } catch (err: any) {
      setStepError(err?.message || 'Errore durante la rimozione del referente.');
    } finally {
      setSaving(false);
    }
  };

  const handleStepSelect = async (nextStep: ProfileModuleStep) => {
    if (nextStep === step || saving) return;
    try {
      setSaving(true);
      const ok = await persistCurrentStep(step);
      if (ok) {
        setStep(nextStep);
      }
    } catch (err: any) {
      setStepError(err?.message || 'Errore durante il salvataggio.');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    try {
      setSaving(true);
      const ok = await persistCurrentStep(step);
      if (!ok) return;

      if (step < 5) {
        setStep((step + 1) as ProfileModuleStep);
      } else {
        onCompleted();
      }
    } catch (err: any) {
      setStepError(err?.message || 'Impossibile salvare i dati.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndExit = async () => {
    try {
      setSaving(true);
      if (mandatory) {
        // Best-effort draft save of valid non-empty fields before dismissing the initial prompt
        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        if (cleanFirst && !isPlaceholderFirstName(cleanFirst)) {
          await studentProfileAdapter
            .saveStudentIdentity(bundle.userId, viewerUserId, viewerRole, {
              firstName: cleanFirst,
              lastName: cleanLast,
              avatarId
            })
            .catch(() => {});
        }
        const detailsDraft: Partial<StudentPersonalDetails> = {};
        if (birthDate.trim()) detailsDraft.birthDate = birthDate.trim();
        if (birthPlace.trim()) detailsDraft.birthPlace = birthPlace.trim();
        if (residenceCity.trim()) detailsDraft.residenceCity = residenceCity.trim();
        if (phone.trim() && isValidPhoneInput(phone)) detailsDraft.phone = phone.trim();
        if (Object.keys(detailsDraft).length > 0) {
          await studentProfileAdapter
            .saveStudentDetails(bundle.userId, viewerUserId, viewerRole, detailsDraft)
            .catch(() => {});
        }
        if (email.trim() && isValidEmailInput(email) && email.trim() !== (bundle.email || '').trim()) {
          await studentProfileAdapter
            .saveStudentEmail(bundle.userId, viewerUserId, viewerRole, email.trim())
            .catch(() => {});
        }
        emitProfileUpdatedEvent(bundle.userId);
        await onRefreshProfile();
        onClose();
        return;
      }

      const ok = await persistCurrentStep(step);
      if (!ok) return;
      onNotify('Bozza del profilo salvata');
      onClose();
    } catch (err: any) {
      setStepError(err?.message || 'Impossibile salvare la bozza.');
    } finally {
      setSaving(false);
    }
  };

  const canSkipStep1Inputs = hasValidStudentIdentity(bundle.firstName, bundle.lastName) && !editingIdentity;

  return (
    <div className="space-y-5">
      {/* Top Bar of Module */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {!mandatory ? (
          <button
            type="button"
            onClick={handleSaveAndExit}
            disabled={saving}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 min-h-[40px] self-start cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Salva ed esci al Profilo</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 flex-wrap self-start">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Richiesta iniziale di classe</span>
            </div>
            <button
              type="button"
              onClick={handleSaveAndExit}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 shadow-xs transition cursor-pointer"
              title="Salva i progressi attuali ed entra nell'app"
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
              <span>Chiudi ed entra nell'app</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
          <span>Passaggio {step} di 5</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-slate-900">
            Profilo {liveCompletion.percentage}% completo
          </span>
        </div>
      </div>

      {/* Interactive Progress & Stepper Card */}
      <SurfaceCard padding="md">
        <InteractiveCompletionBar
          variant="wizard"
          completion={liveCompletion}
          activeStep={step}
          disabled={saving}
          onSelectStep={handleStepSelect}
          milestones={buildProfileMilestones({
            firstName,
            lastName,
            email: email.trim() || bundle.email,
            birthDate,
            birthPlace,
            phone,
            hasFamilyContact: familyContacts.some(
              (c) =>
                c.firstName.trim().length > 0 &&
                (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
            ),
            hasSensitiveInfo: Boolean(
              allergies.trim() ||
                medicalNotes.trim() ||
                importantNotes.trim() ||
                bundle.completion.hasSensitiveInfo
            )
          })}
        />
      </SurfaceCard>

      {/* Active Step Content Card */}
      <SurfaceCard padding="lg" className="space-y-6">
        <div className="space-y-1">
          <SectionLabel>Step {step} di 5 · {activeStepMeta.shortTitle}</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {activeStepMeta.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {activeStepMeta.subtitle}
          </p>
        </div>

        {stepError && (
          <InlineAlert tone="danger">
            {stepError}
          </InlineAlert>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={`step-${step}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="space-y-5"
          >
            {/* STEP 1 — IDENTITÀ */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="rounded-xl bg-[#F7F8FA] border border-slate-200/80 p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AvatarIcon avatarId={avatarId} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {firstName || 'Nome non inserito'} {lastName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {bundle.className || 'Classe attiva'} · {roleMeta.title}
                      </p>
                    </div>
                  </div>

                  {canSkipStep1Inputs && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Dati già salvati</span>
                    </span>
                  )}
                </div>

                {canSkipStep1Inputs ? (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-slate-900">
                        Nome e cognome già sincronizzati ({firstName} {lastName})
                      </p>
                      <p className="text-xs text-slate-600">
                        Non è necessario cancellarli o reinserirli: puoi procedere direttamente al passaggio successivo.
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      icon={<Edit3 className="w-3.5 h-3.5" />}
                      onClick={() => setEditingIdentity(true)}
                      className="shrink-0"
                    >
                      Modifica nome o cognome
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
                      <InputField
                        label="Nome *"
                        value={firstName}
                        error={fieldErrors.firstName}
                        onChange={(e) => {
                          setFirstName(e.target.value);
                          if (fieldErrors.firstName) setFieldErrors((p) => ({ ...p, firstName: null }));
                        }}
                        placeholder="Es. Paolo"
                        autoComplete="given-name"
                      />
                      <InputField
                        label={mandatory ? 'Cognome *' : 'Cognome'}
                        value={lastName}
                        error={fieldErrors.lastName}
                        onChange={(e) => {
                          setLastName(e.target.value);
                          if (fieldErrors.lastName) setFieldErrors((p) => ({ ...p, lastName: null }));
                        }}
                        placeholder="Es. Cusimano"
                        autoComplete="family-name"
                      />
                    </div>
                    {hasValidStudentIdentity(bundle.firstName, bundle.lastName) && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setFirstName(cleanFirstNameValue(bundle.firstName));
                            setLastName(cleanLastNameValue(bundle.lastName));
                            setEditingIdentity(false);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Ripristina e mantieni nome salvato
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    Colore Avatar
                  </span>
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
              </div>
            )}

            {/* STEP 2 — DATI ANAGRAFICI */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
                  <InputField
                    label={mandatory ? 'Data di nascita *' : 'Data di nascita'}
                    type="date"
                    value={birthDate}
                    error={fieldErrors.birthDate}
                    onChange={(e) => {
                      setBirthDate(e.target.value);
                      if (fieldErrors.birthDate) setFieldErrors((p) => ({ ...p, birthDate: null }));
                    }}
                    autoComplete="bday"
                  />
                  <InputField
                    label={mandatory ? 'Luogo di nascita *' : 'Luogo di nascita'}
                    type="text"
                    placeholder="Es. Pozzallo (RG)"
                    value={birthPlace}
                    error={fieldErrors.birthPlace}
                    onChange={(e) => {
                      setBirthPlace(e.target.value);
                      if (fieldErrors.birthPlace) setFieldErrors((p) => ({ ...p, birthPlace: null }));
                    }}
                  />
                </div>
                <InputField
                  label="Città di residenza (opzionale)"
                  type="text"
                  placeholder="Es. Milano"
                  value={residenceCity}
                  onChange={(e) => setResidenceCity(e.target.value)}
                  autoComplete="address-level2"
                />
              </div>
            )}

            {/* STEP 3 — CONTATTI DELLO STUDENTE */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*]:min-w-0">
                  <InputField
                    label={mandatory ? "Email dell'account *" : "Email dell'account"}
                    type="email"
                    inputMode="email"
                    value={email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: null }));
                    }}
                    placeholder="Es. nome@studente.it"
                    autoComplete="email"
                    hint="Inserisci o aggiorna il tuo indirizzo email di contatto."
                  />
                  <InputField
                    label={mandatory ? 'Numero di telefono *' : 'Numero di telefono'}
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
                    hint="Visibile solo a te e all'Admin della tua classe."
                  />
                </div>
              </div>
            )}

            {/* STEP 4 — REFERENTI FAMILIARI */}
            {step === 4 && (
              <div className="space-y-4">
                {familyContacts.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 px-4">
                    {familyContacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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

                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            type="button"
                            onClick={() => startEditFamily(contact)}
                            icon={<Edit3 className="w-3.5 h-3.5" />}
                          >
                            Modifica
                          </Button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFamily(contact.id)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            aria-label="Rimuovi referente"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!showFamilyForm ? (
                  <Button
                    variant="secondary"
                    size="md"
                    type="button"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => resetFamilyForm(true)}
                  >
                    Aggiungi referente
                  </Button>
                ) : (
                  <div className="rounded-xl border border-slate-200/90 bg-[#F7F8FA] p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <SectionLabel>
                        {editingFamilyId ? 'Modifica referente' : 'Nuovo referente familiare'}
                      </SectionLabel>
                      {familyContacts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => resetFamilyForm(false)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                          aria-label="Chiudi modulo referente"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
                      <InputField
                        label="Nome *"
                        placeholder="Es. Mario"
                        value={famFirstName}
                        onChange={(e) => setFamFirstName(e.target.value)}
                      />
                      <InputField
                        label="Cognome"
                        placeholder="Es. Cusimano"
                        value={famLastName}
                        onChange={(e) => setFamLastName(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 [&>*]:min-w-0">
                      <div className="space-y-1.5 w-full min-w-0">
                        <label className="block text-xs font-semibold text-slate-700">
                          Relazione
                        </label>
                        <div className="relative w-full min-w-0">
                          <select
                            value={famRelationType}
                            onChange={(e) => setFamRelationType(e.target.value as FamilyRelationType)}
                            className="block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] pl-3 sm:pl-3.5 pr-9 sm:pr-10 py-2 rounded-xl border border-slate-200/90 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
                          >
                            <option value="GENITORE">Genitore</option>
                            <option value="TUTORE">Tutore</option>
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
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="+39 335 000 0000"
                        value={famPhone}
                        onChange={(e) => setFamPhone(e.target.value)}
                      />
                      <InputField
                        label="Email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="referente@esempio.it"
                        value={famEmail}
                        onChange={(e) => setFamEmail(e.target.value)}
                      />
                    </div>

                    <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={famPrimary}
                        onChange={(e) => setFamPrimary(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Contatto familiare principale</span>
                    </label>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      {familyContacts.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          onClick={() => resetFamilyForm(false)}
                        >
                          Annulla
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        type="button"
                        loading={saving}
                        onClick={handleSaveFamilyClick}
                        icon={<Check className="w-3.5 h-3.5" />}
                      >
                        {editingFamilyId ? 'Aggiorna referente' : 'Salva referente'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 5 — INFORMAZIONI IMPORTANTI (RISERVATE) */}
            {step === 5 && (
              <div className="space-y-4">
                <InlineAlert
                  tone="info"
                  title="Informazioni riservate"
                  action={<Lock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />}
                >
                  Le informazioni inserite in questa sezione sono facoltative e saranno visibili esclusivamente a te e agli Admin autorizzati della tua classe. Non compaiono mai ad altri studenti, Controller, calendario, notifiche o file .ics.
                </InlineAlert>

                <TextareaField
                  label="Allergie (opzionale)"
                  rows={2}
                  placeholder="Es. Allergia alle arachidi, intolleranza al lattosio (lascia vuoto se nessuna)"
                  value={allergies}
                  onChange={(e) => {
                    setAllergies(e.target.value);
                    setConfirmSensitiveConsent(false);
                  }}
                />

                <TextareaField
                  label="Note mediche o esigenze rilevanti (opzionale)"
                  rows={2}
                  placeholder="Informazioni utili per uscite didattiche o emergenze"
                  value={medicalNotes}
                  onChange={(e) => {
                    setMedicalNotes(e.target.value);
                    setConfirmSensitiveConsent(false);
                  }}
                />

                <TextareaField
                  label="Note importanti (opzionale)"
                  rows={2}
                  placeholder="Eventuali comunicazioni importanti che scegli di condividere"
                  value={importantNotes}
                  onChange={(e) => {
                    setImportantNotes(e.target.value);
                    setConfirmSensitiveConsent(false);
                  }}
                />

                {hasSensitiveDraft && (
                  <label className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-3 flex items-start gap-2.5 text-xs text-amber-950 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={confirmSensitiveConsent}
                      onChange={(e) => setConfirmSensitiveConsent(e.target.checked)}
                      className="w-4 h-4 rounded border-amber-400 text-blue-600 focus:ring-blue-500 mt-0.5 shrink-0"
                    />
                    <span className="leading-relaxed">
                      Confermo di voler salvare esplicitamente queste informazioni riservate nell'area protetta, accessibile solo a me e all'Admin della mia classe.
                    </span>
                  </label>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Navigation Controls */}
        <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            {step > 1 ? (
              <Button
                variant="secondary"
                size="md"
                type="button"
                disabled={saving}
                onClick={() => {
                  setStepError(null);
                  setStep((step - 1) as ProfileModuleStep);
                }}
                icon={<ArrowLeft className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                Indietro
              </Button>
            ) : !mandatory ? (
              <Button
                variant="ghost"
                size="md"
                type="button"
                disabled={saving}
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Annulla
              </Button>
            ) : null}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {step < 5 && !mandatory && (
              <Button
                variant="ghost"
                size="md"
                type="button"
                disabled={saving}
                onClick={handleSaveAndExit}
              >
                Salva e continua dopo
              </Button>
            )}

            <Button
              variant="primary"
              size="md"
              type="button"
              loading={saving}
              onClick={handleNext}
              icon={step === 5 ? <ShieldCheck className="w-4 h-4" /> : undefined}
            >
              {step === 5 ? (
                <span>{mandatory ? 'Salva, invia e accedi' : 'Salva e completa il profilo'}</span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span>Salva e continua</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </Button>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
};
