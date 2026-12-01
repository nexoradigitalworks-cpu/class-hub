import {
  MissingProfileField,
  ProfileCompletionSummary,
  StudentFamilyContact,
  StudentPersonalDetails,
  StudentSensitiveInfo
} from '../types';

export interface CompletionCheckInput {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  details?: Partial<StudentPersonalDetails> | null;
  familyContacts?: StudentFamilyContact[] | null;
  sensitiveInfo?: Partial<StudentSensitiveInfo> | null;
}

export function isPlaceholderFirstName(firstName?: string | null): boolean {
  const normalized = (firstName || '').trim().toLowerCase();
  return !normalized || normalized === 'studente';
}

export function isPlaceholderLastName(lastName?: string | null): boolean {
  const normalized = (lastName || '').trim().toLowerCase();
  return !normalized || normalized === 'classhub';
}

export function hasValidStudentIdentity(
  firstName?: string | null,
  lastName?: string | null
): boolean {
  return !isPlaceholderFirstName(firstName) && !isPlaceholderLastName(lastName);
}

/**
 * Computes transparent profile completion metrics.
 * Sensitive medical/allergy info is intentionally OPTIONAL and never counted as missing
 * so students are never pressured to disclose confidential health details.
 */
export function calculateProfileCompletion(input: CompletionCheckInput): ProfileCompletionSummary {
  const checks: Array<{
    key: string;
    label: string;
    section: MissingProfileField['section'];
    satisfied: boolean;
  }> = [
    {
      key: 'firstName',
      label: 'Nome',
      section: 'identity',
      satisfied: !isPlaceholderFirstName(input.firstName)
    },
    {
      key: 'lastName',
      label: 'Cognome',
      section: 'identity',
      satisfied: !isPlaceholderLastName(input.lastName)
    },
    {
      key: 'email',
      label: 'Email studente',
      section: 'contacts',
      satisfied: Boolean(input.email && input.email.trim().length > 0)
    },
    {
      key: 'birthDate',
      label: 'Data di nascita',
      section: 'anagrafica',
      satisfied: Boolean(input.details?.birthDate && input.details.birthDate.trim().length > 0)
    },
    {
      key: 'birthPlace',
      label: 'Luogo di nascita',
      section: 'anagrafica',
      satisfied: Boolean(input.details?.birthPlace && input.details.birthPlace.trim().length > 0)
    },
    {
      key: 'phone',
      label: 'Telefono studente',
      section: 'contacts',
      satisfied: Boolean(input.details?.phone && input.details.phone.trim().length >= 5)
    },
    {
      key: 'family',
      label: 'Almeno un referente familiare',
      section: 'family',
      satisfied: Boolean(
        input.familyContacts &&
          input.familyContacts.some(
            c =>
              c.firstName.trim().length > 0 &&
              (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
          )
      )
    }
  ];

  const totalCount = checks.length;
  const completedCount = checks.filter(c => c.satisfied).length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const missingItems: MissingProfileField[] = checks
    .filter(c => !c.satisfied)
    .map(({ key, label, section }) => ({ key, label, section }));

  const hasSensitiveInfo = Boolean(
    input.sensitiveInfo &&
      (input.sensitiveInfo.allergies?.trim() ||
        input.sensitiveInfo.medicalNotes?.trim() ||
        input.sensitiveInfo.importantNotes?.trim())
  );

  const hasStartedModule = Boolean(
    (input.details?.birthDate && input.details.birthDate.trim().length > 0) ||
      (input.details?.birthPlace && input.details.birthPlace.trim().length > 0) ||
      (input.details?.phone && input.details.phone.trim().length >= 5) ||
      (input.details?.residenceCity && input.details.residenceCity.trim().length > 0) ||
      (input.familyContacts && input.familyContacts.length > 0)
  );

  return {
    percentage,
    completedCount,
    totalCount,
    missingItems,
    hasSensitiveInfo,
    hasStartedModule
  };
}

export type ProfileModuleStep = 1 | 2 | 3 | 4 | 5;

export function getFirstIncompleteModuleStep(input: CompletionCheckInput): ProfileModuleStep {
  if (!hasValidStudentIdentity(input.firstName, input.lastName)) return 1;
  if (!input.details?.birthDate?.trim() || !input.details?.birthPlace?.trim()) return 2;
  if (!input.email?.trim() || !input.details?.phone || input.details.phone.trim().length < 5) return 3;
  const hasFamily = Boolean(
    input.familyContacts &&
      input.familyContacts.some(
        (c) => c.firstName.trim().length > 0 && (c.phone.trim().length >= 5 || c.email.trim().length >= 5)
      )
  );
  if (!hasFamily) return 4;
  return 1;
}

export function formatRelationDisplay(
  relationType: StudentFamilyContact['relationType'],
  relationLabel?: string
): string {
  if (relationType === 'GENITORE') return 'Genitore';
  if (relationType === 'TUTORE') return 'Tutore';
  return relationLabel?.trim() || 'Referente autorizzato';
}

export function isProfileLocallyCompleted(userId: string, classId?: string | null): boolean {
  if (typeof window === 'undefined' || !userId) return false;
  try {
    if (localStorage.getItem(`classhub_profile_completed_${userId}`) === 'true') {
      return true;
    }
    if (classId && localStorage.getItem(`classhub_profile_completed_${userId}_${classId}`) === 'true') {
      return true;
    }
  } catch {
    // localStorage might be unavailable
  }
  return false;
}

export function markProfileLocallyCompleted(userId: string, classId?: string | null): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    localStorage.setItem(`classhub_profile_completed_${userId}`, 'true');
    if (classId) {
      localStorage.setItem(`classhub_profile_completed_${userId}_${classId}`, 'true');
    }
  } catch {
    // localStorage might be unavailable
  }
}

