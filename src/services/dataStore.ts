import { format, addDays, subDays } from 'date-fns';
import { 
  UserProfile, CalendarEvent, Interrogation, Notice, 
  MaterialItem, Survey, RepresentationItem, VolunteerSlot, UserRole,
  ClassroomControl, TimetableSlot, Classroom, ClassMember, UserMembership, SubjectItem,
  StudentPersonalDetails, StudentFamilyContact, StudentSensitiveInfo
} from '../types';

const STORAGE_KEY = 'classhub_db_state_v5';

// Preset sample users including fake students and fake controllers
export const PRESET_USERS: UserProfile[] = [
  {
    uid: 'developer-test-uid',
    firstName: 'ClassHub Developer',
    lastName: 'Test Account',
    email: 'developer.test@classhub.edu',
    role: 'ADMIN',
    avatarId: 'avatar-indigo',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'sofia-controller-uid',
    firstName: 'Sofia',
    lastName: 'Bianchi',
    email: 'sofia.bianchi@liceo.edu.it',
    role: 'CONTROLLER',
    avatarId: 'avatar-emerald',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'matteo-controller-uid',
    firstName: 'Matteo',
    lastName: 'Ferrari',
    email: 'matteo.ferrari@liceo.edu.it',
    role: 'CONTROLLER',
    avatarId: 'avatar-amber',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'marco-student-uid',
    firstName: 'Marco',
    lastName: 'Rossi',
    email: 'marco.rossi@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-blue',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'giulia-student-uid',
    firstName: 'Giulia',
    lastName: 'Romano',
    email: 'giulia.romano@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-purple',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'alessandro-student-uid',
    firstName: 'Alessandro',
    lastName: 'Russo',
    email: 'alessandro.russo@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-teal',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'chiara-student-uid',
    firstName: 'Chiara',
    lastName: 'Colombo',
    email: 'chiara.colombo@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-rose',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'lorenzo-student-uid',
    firstName: 'Lorenzo',
    lastName: 'Ricci',
    email: 'lorenzo.ricci@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-cyan',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'elena-student-uid',
    firstName: 'Elena',
    lastName: 'Marino',
    email: 'elena.marino@liceo.edu.it',
    role: 'STUDENT',
    avatarId: 'avatar-violet',
    classId: 'cls-dev-test',
    activeClassId: 'cls-dev-test',
    className: 'ClassHub — Developer Test',
    createdAt: new Date().toISOString()
  }
];

export const DEFAULT_SUBJECTS: SubjectItem[] = [
  { id: 'sub-mat', name: 'Matematica', category: 'SCIENTIFICA', color: 'blue', defaultTeacher: 'Prof. Barbieri', defaultRoom: 'Aula 24' },
  { id: 'sub-fis', name: 'Fisica', category: 'SCIENTIFICA', color: 'teal', defaultTeacher: 'Prof. Rinaldi', defaultRoom: 'Lab. Fisica' },
  { id: 'sub-ita', name: 'Italiano', category: 'UMANISTICA', color: 'purple', defaultTeacher: 'Prof. De Luca', defaultRoom: 'Aula 24' },
  { id: 'sub-lat', name: 'Latino', category: 'UMANISTICA', color: 'rose', defaultTeacher: 'Prof.ssa Gatti', defaultRoom: 'Aula 24' },
  { id: 'sub-fil', name: 'Filosofia', category: 'UMANISTICA', color: 'indigo', defaultTeacher: 'Prof.ssa Martini', defaultRoom: 'Aula 24' },
  { id: 'sub-sto', name: 'Storia', category: 'UMANISTICA', color: 'amber', defaultTeacher: 'Prof.ssa Martini', defaultRoom: 'Aula 24' },
  { id: 'sub-ing', name: 'Inglese', category: 'LINGUISTICA', color: 'emerald', defaultTeacher: 'Prof. Smith', defaultRoom: 'Aula 24' },
  { id: 'sub-sci', name: 'Scienze', category: 'SCIENTIFICA', color: 'cyan', defaultTeacher: 'Prof.ssa Morelli', defaultRoom: 'Lab. Chimica' },
  { id: 'sub-art', name: 'Arte', category: 'ARTISTICA_MOTORIA', color: 'pink', defaultTeacher: 'Prof. Valli', defaultRoom: 'Aula Disegno' },
  { id: 'sub-mot', name: 'Scienze Motorie', category: 'ARTISTICA_MOTORIA', color: 'orange', defaultTeacher: 'Prof. Costa', defaultRoom: 'Palestra 1' }
];

export interface ClassHubDataState {
  users: Record<string, UserProfile>;
  classes: Record<string, Classroom>;
  memberships: Record<string, UserMembership[]>;
  events: Record<string, CalendarEvent>;
  interrogations: Record<string, Interrogation>;
  notices: Record<string, Notice>;
  materials: Record<string, MaterialItem>;
  surveys: Record<string, Survey>;
  representation: Record<string, RepresentationItem>;
  classroomControl: ClassroomControl;
  timetable: TimetableSlot[];
  subjects?: Record<string, SubjectItem>;
  studentProfiles?: Record<string, StudentPersonalDetails>;
  studentFamilyContacts?: Record<string, StudentFamilyContact[]>;
  studentSensitiveInfo?: Record<string, StudentSensitiveInfo>;
}

const DEFAULT_CLASSES: Record<string, Classroom> = {
  'cls-dev-test': {
    id: 'cls-dev-test',
    name: 'ClassHub — Developer Test',
    code: 'DEVTEST',
    schoolName: 'Liceo Scientifico Leonardo da Vinci',
    academicYear: '2026/2027',
    createdBy: 'developer-test-uid',
    createdAt: new Date().toISOString(),
    allowSelfJoin: true,
    lockVolunteersOnDeadline: false,
    controllerCanCreateNotices: true,
    adminEmail: 'developer.test@classhub.edu'
  },
  'classe-4a': {
    id: 'classe-4a',
    name: '4° Liceo Scientifico A',
    code: 'LSC4-8K2Q',
    schoolName: 'Liceo Scientifico Leonardo da Vinci',
    academicYear: '2026/2027',
    createdBy: 'alessandro-admin',
    createdAt: new Date().toISOString(),
    allowSelfJoin: true,
    lockVolunteersOnDeadline: false,
    controllerCanCreateNotices: true,
    adminEmail: 'a.conti@liceo.edu.it'
  }
};

const DEFAULT_TIMETABLE: TimetableSlot[] = [
  // Lunedì (1)
  { id: 'tt-1-1', dayOfWeek: 1, hour: 1, timeRange: '08:00 - 09:00', subject: 'Italiano', teacher: 'Prof. De Luca', room: 'Aula 24' },
  { id: 'tt-1-2', dayOfWeek: 1, hour: 2, timeRange: '09:00 - 10:00', subject: 'Italiano', teacher: 'Prof. De Luca', room: 'Aula 24' },
  { id: 'tt-1-3', dayOfWeek: 1, hour: 3, timeRange: '10:00 - 11:00', subject: 'Matematica', teacher: 'Prof. Barbieri', room: 'Aula 24' },
  { id: 'tt-1-4', dayOfWeek: 1, hour: 4, timeRange: '11:15 - 12:15', subject: 'Fisica', teacher: 'Prof. Rinaldi', room: 'Lab. Fisica' },
  { id: 'tt-1-5', dayOfWeek: 1, hour: 5, timeRange: '12:15 - 13:15', subject: 'Inglese', teacher: 'Prof. Smith', room: 'Aula 24' },

  // Martedì (2)
  { id: 'tt-2-1', dayOfWeek: 2, hour: 1, timeRange: '08:00 - 09:00', subject: 'Filosofia', teacher: 'Prof.ssa Martini', room: 'Aula 24' },
  { id: 'tt-2-2', dayOfWeek: 2, hour: 2, timeRange: '09:00 - 10:00', subject: 'Storia', teacher: 'Prof.ssa Martini', room: 'Aula 24' },
  { id: 'tt-2-3', dayOfWeek: 2, hour: 3, timeRange: '10:00 - 11:00', subject: 'Latino', teacher: 'Prof.ssa Gatti', room: 'Aula 24' },
  { id: 'tt-2-4', dayOfWeek: 2, hour: 4, timeRange: '11:15 - 12:15', subject: 'Matematica', teacher: 'Prof. Barbieri', room: 'Aula 24' },
  { id: 'tt-2-5', dayOfWeek: 2, hour: 5, timeRange: '12:15 - 13:15', subject: 'Scienze', teacher: 'Prof.ssa Morelli', room: 'Lab. Chimica' },

  // Mercoledì (3)
  { id: 'tt-3-1', dayOfWeek: 3, hour: 1, timeRange: '08:00 - 09:00', subject: 'Matematica', teacher: 'Prof. Barbieri', room: 'Aula 24' },
  { id: 'tt-3-2', dayOfWeek: 3, hour: 2, timeRange: '09:00 - 10:00', subject: 'Fisica', teacher: 'Prof. Rinaldi', room: 'Aula 24' },
  { id: 'tt-3-3', dayOfWeek: 3, hour: 3, timeRange: '10:00 - 11:00', subject: 'Italiano', teacher: 'Prof. De Luca', room: 'Aula 24' },
  { id: 'tt-3-4', dayOfWeek: 3, hour: 4, timeRange: '11:15 - 12:15', subject: 'Arte', teacher: 'Prof. Valli', room: 'Aula Disegno' },
  { id: 'tt-3-5', dayOfWeek: 3, hour: 5, timeRange: '12:15 - 13:15', subject: 'Inglese', teacher: 'Prof. Smith', room: 'Aula 24' },

  // Giovedì (4)
  { id: 'tt-4-1', dayOfWeek: 4, hour: 1, timeRange: '08:00 - 09:00', subject: 'Latino', teacher: 'Prof.ssa Gatti', room: 'Aula 24' },
  { id: 'tt-4-2', dayOfWeek: 4, hour: 2, timeRange: '09:00 - 10:00', subject: 'Filosofia', teacher: 'Prof.ssa Martini', room: 'Aula 24' },
  { id: 'tt-4-3', dayOfWeek: 4, hour: 3, timeRange: '10:00 - 11:00', subject: 'Scienze', teacher: 'Prof.ssa Morelli', room: 'Aula 24' },
  { id: 'tt-4-4', dayOfWeek: 4, hour: 4, timeRange: '11:15 - 12:15', subject: 'Scienze Motorie', teacher: 'Prof. Costa', room: 'Palestra 1' },
  { id: 'tt-4-5', dayOfWeek: 4, hour: 5, timeRange: '12:15 - 13:15', subject: 'Scienze Motorie', teacher: 'Prof. Costa', room: 'Palestra 1' },

  // Venerdì (5)
  { id: 'tt-5-1', dayOfWeek: 5, hour: 1, timeRange: '08:00 - 09:00', subject: 'Storia', teacher: 'Prof.ssa Martini', room: 'Aula 24' },
  { id: 'tt-5-2', dayOfWeek: 5, hour: 2, timeRange: '09:00 - 10:00', subject: 'Latino', teacher: 'Prof.ssa Gatti', room: 'Aula 24' },
  { id: 'tt-5-3', dayOfWeek: 5, hour: 3, timeRange: '10:00 - 11:00', subject: 'Matematica', teacher: 'Prof. Barbieri', room: 'Aula 24' },
  { id: 'tt-5-4', dayOfWeek: 5, hour: 4, timeRange: '11:15 - 12:15', subject: 'Fisica', teacher: 'Prof. Rinaldi', room: 'Aula 24' },
  { id: 'tt-5-5', dayOfWeek: 5, hour: 5, timeRange: '12:15 - 13:15', subject: 'Italiano', teacher: 'Prof. De Luca', room: 'Aula 24' }
];

const getInitialState = (): ClassHubDataState => {
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const tomorrowStr = format(addDays(today, 1), 'yyyy-MM-dd');
  const day3Str = format(addDays(today, 3), 'yyyy-MM-dd');
  const day5Str = format(addDays(today, 5), 'yyyy-MM-dd');
  const day8Str = format(addDays(today, 8), 'yyyy-MM-dd');
  const past1Str = format(subDays(today, 2), 'yyyy-MM-dd');
  const past3Str = format(subDays(today, 4), 'yyyy-MM-dd');
  const past6Str = format(subDays(today, 7), 'yyyy-MM-dd');

  const usersMap: Record<string, UserProfile> = {};
  PRESET_USERS.forEach(u => {
    usersMap[u.uid] = u;
  });

  const defaultMemberships: Record<string, UserMembership[]> = {};
  PRESET_USERS.forEach(u => {
    defaultMemberships[u.uid] = [
      {
        classId: 'cls-dev-test',
        className: 'ClassHub — Developer Test',
        classCode: 'DEVTEST',
        role: u.role,
        joinedAt: new Date().toISOString()
      }
    ];
  });

  const events: Record<string, CalendarEvent> = {
    'ev-1': {
      id: 'ev-1',
      title: 'Verifica di Matematica: Limiti Notevoli & Continuità',
      subject: 'Matematica',
      type: 'VERIFICA',
      date: todayStr,
      startTime: '09:00',
      endTime: '11:00',
      teacher: 'Prof. Barbieri',
      description: 'Verifica scritta su forme indeterminate, limiti trigonometrici e asintoti.',
      isPersonal: false,
      authorId: 'sofia-controller-uid',
      authorName: 'Sofia Bianchi (Controller)',
      createdAt: new Date().toISOString()
    },
    'ev-2': {
      id: 'ev-2',
      title: 'Verifica di Fisica: Campo Elettrico e Teorema di Gauss',
      subject: 'Fisica',
      type: 'VERIFICA',
      date: day3Str,
      startTime: '10:00',
      endTime: '12:00',
      teacher: 'Prof. Rinaldi',
      description: 'Portare calcolatrice scientifica non programmabile e formulario approvato.',
      isPersonal: false,
      authorId: 'matteo-controller-uid',
      authorName: 'Matteo Ferrari (Controller)',
      createdAt: new Date().toISOString()
    },
    'ev-3': {
      id: 'ev-3',
      title: 'Assemblea di Classe: Gita & Progetti PCTO',
      subject: 'Attività',
      type: 'EVENTO',
      date: day5Str,
      startTime: '11:15',
      endTime: '13:00',
      description: 'Discussione delle mete per la gita primaverile e aggiornamento registro.',
      isPersonal: false,
      authorId: 'sofia-controller-uid',
      authorName: 'Sofia Bianchi (Controller)',
      createdAt: new Date().toISOString()
    },
    'ev-4': {
      id: 'ev-4',
      title: 'Studio Pomeridiano e Ripasso Personale (Privato)',
      subject: 'Personale',
      type: 'PERSONALE',
      date: tomorrowStr,
      startTime: '15:30',
      endTime: '17:30',
      description: 'Esercizi capitolo 5 e ripasso formule di fisica.',
      isPersonal: true,
      authorId: 'developer-test-uid',
      authorName: 'ClassHub Developer',
      createdAt: new Date().toISOString()
    },
    'ev-5': {
      id: 'ev-5',
      title: 'Laboratorio di Scienze: Reazioni e Titolazioni',
      subject: 'Scienze',
      type: 'EVENTO',
      date: day8Str,
      startTime: '08:15',
      endTime: '10:00',
      teacher: 'Prof.ssa Morelli',
      description: 'Obbligatorio camice bianco per tutti gli alunni in laboratorio.',
      isPersonal: false,
      authorId: 'developer-test-uid',
      authorName: 'ClassHub Developer',
      createdAt: new Date().toISOString()
    },
    'ev-past-1': {
      id: 'ev-past-1',
      title: 'Verifica Scritta di Italiano: Giacomo Leopardi e lo Zibaldone',
      subject: 'Italiano',
      type: 'VERIFICA',
      date: past3Str,
      startTime: '08:00',
      endTime: '10:00',
      teacher: 'Prof. De Luca',
      description: 'Analisi comparata tra l\'Idillio e i Canti pisano-recanatesi.',
      isPersonal: false,
      authorId: 'sofia-controller-uid',
      authorName: 'Sofia Bianchi (Controller)',
      createdAt: new Date().toISOString()
    },
    'ev-past-2': {
      id: 'ev-past-2',
      title: 'Consegna Relazione di Laboratorio di Chimica Organica',
      subject: 'Scienze',
      type: 'COMPITO',
      date: past6Str,
      startTime: '12:00',
      endTime: '13:00',
      teacher: 'Prof.ssa Morelli',
      description: 'Consegna elaborato in formato PDF con tabelle e grafici delle titolazioni.',
      isPersonal: false,
      authorId: 'matteo-controller-uid',
      authorName: 'Matteo Ferrari (Controller)',
      createdAt: new Date().toISOString()
    }
  };

  const interrogations: Record<string, Interrogation> = {
    'int-1': {
      id: 'int-1',
      title: 'Interrogazione Filosofia: Schopenhauer e il Velo di Maya',
      subject: 'Filosofia',
      date: todayStr,
      startTime: '11:15',
      endTime: '13:00',
      teacher: 'Prof.ssa Martini',
      maxVolunteers: 3,
      status: 'OPEN',
      notes: 'Schopenhauer: Velo di Maya, noumeno, volontà cosmica e le vie di liberazione.',
      volunteers: [
        {
          userId: 'giulia-student-uid',
          userName: 'Giulia Romano',
          userAvatar: 'avatar-purple',
          timestamp: new Date().toISOString()
        },
        {
          userId: 'elena-student-uid',
          userName: 'Elena Marino',
          userAvatar: 'avatar-violet',
          timestamp: new Date().toISOString()
        }
      ],
      volunteerIds: ['giulia-student-uid', 'elena-student-uid']
    },
    'int-2': {
      id: 'int-2',
      title: 'Interrogazione Storia: Congresso di Vienna e Moti Carbonari',
      subject: 'Storia',
      date: tomorrowStr,
      startTime: '09:00',
      endTime: '10:45',
      teacher: 'Prof.ssa Martini',
      maxVolunteers: 2,
      status: 'FULL',
      notes: 'I moti del 1820-21 e 1830 in Europa e la Restaurazione in Italia.',
      volunteers: [
        {
          userId: 'lorenzo-student-uid',
          userName: 'Lorenzo Ricci',
          userAvatar: 'avatar-cyan',
          timestamp: new Date().toISOString()
        },
        {
          userId: 'marco-student-uid',
          userName: 'Marco Rossi',
          userAvatar: 'avatar-blue',
          timestamp: new Date().toISOString()
        }
      ],
      volunteerIds: ['lorenzo-student-uid', 'marco-student-uid']
    },
    'int-3': {
      id: 'int-3',
      title: 'Interrogazione Latino: Tacito e gli Annales (Capitoli 1-4)',
      subject: 'Latino',
      date: day5Str,
      startTime: '10:00',
      endTime: '11:00',
      teacher: 'Prof.ssa Gatti',
      maxVolunteers: 3,
      status: 'OPEN',
      notes: 'Traduzione a vista, contestualizzazione storica e figure retoriche.',
      volunteers: [
        {
          userId: 'alessandro-student-uid',
          userName: 'Alessandro Russo',
          userAvatar: 'avatar-teal',
          timestamp: new Date().toISOString()
        }
      ],
      volunteerIds: ['alessandro-student-uid']
    },
    'int-4': {
      id: 'int-4',
      title: 'Interrogazione Matematica: Derivate e Teorema di Rolle',
      subject: 'Matematica',
      date: day8Str,
      startTime: '09:00',
      endTime: '10:30',
      teacher: 'Prof. Barbieri',
      maxVolunteers: 2,
      status: 'OPEN',
      notes: 'Definizione di derivata, significato geometrico e teoremi del calcolo differenziale.',
      volunteers: [],
      volunteerIds: []
    },
    'int-past-1': {
      id: 'int-past-1',
      title: 'Interrogazione Fisica: Cinematica e Moti Circolari (Conclusa)',
      subject: 'Fisica',
      date: past3Str,
      startTime: '09:00',
      endTime: '10:00',
      teacher: 'Prof. Rinaldi',
      maxVolunteers: 3,
      status: 'CLOSED',
      notes: 'Esame completato con successo. Ottime risposte sui moti accelerati.',
      volunteers: [
        { userId: 'marco-student-uid', userName: 'Marco Rossi', userAvatar: 'avatar-blue', timestamp: new Date().toISOString() },
        { userId: 'chiara-student-uid', userName: 'Chiara Colombo', userAvatar: 'avatar-rose', timestamp: new Date().toISOString() }
      ],
      volunteerIds: ['marco-student-uid', 'chiara-student-uid']
    },
    'int-past-2': {
      id: 'int-past-2',
      title: 'Interrogazione Italiano: Canto VI del Purgatorio di Dante (Conclusa)',
      subject: 'Italiano',
      date: past6Str,
      startTime: '10:00',
      endTime: '11:00',
      teacher: 'Prof. De Luca',
      maxVolunteers: 3,
      status: 'CLOSED',
      notes: 'Analisi testuale, invettiva politica e figure retoriche.',
      volunteers: [
        { userId: 'alessandro-student-uid', userName: 'Alessandro Russo', userAvatar: 'avatar-teal', timestamp: new Date().toISOString() },
        { userId: 'giulia-student-uid', userName: 'Giulia Romano', userAvatar: 'avatar-purple', timestamp: new Date().toISOString() }
      ],
      volunteerIds: ['alessandro-student-uid', 'giulia-student-uid']
    }
  };

  const notices: Record<string, Notice> = {
    'not-1': {
      id: 'not-1',
      title: 'Circolare n. 142: Modulo autorizzazione viaggio d\'istruzione',
      content: 'Tutti gli studenti devono riconsegnare entro venerdì il modulo firmato dai genitori per la gita.',
      date: todayStr,
      priority: 'HIGH',
      authorName: 'ClassHub Developer (Admin)',
      createdAt: new Date().toISOString()
    },
    'not-2': {
      id: 'not-2',
      title: 'Cambio Aula giovedì per prova simulazione',
      content: 'La 3ª ora di giovedì si terrà in Aula Magna per l\'incontro informativo con la segreteria.',
      date: tomorrowStr,
      priority: 'NORMAL',
      authorName: 'Sofia Bianchi (Controller)',
      createdAt: new Date().toISOString()
    },
    'not-3': {
      id: 'not-3',
      title: 'Dispense aggiuntive per la verifica di Fisica caricate in piattaforma',
      content: 'Trovate nella sezione Materiali gli esercizi commentati sul flusso di Gauss e circuiti.',
      date: todayStr,
      priority: 'NORMAL',
      authorName: 'Matteo Ferrari (Controller)',
      createdAt: new Date().toISOString()
    },
    'not-past-1': {
      id: 'not-past-1',
      title: 'Circolare n. 138: Esiti colloqui con le famiglie del primo quadrimestre',
      content: 'Pubblicati in segreteria e sul registro elettronico i report riepilogativi dei ricevimenti pomeridiani.',
      date: past6Str,
      priority: 'NORMAL',
      authorName: 'ClassHub Developer (Admin)',
      createdAt: new Date().toISOString()
    }
  };

  const materials: Record<string, MaterialItem> = {
    'mat-1': {
      id: 'mat-1',
      subject: 'Matematica',
      title: 'Formulario Completo: Limiti Notevoli e Asintoti',
      description: 'Documento PDF di sintesi con tutte le formule e forme indeterminate risolte.',
      fileName: 'Formulario_Limiti_2026.pdf',
      fileSize: '1.2 MB',
      fileType: 'PDF',
      date: todayStr,
      authorName: 'Sofia Bianchi (Controller)'
    },
    'mat-2': {
      id: 'mat-2',
      subject: 'Filosofia',
      title: 'Mappa Concettuale: Da Kant a Schopenhauer',
      description: 'Schema visuale con differenze tra fenomeno, noumeno e volontà.',
      fileName: 'Mappa_Schopenhauer.png',
      fileSize: '840 KB',
      fileType: 'PNG',
      date: todayStr,
      authorName: 'ClassHub Developer (Admin)'
    },
    'mat-3': {
      id: 'mat-3',
      subject: 'Fisica',
      title: 'Eserciziario Svolto sul Flusso di Gauss e Campo Elettrico',
      description: 'Esercizi commentati passo per passo con spiegazione e grafici vettoriali.',
      fileName: 'Fisica_Gauss_Soluzioni.pdf',
      fileSize: '2.4 MB',
      fileType: 'PDF',
      date: day3Str,
      authorName: 'Matteo Ferrari (Controller)'
    },
    'mat-past-1': {
      id: 'mat-past-1',
      subject: 'Italiano',
      title: 'Appunti Lezione: Il Pessimismo Storico e Cosmico in Leopardi',
      description: 'Mappa concettuale dettagliata redatta dai rappresentanti di classe.',
      fileName: 'Leopardi_Appunti_Completi.pdf',
      fileSize: '2.4 MB',
      fileType: 'PDF',
      date: past3Str,
      authorName: 'Sofia Bianchi (Controller)'
    }
  };

  const surveys: Record<string, Survey> = {
    'sur-1': {
      id: 'sur-1',
      title: 'Scelta Destinazione Viaggio d\'Istruzione (5 giorni)',
      question: 'Quale meta preferite per il viaggio di primavera?',
      options: [
        { id: 'opt-1', text: 'Praga (Repubblica Ceca) - 420€ volo incl.', votesCount: 14, votedUserIds: ['marco-student-uid', 'developer-test-uid', 'alessandro-student-uid'] },
        { id: 'opt-2', text: 'Berlino (Germania) - 450€ volo incl.', votesCount: 7, votedUserIds: ['giulia-student-uid', 'chiara-student-uid'] },
        { id: 'opt-3', text: 'Barcellona (Spagna) - 480€ volo incl.', votesCount: 5, votedUserIds: ['sofia-controller-uid', 'matteo-controller-uid'] },
        { id: 'opt-4', text: 'Napoli & Costiera Amalfitana - 360€', votesCount: 2, votedUserIds: ['lorenzo-student-uid'] }
      ],
      status: 'OPEN',
      deadline: day5Str,
      createdAt: new Date().toISOString(),
      totalVotes: 28,
      authorName: 'Sofia Bianchi (Controller)'
    }
  };

  const representation: Record<string, RepresentationItem> = {
    'rep-1': {
      id: 'rep-1',
      category: 'PROPOSTA',
      title: 'Ripristino rete Wi-Fi e prese elettriche nelle aule del 2° piano',
      description: 'Presentata richiesta urgente al Consiglio d\'Istituto per prese a norma e potenziamento access point.',
      status: 'IN_CORSO',
      date: todayStr,
      authorName: 'Sofia Bianchi (Controller)'
    },
    'rep-2': {
      id: 'rep-2',
      category: 'DOMANDA_PROF',
      title: 'Spostamento Verifica di Inglese per evitare tre compiti in 48 ore',
      description: 'Il Prof. Smith ha accordato lo spostamento a lunedì per evitare sovraccarico con Matematica.',
      status: 'APPROVATO',
      date: todayStr,
      authorName: 'Matteo Ferrari (Controller)'
    }
  };

  const classroomControl: ClassroomControl = {
    classId: 'cls-dev-test',
    name: 'ClassHub — Developer Test',
    schoolName: 'Liceo Scientifico Leonardo da Vinci',
    academicYear: '2026/2027',
    classCode: 'DEVTEST',
    allowSelfJoin: true,
    lockVolunteersOnDeadline: false,
    controllerCanCreateNotices: true,
    adminEmail: 'developer.test@classhub.edu',
    createdAt: new Date().toISOString()
  };

  const subjectsMap: Record<string, SubjectItem> = {};
  DEFAULT_SUBJECTS.forEach(s => {
    subjectsMap[s.id] = s;
  });

  const studentProfiles: Record<string, StudentPersonalDetails> = {
    'marco-student-uid': {
      userId: 'marco-student-uid',
      birthDate: '2008-05-14',
      birthPlace: 'Milano (MI)',
      phone: '+39 340 555 0142',
      residenceCity: 'Milano',
      appleCalendarEnabled: true,
      updatedAt: new Date().toISOString()
    },
    'giulia-student-uid': {
      userId: 'giulia-student-uid',
      birthDate: '2008-09-23',
      birthPlace: 'Monza (MB)',
      phone: '+39 347 555 0198',
      appleCalendarEnabled: false,
      updatedAt: new Date().toISOString()
    },
    'alessandro-student-uid': {
      userId: 'alessandro-student-uid',
      birthDate: '2008-02-11',
      birthPlace: 'Bergamo (BG)',
      phone: '',
      appleCalendarEnabled: false,
      updatedAt: new Date().toISOString()
    },
    'sofia-controller-uid': {
      userId: 'sofia-controller-uid',
      birthDate: '2008-03-19',
      birthPlace: 'Milano (MI)',
      phone: '+39 338 555 0104',
      appleCalendarEnabled: true,
      updatedAt: new Date().toISOString()
    }
  };

  const studentFamilyContacts: Record<string, StudentFamilyContact[]> = {
    'marco-student-uid': [
      {
        id: 'fam-marco-1',
        studentId: 'marco-student-uid',
        firstName: 'Paolo',
        lastName: 'Rossi',
        relationType: 'GENITORE',
        phone: '+39 335 555 0110',
        email: 'paolo.rossi@famiglia.it',
        isPrimary: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'fam-marco-2',
        studentId: 'marco-student-uid',
        firstName: 'Laura',
        lastName: 'Verdi',
        relationType: 'GENITORE',
        phone: '+39 339 555 0112',
        email: 'laura.verdi@famiglia.it',
        isPrimary: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    'giulia-student-uid': [
      {
        id: 'fam-giulia-1',
        studentId: 'giulia-student-uid',
        firstName: 'Marta',
        lastName: 'Romano',
        relationType: 'TUTORE',
        relationLabel: 'Tutore legale',
        phone: '+39 348 555 0165',
        email: 'marta.romano@tutore.it',
        isPrimary: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    'sofia-controller-uid': [
      {
        id: 'fam-sofia-1',
        studentId: 'sofia-controller-uid',
        firstName: 'Andrea',
        lastName: 'Bianchi',
        relationType: 'GENITORE',
        phone: '+39 333 555 0180',
        email: 'andrea.bianchi@famiglia.it',
        isPrimary: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]
  };

  const studentSensitiveInfo: Record<string, StudentSensitiveInfo> = {
    'marco-student-uid': {
      userId: 'marco-student-uid',
      allergies: 'Allergia stagionale ai pollini (graminacee).',
      medicalNotes: '',
      importantNotes: 'Autorizzato uscita autonoma al termine delle attività.',
      updatedAt: new Date().toISOString()
    }
  };

  return {
    users: usersMap,
    classes: DEFAULT_CLASSES,
    memberships: defaultMemberships,
    events,
    interrogations,
    notices,
    materials,
    surveys,
    representation,
    classroomControl,
    timetable: DEFAULT_TIMETABLE,
    subjects: subjectsMap,
    studentProfiles,
    studentFamilyContacts,
    studentSensitiveInfo
  };
};

class LocalDataStore {
  private state: ClassHubDataState;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.state = this.loadFromStorage();
  }

  private loadFromStorage(): ClassHubDataState {
    const initial = getInitialState();
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.classroomControl) {
            return {
              ...parsed,
              classes: parsed.classes || DEFAULT_CLASSES,
              memberships: parsed.memberships || initial.memberships,
              events: Object.keys(parsed.events || {}).length > 0 ? parsed.events : initial.events,
              interrogations: Object.keys(parsed.interrogations || {}).length > 0 ? parsed.interrogations : initial.interrogations,
              notices: Object.keys(parsed.notices || {}).length > 0 ? parsed.notices : initial.notices,
              materials: Object.keys(parsed.materials || {}).length > 0 ? parsed.materials : initial.materials,
              surveys: Object.keys(parsed.surveys || {}).length > 0 ? parsed.surveys : initial.surveys,
              representation: Object.keys(parsed.representation || {}).length > 0 ? parsed.representation : initial.representation,
              timetable: (parsed.timetable && parsed.timetable.length > 0) ? parsed.timetable : initial.timetable,
              users: Object.keys(parsed.users || {}).length > 0 ? parsed.users : initial.users,
              studentProfiles: parsed.studentProfiles || initial.studentProfiles,
              studentFamilyContacts: parsed.studentFamilyContacts || initial.studentFamilyContacts,
              studentSensitiveInfo: parsed.studentSensitiveInfo || initial.studentSensitiveInfo
            };
          }
        }
      }
    } catch (e) {
      console.warn('Could not read from localStorage, using default data:', e);
    }
    this.saveToStorage(initial);
    return initial;
  }

  private saveToStorage(state: ClassHubDataState) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch (e) {
      console.error('Could not save to localStorage:', e);
    }
  }

  private notify() {
    this.saveToStorage(this.state);
    this.listeners.forEach(cb => cb());
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public getState(): ClassHubDataState {
    return this.state;
  }

  // --- Classes & Memberships ---
  public getClass(classId: string): Classroom | null {
    return this.state.classes[classId] || null;
  }

  public getClassByCode(code: string): Classroom | null {
    const clean = code.trim().toUpperCase();
    return Object.values(this.state.classes).find(c => c.code.toUpperCase() === clean) || null;
  }

  public createClass(classroom: Classroom): Classroom {
    this.state.classes[classroom.id] = classroom;
    this.notify();
    return classroom;
  }

  public updateClass(classId: string, updates: Partial<Classroom>): Classroom | null {
    if (!this.state.classes[classId]) return null;
    this.state.classes[classId] = {
      ...this.state.classes[classId],
      ...updates
    };
    this.notify();
    return this.state.classes[classId];
  }

  public getAllClasses(): Classroom[] {
    return Object.values(this.state.classes);
  }

  public getUserMemberships(userId: string): UserMembership[] {
    return this.state.memberships[userId] || [];
  }

  public addUserMembership(userId: string, membership: UserMembership): void {
    const current = this.state.memberships[userId] || [];
    if (!current.some(m => m.classId === membership.classId)) {
      this.state.memberships[userId] = [...current, membership];
      this.notify();
    }
  }

  public removeUserMembership(userId: string, classId: string): void {
    const current = this.state.memberships[userId] || [];
    this.state.memberships[userId] = current.filter(m => m.classId !== classId);
    this.notify();
  }

  public getMembersOfClass(classId: string): ClassMember[] {
    const members: ClassMember[] = [];
    Object.values(this.state.users).forEach(u => {
      const userMems = this.state.memberships[u.uid] || [];
      const memInClass = userMems.find(m => m.classId === classId);
      if (u.classId === classId || u.activeClassId === classId || memInClass) {
        members.push({
          userId: u.uid,
          classId,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          role: memInClass?.role || u.role,
          avatarId: u.avatarId,
          joinedAt: memInClass?.joinedAt || u.createdAt
        });
      }
    });

    if (members.length === 0 && classId === 'cls-dev-test') {
      PRESET_USERS.forEach(u => {
        members.push({
          userId: u.uid,
          classId,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          role: u.role,
          avatarId: u.avatarId,
          joinedAt: u.createdAt
        });
      });
    }

    return members;
  }

  // --- Users & Roles ---
  public getUser(uid: string): UserProfile | null {
    return this.state.users[uid] || null;
  }

  public saveUser(profile: UserProfile): void {
    this.state.users[profile.uid] = profile;
    this.notify();
  }

  public getAllUsers(): UserProfile[] {
    return Object.values(this.state.users);
  }

  public updateUserRole(uid: string, newRole: UserRole): void {
    if (this.state.users[uid]) {
      this.state.users[uid] = {
        ...this.state.users[uid],
        role: newRole
      };
      this.notify();
    }
  }

  public updateProfile(
    uid: string,
    updates: Partial<UserProfile>,
    fallbackBase?: Partial<UserProfile>
  ): void {
    const existing = this.state.users[uid];
    const cleanUpdates: Partial<UserProfile> = {};
    (Object.keys(updates) as Array<keyof UserProfile>).forEach((key) => {
      if (updates[key] !== undefined) {
        (cleanUpdates as any)[key] = updates[key];
      }
    });

    const base: UserProfile = existing || {
      uid,
      firstName: fallbackBase?.firstName || '',
      lastName: fallbackBase?.lastName || '',
      email: fallbackBase?.email || '',
      role: fallbackBase?.role || 'STUDENT',
      avatarId: fallbackBase?.avatarId || 'avatar-blue',
      classId: fallbackBase?.classId ?? null,
      activeClassId: fallbackBase?.activeClassId ?? null,
      className: fallbackBase?.className ?? null,
      createdAt: fallbackBase?.createdAt || new Date().toISOString()
    };

    this.state.users[uid] = {
      ...base,
      ...cleanUpdates,
      uid
    };
    this.notify();
  }

  public cacheUserSilent(user: UserProfile): void {
    const existing = this.state.users[user.uid];
    this.state.users[user.uid] = {
      ...(existing || {}),
      ...user,
      uid: user.uid
    };
    this.saveToStorage(this.state);
  }

  // --- Events ---
  public getEvents(classId: string, currentUserId?: string): CalendarEvent[] {
    return Object.values(this.state.events).filter(ev => {
      if (classId && ev.classId && ev.classId !== classId && ev.classId !== 'cls-dev-test') return false;
      if (!ev.isPersonal) return true;
      return ev.authorId === currentUserId;
    });
  }

  public addEvent(event: Omit<CalendarEvent, 'id'>): CalendarEvent {
    const id = 'ev-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    const newEvent: CalendarEvent = { ...event, id, createdAt: new Date().toISOString() };
    this.state.events[id] = newEvent;
    this.notify();
    return newEvent;
  }

  public deleteEvent(id: string): void {
    delete this.state.events[id];
    this.notify();
  }

  public updateEvent(id: string, updates: Partial<CalendarEvent>): CalendarEvent | null {
    if (!this.state.events[id]) return null;
    this.state.events[id] = {
      ...this.state.events[id],
      ...updates
    };
    this.notify();
    return this.state.events[id];
  }

  // --- Interrogations & Volunteers ---
  public getInterrogations(classId: string): Interrogation[] {
    return Object.values(this.state.interrogations).filter(i => {
      if (classId && i.classId && i.classId !== classId && i.classId !== 'cls-dev-test') return false;
      return true;
    });
  }

  public addInterrogation(data: Omit<Interrogation, 'id' | 'volunteers' | 'volunteerIds' | 'status'> & { maxVolunteers: number; classId?: string }): Interrogation {
    const id = 'int-' + Date.now();
    const newInterrogation: Interrogation = {
      ...data,
      id,
      volunteers: [],
      volunteerIds: [],
      status: 'OPEN'
    };
    this.state.interrogations[id] = newInterrogation;
    this.notify();
    return newInterrogation;
  }

  public updateInterrogationStatus(id: string, status: 'OPEN' | 'FULL' | 'CLOSED'): void {
    if (this.state.interrogations[id]) {
      this.state.interrogations[id] = {
        ...this.state.interrogations[id],
        status
      };
      this.notify();
    }
  }

  public updateInterrogation(id: string, updates: Partial<Interrogation>): Interrogation | null {
    if (!this.state.interrogations[id]) return null;
    const current = this.state.interrogations[id];
    const newMax = updates.maxVolunteers !== undefined ? updates.maxVolunteers : current.maxVolunteers;
    const currentVolCount = (current.volunteers || []).length;
    let newStatus = updates.status !== undefined ? updates.status : current.status;
    if (newStatus !== 'CLOSED') {
      newStatus = currentVolCount >= newMax ? 'FULL' : 'OPEN';
    }
    this.state.interrogations[id] = {
      ...current,
      ...updates,
      status: newStatus
    };
    this.notify();
    return this.state.interrogations[id];
  }

  public updateVolunteersList(id: string, volunteers: VolunteerSlot[]): Interrogation | null {
    if (!this.state.interrogations[id]) return null;
    const current = this.state.interrogations[id];
    const newStatus = current.status === 'CLOSED' 
      ? 'CLOSED' 
      : (volunteers.length >= current.maxVolunteers ? 'FULL' : 'OPEN');

    this.state.interrogations[id] = {
      ...current,
      volunteers,
      volunteerIds: volunteers.map(v => v.userId),
      status: newStatus
    };
    this.notify();
    return this.state.interrogations[id];
  }

  public deleteInterrogation(id: string): void {
    delete this.state.interrogations[id];
    this.notify();
  }

  public toggleVolunteer(
    interrogationId: string,
    user: { uid: string; name: string; avatarId: string }
  ): { success: boolean; message: string } {
    const interrogation = this.state.interrogations[interrogationId];
    if (!interrogation) {
      return { success: false, message: 'Interrogazione non trovata.' };
    }

    const currentVolunteers = interrogation.volunteers || [];
    const currentIds = interrogation.volunteerIds || currentVolunteers.map(v => v.userId);
    const isAlreadyBooked = currentIds.includes(user.uid) || currentVolunteers.some(v => v.userId === user.uid);

    if (isAlreadyBooked) {
      const updatedVolunteers = currentVolunteers.filter(v => v.userId !== user.uid);
      const updatedIds = currentIds.filter(id => id !== user.uid);
      const newStatus = interrogation.status === 'CLOSED' ? 'CLOSED' : (updatedVolunteers.length >= interrogation.maxVolunteers ? 'FULL' : 'OPEN');

      this.state.interrogations[interrogationId] = {
        ...interrogation,
        volunteers: updatedVolunteers,
        volunteerIds: updatedIds,
        status: newStatus
      };
      this.notify();
      return { success: true, message: 'Prenotazione ritirata con successo.' };
    } else {
      if (interrogation.status === 'CLOSED') {
        return { success: false, message: 'Le iscrizioni per questa interrogazione sono chiuse.' };
      }
      if (currentVolunteers.length >= interrogation.maxVolunteers) {
        return { success: false, message: 'Tutti i posti disponibili per i volontari sono esauriti.' };
      }

      const newSlot: VolunteerSlot = {
        userId: user.uid,
        userName: user.name,
        userAvatar: user.avatarId,
        timestamp: new Date().toISOString()
      };

      const updatedVolunteers = [...currentVolunteers, newSlot];
      const updatedIds = [...currentIds, user.uid];
      const newStatus = updatedVolunteers.length >= interrogation.maxVolunteers ? 'FULL' : 'OPEN';

      this.state.interrogations[interrogationId] = {
        ...interrogation,
        volunteers: updatedVolunteers,
        volunteerIds: updatedIds,
        status: newStatus
      };
      this.notify();
      return { success: true, message: 'Prenotazione registrata! Sei nella lista volontari.' };
    }
  }

  // --- Notices ---
  public getNotices(classId: string): Notice[] {
    return Object.values(this.state.notices)
      .filter(n => !classId || !n.classId || n.classId === classId || n.classId === 'cls-dev-test')
      .sort((a, b) => {
        if (a.priority === 'HIGH' && b.priority !== 'HIGH') return -1;
        if (b.priority === 'HIGH' && a.priority !== 'HIGH') return 1;
        return b.date.localeCompare(a.date);
      });
  }

  public addNotice(notice: Omit<Notice, 'id'>): Notice {
    const id = 'not-' + Date.now();
    const newNotice = { ...notice, id, createdAt: new Date().toISOString() };
    this.state.notices[id] = newNotice;
    this.notify();
    return newNotice;
  }

  public deleteNotice(id: string): void {
    delete this.state.notices[id];
    this.notify();
  }

  public updateNotice(id: string, updates: Partial<Notice>): Notice | null {
    if (!this.state.notices[id]) return null;
    this.state.notices[id] = {
      ...this.state.notices[id],
      ...updates
    };
    this.notify();
    return this.state.notices[id];
  }

  // --- Materials ---
  public getMaterials(classId: string): MaterialItem[] {
    return Object.values(this.state.materials).filter(m => !classId || !m.classId || m.classId === classId || m.classId === 'cls-dev-test');
  }

  public addMaterial(item: Omit<MaterialItem, 'id'>): MaterialItem {
    const id = 'mat-' + Date.now();
    const newMat = { ...item, id };
    this.state.materials[id] = newMat;
    this.notify();
    return newMat;
  }

  public deleteMaterial(id: string): void {
    delete this.state.materials[id];
    this.notify();
  }

  // --- Surveys ---
  public getSurveys(classId: string): Survey[] {
    return Object.values(this.state.surveys).filter(s => !classId || !s.classId || s.classId === classId || s.classId === 'cls-dev-test');
  }

  public addSurvey(survey: Omit<Survey, 'id' | 'createdAt' | 'totalVotes'>): Survey {
    const id = 'sur-' + Date.now();
    const newSurvey: Survey = {
      ...survey,
      id,
      createdAt: new Date().toISOString(),
      totalVotes: 0
    };
    this.state.surveys[id] = newSurvey;
    this.notify();
    return newSurvey;
  }

  public voteSurvey(surveyId: string, optionId: string, userId: string): void {
    const survey = this.state.surveys[surveyId];
    if (!survey || survey.status === 'CLOSED') return;

    let previousOptionId: string | null = null;
    survey.options.forEach(opt => {
      if (opt.votedUserIds?.includes(userId)) {
        previousOptionId = opt.id;
      }
    });

    const updatedOptions = survey.options.map(opt => {
      let votedUsers = [...(opt.votedUserIds || [])];
      let count = opt.votesCount;

      if (previousOptionId && opt.id === previousOptionId) {
        votedUsers = votedUsers.filter(id => id !== userId);
        count = Math.max(0, count - 1);
      }

      if (opt.id === optionId) {
        if (!votedUsers.includes(userId)) {
          votedUsers.push(userId);
          count += 1;
        }
      }

      return {
        ...opt,
        votesCount: count,
        votedUserIds: votedUsers
      };
    });

    const totalVotes = updatedOptions.reduce((acc, o) => acc + o.votesCount, 0);

    this.state.surveys[surveyId] = {
      ...survey,
      options: updatedOptions,
      totalVotes
    };
    this.notify();
  }

  public toggleSurveyStatus(surveyId: string): void {
    const survey = this.state.surveys[surveyId];
    if (survey) {
      this.state.surveys[surveyId] = {
        ...survey,
        status: survey.status === 'OPEN' ? 'CLOSED' : 'OPEN'
      };
      this.notify();
    }
  }

  public deleteSurvey(id: string): void {
    delete this.state.surveys[id];
    this.notify();
  }

  // --- Representation ---
  public getRepresentationItems(classId: string): RepresentationItem[] {
    return Object.values(this.state.representation);
  }

  public addRepresentationItem(item: Omit<RepresentationItem, 'id'>): RepresentationItem {
    const id = 'rep-' + Date.now();
    const newItem = { ...item, id };
    this.state.representation[id] = newItem;
    this.notify();
    return newItem;
  }

  public updateRepresentationStatus(id: string, status: RepresentationItem['status']): void {
    if (this.state.representation[id]) {
      this.state.representation[id] = {
        ...this.state.representation[id],
        status
      };
      this.notify();
    }
  }

  public deleteRepresentationItem(id: string): void {
    delete this.state.representation[id];
    this.notify();
  }

  // --- Classroom Control ---
  public getClassroomControl(): ClassroomControl {
    return this.state.classroomControl;
  }

  public updateClassroomControl(updates: Partial<ClassroomControl>): ClassroomControl {
    this.state.classroomControl = {
      ...this.state.classroomControl,
      ...updates
    };
    this.notify();
    return this.state.classroomControl;
  }

  public regenerateClassCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'CLS-';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.state.classroomControl.classCode = code;
    this.notify();
    return code;
  }

  // --- Subjects ---
  public getSubjects(classId?: string): SubjectItem[] {
    const subs = Object.values(this.state.subjects || {});
    if (subs.length === 0) {
      this.state.subjects = {};
      DEFAULT_SUBJECTS.forEach(s => {
        this.state.subjects![s.id] = s;
      });
      return DEFAULT_SUBJECTS;
    }
    return subs.filter(s => !classId || !s.classId || s.classId === classId || s.classId === 'cls-dev-test');
  }

  public addSubject(item: Omit<SubjectItem, 'id'>): SubjectItem {
    const id = 'sub-' + Date.now();
    const newSubject = { ...item, id };
    if (!this.state.subjects) this.state.subjects = {};
    this.state.subjects[id] = newSubject;
    this.notify();
    return newSubject;
  }

  public updateSubject(id: string, updates: Partial<SubjectItem>): void {
    if (!this.state.subjects) this.state.subjects = {};
    if (this.state.subjects[id]) {
      this.state.subjects[id] = { ...this.state.subjects[id], ...updates };
      this.notify();
    }
  }

  public deleteSubject(id: string): void {
    if (this.state.subjects) {
      delete this.state.subjects[id];
      this.notify();
    }
  }

  // --- Timetable ---
  public getTimetable(): TimetableSlot[] {
    return this.state.timetable;
  }

  public updateTimetableSlot(slot: TimetableSlot): void {
    const index = this.state.timetable.findIndex(s => s.id === slot.id);
    if (index >= 0) {
      this.state.timetable[index] = slot;
    } else {
      this.state.timetable.push(slot);
    }
    this.notify();
  }

  public deleteTimetableSlot(id: string): void {
    this.state.timetable = this.state.timetable.filter(s => s.id !== id);
    this.notify();
  }

  // --- Student Profiles (Privacy-isolated) ---
  public getStudentPersonalDetails(userId: string): StudentPersonalDetails {
    return (
      this.state.studentProfiles?.[userId] || {
        userId,
        appleCalendarEnabled: false
      }
    );
  }

  public upsertStudentPersonalDetails(
    userId: string,
    updates: Partial<StudentPersonalDetails>,
    updatedBy?: string
  ): StudentPersonalDetails {
    if (!this.state.studentProfiles) this.state.studentProfiles = {};
    const current = this.getStudentPersonalDetails(userId);
    const merged: StudentPersonalDetails = {
      ...current,
      userId,
      updatedBy: updatedBy || current.updatedBy,
      updatedAt: updates.updatedAt || new Date().toISOString()
    };

    if (updates.birthDate !== undefined) {
      merged.birthDate = updates.birthDate.trim() || undefined;
    }
    if (updates.birthPlace !== undefined) {
      merged.birthPlace = updates.birthPlace.trim() || undefined;
    }
    if (updates.phone !== undefined) {
      merged.phone = updates.phone.trim() || undefined;
    }
    if (updates.residenceCity !== undefined) {
      merged.residenceCity = updates.residenceCity.trim() || undefined;
    }
    if (updates.appleCalendarEnabled !== undefined) {
      merged.appleCalendarEnabled = Boolean(updates.appleCalendarEnabled);
    }

    this.state.studentProfiles[userId] = merged;
    this.notify();
    return merged;
  }

  public cacheStudentPersonalDetailsSilent(
    userId: string,
    details: StudentPersonalDetails
  ): void {
    if (!this.state.studentProfiles) this.state.studentProfiles = {};
    this.state.studentProfiles[userId] = {
      ...details,
      userId
    };
    this.saveToStorage(this.state);
  }

  public getStudentFamilyContacts(studentId: string): StudentFamilyContact[] {
    return (this.state.studentFamilyContacts?.[studentId] || []).slice();
  }

  public upsertStudentFamilyContact(
    studentId: string,
    contact: Omit<StudentFamilyContact, 'id' | 'studentId'> & { id?: string }
  ): StudentFamilyContact {
    if (!this.state.studentFamilyContacts) this.state.studentFamilyContacts = {};
    const list = this.state.studentFamilyContacts[studentId] || [];
    const now = new Date().toISOString();
    const id = contact.id || `fam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextContact: StudentFamilyContact = {
      ...contact,
      id,
      studentId,
      updatedAt: contact.updatedAt || now,
      createdAt: contact.createdAt || now
    };
    let nextList = contact.id
      ? list.map(c => (c.id === contact.id ? nextContact : c))
      : [...list, nextContact];
    if (nextContact.isPrimary) {
      nextList = nextList.map(c => (c.id === nextContact.id ? c : { ...c, isPrimary: false }));
    }
    this.state.studentFamilyContacts[studentId] = nextList;
    this.notify();
    return nextContact;
  }

  public setStudentFamilyContactsSilent(
    studentId: string,
    contacts: StudentFamilyContact[]
  ): void {
    if (!this.state.studentFamilyContacts) this.state.studentFamilyContacts = {};
    this.state.studentFamilyContacts[studentId] = contacts.slice();
    this.saveToStorage(this.state);
  }

  public upsertStudentFamilyContactSilent(
    studentId: string,
    contact: StudentFamilyContact
  ): void {
    if (!this.state.studentFamilyContacts) this.state.studentFamilyContacts = {};
    const list = this.state.studentFamilyContacts[studentId] || [];
    let nextList = list.some(c => c.id === contact.id)
      ? list.map(c => (c.id === contact.id ? contact : c))
      : [...list, contact];
    if (contact.isPrimary) {
      nextList = nextList.map(c => (c.id === contact.id ? c : { ...c, isPrimary: false }));
    }
    this.state.studentFamilyContacts[studentId] = nextList;
    this.saveToStorage(this.state);
  }

  public deleteStudentFamilyContact(studentId: string, contactId: string): void {
    if (!this.state.studentFamilyContacts) return;
    const list = this.state.studentFamilyContacts[studentId] || [];
    this.state.studentFamilyContacts[studentId] = list.filter(c => c.id !== contactId);
    this.notify();
  }

  public getStudentSensitiveInfo(userId: string): StudentSensitiveInfo | null {
    return this.state.studentSensitiveInfo?.[userId] || null;
  }

  public upsertStudentSensitiveInfo(
    userId: string,
    info: Partial<StudentSensitiveInfo>,
    updatedBy?: string
  ): StudentSensitiveInfo {
    if (!this.state.studentSensitiveInfo) this.state.studentSensitiveInfo = {};
    const current = this.state.studentSensitiveInfo[userId] || { userId };
    const next: StudentSensitiveInfo = {
      ...current,
      userId,
      updatedBy: updatedBy || current.updatedBy,
      updatedAt: new Date().toISOString()
    };
    if (info.allergies !== undefined) next.allergies = info.allergies.trim() || undefined;
    if (info.medicalNotes !== undefined) next.medicalNotes = info.medicalNotes.trim() || undefined;
    if (info.importantNotes !== undefined) next.importantNotes = info.importantNotes.trim() || undefined;

    this.state.studentSensitiveInfo[userId] = next;
    this.notify();
    return next;
  }

  public cacheStudentSensitiveInfoSilent(
    userId: string,
    info: StudentSensitiveInfo | null
  ): void {
    if (!this.state.studentSensitiveInfo) this.state.studentSensitiveInfo = {};
    if (info) {
      this.state.studentSensitiveInfo[userId] = info;
    } else {
      delete this.state.studentSensitiveInfo[userId];
    }
    this.saveToStorage(this.state);
  }

  public resetToDefaults(): void {
    this.state = getInitialState();
    this.notify();
  }
}

export const localStore = new LocalDataStore();
