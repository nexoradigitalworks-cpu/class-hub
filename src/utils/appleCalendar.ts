import { CalendarEvent, Interrogation } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsDateTime(dateStr: string, timeStr?: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  if (!timeStr) {
    return cleanDate;
  }
  const [hh, mm] = timeStr.split(':');
  const h = (hh || '08').padStart(2, '0');
  const m = (mm || '00').padStart(2, '0');
  return `${cleanDate}T${h}${m}00`;
}

function addOneHour(timeStr: string): string {
  const [hh, mm] = timeStr.split(':').map(Number);
  const nextH = Math.min(23, (hh || 8) + 1);
  return `${String(nextH).padStart(2, '0')}:${String(mm || 0).padStart(2, '0')}`;
}

export interface ExportAppleCalendarOptions {
  className: string;
  events: CalendarEvent[];
  interrogations: Interrogation[];
  includePersonal?: boolean;
}

/**
 * Generates an RFC 5545 .ics calendar file natively compatible with Apple Calendar
 * on iPhone, iPad, and Mac. Never includes student profile or sensitive data.
 */
export function buildAppleCalendarIcs({
  className,
  events,
  interrogations,
  includePersonal = true
}: ExportAppleCalendarOptions): string {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClassHub//ClassHub Calendar 2.0//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`ClassHub · ${className}`)}`,
    'X-WR-TIMEZONE:Europe/Rome'
  ];

  const filteredEvents = includePersonal ? events : events.filter(e => !e.isPersonal);

  for (const ev of filteredEvents) {
    if (!ev.date) continue;
    const start = toIcsDateTime(ev.date, ev.startTime || '08:00');
    const end = toIcsDateTime(ev.date, ev.endTime || addOneHour(ev.startTime || '08:00'));
    const category = ev.isPersonal ? 'Personale' : ev.type === 'VERIFICA' ? 'Verifica' : 'Evento';
    const descParts = [
      ev.subject ? `Materia: ${ev.subject}` : '',
      ev.teacher ? `Docente: ${ev.teacher}` : '',
      ev.description || ''
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:classhub-ev-${ev.id}@classhub.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(`[${category}] ${ev.title}`)}`,
      ...(descParts.length > 0 ? [`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`] : []),
      'END:VEVENT'
    );
  }

  for (const inter of interrogations) {
    if (!inter.date) continue;
    const start = toIcsDateTime(inter.date, inter.startTime || '08:00');
    const end = toIcsDateTime(inter.date, inter.endTime || addOneHour(inter.startTime || '08:00'));
    const descParts = [
      `Materia: ${inter.subject}`,
      inter.teacher ? `Docente: ${inter.teacher}` : '',
      inter.notes || ''
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:classhub-int-${inter.id}@classhub.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(`[Interrogazione] ${inter.title}`)}`,
      ...(descParts.length > 0 ? [`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`] : []),
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadAppleCalendarIcs(options: ExportAppleCalendarOptions): void {
  const icsContent = buildAppleCalendarIcs(options);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (options.className || 'ClassHub')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  link.href = url;
  link.download = `classhub-${safeName || 'calendario'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
