export type UserRole = 'STUDENT' | 'CONTROLLER' | 'ADMIN';

export interface UserMembership {
  classId: string;
  className: string;
  classCode: string;
  role: UserRole;
  joinedAt: string;
}

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatarId: string;
  classId?: string | null;
  activeClassId?: string | null;
  className?: string | null;
  createdAt: string;
}

export interface Classroom {
  id: string;
  name: string;
  code: string;
  schoolName?: string;
  academicYear?: string;
  createdBy: string;
  createdAt: string;
  allowSelfJoin?: boolean;
  lockVolunteersOnDeadline?: boolean;
  controllerCanCreateNotices?: boolean;
  adminEmail?: string;
}

export interface ClassMember {
  id?: string;
  userId: string;
  classId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatarId: string;
  joinedAt: string;
}

export type ActivityTypeCategory = 'VERIFICA' | 'INTERROGAZIONE' | 'EVENTO' | 'PERSONALE';

export interface CalendarEvent {
  id: string;
  title: string;
  subject?: string;
  type: ActivityTypeCategory | string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime?: string; // HH:mm
  description?: string;
  teacher?: string;
  isPersonal: boolean;
  authorId: string;
  authorName: string;
  classId?: string;
  interrogationId?: string;
  createdAt?: string;
}

export type VolunteerStatus = 'VOLUNTEER' | 'EXAMINED' | 'NOT_EXAMINED' | 'ABSENT';

export interface VolunteerSlot {
  userId: string;
  userName: string;
  userAvatar: string;
  timestamp: string;
  status?: VolunteerStatus;
  notes?: string;
}

export interface Interrogation {
  id: string;
  title: string;
  subject: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  maxVolunteers: number;
  deadline?: string;
  volunteers: VolunteerSlot[];
  volunteerIds: string[];
  examinedStudentIds?: string[];
  status: 'OPEN' | 'FULL' | 'CLOSED';
  teacher?: string;
  notes?: string;
  classId?: string;
}

export interface PushPreferences {
  verifiche: boolean;
  interrogazioni: boolean;
  eventi: boolean;
  avvisi: boolean;
  promemoria: boolean;
  materiali: boolean;
  sondaggi: boolean;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  priority: 'NORMAL' | 'HIGH';
  linkedEventId?: string;
  authorName: string;
  authorRole?: string;
  classId?: string;
  createdAt?: string;
}

export interface MaterialItem {
  id: string;
  subject: string;
  title: string;
  description: string;
  url?: string;
  fileData?: string; // base64 data URL for local PDF/PNG/images
  fileName?: string;
  fileSize?: string;
  fileType: 'PDF' | 'PNG' | 'DOC' | 'LINK' | 'SLIDES';
  date: string;
  authorName?: string;
  classId?: string;
}

export interface SurveyOption {
  id: string;
  text: string;
  votesCount: number;
  votedUserIds?: string[];
}

export interface Survey {
  id: string;
  title: string;
  question: string;
  options: SurveyOption[];
  status: 'OPEN' | 'CLOSED';
  deadline?: string;
  createdAt: string;
  totalVotes?: number;
  authorName?: string;
  classId?: string;
}

export interface RepresentationItem {
  id: string;
  category: 'PROPOSTA' | 'DOMANDA_PROF' | 'ASSEMBLEA' | 'OBIETTIVO' | 'ATTIVITA';
  title: string;
  description: string;
  status?: 'IN_ATTESA' | 'IN_CORSO' | 'DISCUSSO' | 'APPROVATO' | 'RESPINTO';
  date: string;
  authorName?: string;
  classId?: string;
}

export interface ClassroomControl {
  classId: string;
  name: string;
  academicYear: string;
  schoolName: string;
  classCode: string; // e.g., 'cls-4sa-9k'
  allowSelfJoin: boolean;
  lockVolunteersOnDeadline: boolean;
  controllerCanCreateNotices: boolean;
  adminEmail: string;
  createdAt: string;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number; // 1 = Lun, 2 = Mar, ..., 6 = Sab
  hour: number; // 1 to 6 (e.g. 1ª ora 08:00 - 09:00)
  timeRange: string;
  subject: string;
  teacher?: string;
  room?: string;
}

export interface SubjectItem {
  id: string;
  name: string;
  category?: 'SCIENTIFICA' | 'UMANISTICA' | 'LINGUISTICA' | 'ARTISTICA_MOTORIA' | 'ALTRO';
  color: string; // e.g. 'blue', 'cyan', 'teal', 'emerald', 'purple', 'amber', 'rose', 'indigo', 'pink', 'orange', 'slate'
  defaultTeacher?: string;
  defaultRoom?: string;
  description?: string;
  classId?: string;
}

export type FamilyRelationType = 'GENITORE' | 'TUTORE' | 'ALTRO';

export interface StudentPersonalDetails {
  userId: string;
  birthDate?: string; // YYYY-MM-DD
  birthPlace?: string;
  phone?: string;
  residenceCity?: string;
  appleCalendarEnabled?: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export interface StudentFamilyContact {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  relationType: FamilyRelationType;
  relationLabel?: string;
  phone: string;
  email: string;
  isPrimary?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentSensitiveInfo {
  userId: string;
  allergies?: string;
  medicalNotes?: string;
  importantNotes?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export type ProfileSectionKey = 'identity' | 'anagrafica' | 'contacts' | 'family' | 'sensitive';

export interface MissingProfileField {
  key: string;
  label: string;
  section: ProfileSectionKey;
}

export interface ProfileCompletionSummary {
  percentage: number;
  completedCount: number;
  totalCount: number;
  missingItems: MissingProfileField[];
  hasSensitiveInfo: boolean;
  hasStartedModule: boolean;
}

export interface StudentProfileBundle {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  avatarId: string;
  role: UserRole;
  classId?: string | null;
  className?: string | null;
  details: StudentPersonalDetails;
  familyContacts: StudentFamilyContact[];
  sensitiveInfo?: StudentSensitiveInfo | null;
  completion: ProfileCompletionSummary;
}

export interface StudentDirectoryEntry {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  avatarId: string;
  role: UserRole;
  joinedAt: string;
  birthDate?: string;
  phone?: string;
  updatedAt?: string;
  familyCount: number;
  completion: ProfileCompletionSummary;
}

