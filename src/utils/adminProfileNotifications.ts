import { StudentDirectoryEntry } from '../types';

const ADMIN_SEEN_PREFIX = 'classhub_admin_seen_profiles_v1';

function getStorageKey(adminUid: string, classId: string): string {
  return `${ADMIN_SEEN_PREFIX}_${adminUid}_${classId}`;
}

export function getAdminSeenProfilesMap(
  adminUid: string,
  classId: string
): Record<string, string> {
  if (typeof localStorage === 'undefined' || !adminUid || !classId) return {};
  try {
    const raw = localStorage.getItem(getStorageKey(adminUid, classId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getStudentCompletionSignature(entry: StudentDirectoryEntry): string {
  return entry.updatedAt || entry.joinedAt || 'complete-100';
}

export function getUnseenCompletedStudents(
  directory: StudentDirectoryEntry[],
  adminUid: string,
  classId: string
): StudentDirectoryEntry[] {
  const seenMap = getAdminSeenProfilesMap(adminUid, classId);
  return directory.filter((entry) => {
    if (entry.completion.percentage < 100) return false;
    const sig = getStudentCompletionSignature(entry);
    return seenMap[entry.userId] !== sig;
  });
}

export function markStudentsSeenByAdmin(
  adminUid: string,
  classId: string,
  entries: StudentDirectoryEntry[]
): void {
  if (typeof localStorage === 'undefined' || !adminUid || !classId || entries.length === 0) return;
  try {
    const current = getAdminSeenProfilesMap(adminUid, classId);
    for (const entry of entries) {
      if (entry.completion.percentage === 100) {
        current[entry.userId] = getStudentCompletionSignature(entry);
      }
    }
    localStorage.setItem(getStorageKey(adminUid, classId), JSON.stringify(current));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('classhub-admin-profiles-seen'));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function emitProfileCompletedEvent(userId: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('classhub-profile-completed', { detail: { userId } })
    );
  }
}

export function emitProfileUpdatedEvent(userId: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('classhub-profile-updated', { detail: { userId } })
    );
  }
}
