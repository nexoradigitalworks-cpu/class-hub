import { StudentProfileBundle } from '../types';
import { formatRelationDisplay } from './profileCompletion';
import { ROLE_LABELS } from './theme';

export type StudentExportFormat = 'csv' | 'html' | 'json';

export interface StudentExportOptions {
  students: StudentProfileBundle[];
  className?: string | null;
  includeFamily?: boolean;
  includeSensitive?: boolean;
  filePrefix?: string;
}

function sanitizeFileSlug(value: string): string {
  return (value || 'classhub')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function formatDateItalian(isoOrDate?: string): string {
  if (!isoOrDate) return '';
  const trimmed = isoOrDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split('-');
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatDateTimeItalian(iso?: string): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Neutralizes spreadsheet formula injection (CSV injection) and properly quotes CSV cells.
 */
function escapeCsvCell(rawValue: unknown): string {
  let str = rawValue == null ? '' : String(rawValue);
  str = str.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[;"\n,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(rawValue: unknown): string {
  const str = rawValue == null ? '' : String(rawValue);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStudentsCsv(options: StudentExportOptions): string {
  const {
    students,
    className,
    includeFamily = true,
    includeSensitive = false
  } = options;

  const maxFamilyCount = includeFamily
    ? Math.max(1, ...students.map((s) => s.familyContacts.length))
    : 0;

  const headers: string[] = [
    'Cognome',
    'Nome',
    'Nome Completo',
    'Ruolo',
    'Classe',
    'Email Studente',
    'Telefono Studente',
    'Data di Nascita',
    'Luogo di Nascita',
    'Città di Residenza',
    'Completamento (%)',
    'Campi Mancanti',
    'Ultimo Aggiornamento'
  ];

  if (includeFamily) {
    for (let i = 1; i <= maxFamilyCount; i++) {
      headers.push(
        `Referente ${i} - Nome e Cognome`,
        `Referente ${i} - Relazione`,
        `Referente ${i} - Telefono`,
        `Referente ${i} - Email`,
        `Referente ${i} - Principale`
      );
    }
  }

  if (includeSensitive) {
    headers.push(
      'Allergie / Intolleranze',
      'Note Mediche / Esigenze',
      'Altre Note Importanti'
    );
  }

  const rows: string[] = [headers.map(escapeCsvCell).join(';')];

  for (const s of students) {
    const roleLabel = ROLE_LABELS[s.role]?.title || s.role;
    const missingLabel =
      s.completion.missingItems.length > 0
        ? s.completion.missingItems.map((m) => m.label).join(', ')
        : 'Nessuno';

    const row: Array<string | number> = [
      s.lastName || '',
      s.firstName || '',
      s.fullName || '',
      roleLabel,
      s.className || className || '',
      s.email || '',
      s.details.phone || '',
      formatDateItalian(s.details.birthDate),
      s.details.birthPlace || '',
      s.details.residenceCity || '',
      `${s.completion.percentage}%`,
      missingLabel,
      formatDateTimeItalian(s.details.updatedAt)
    ];

    if (includeFamily) {
      for (let i = 0; i < maxFamilyCount; i++) {
        const contact = s.familyContacts[i];
        if (contact) {
          row.push(
            `${contact.firstName} ${contact.lastName}`.trim(),
            formatRelationDisplay(contact.relationType, contact.relationLabel),
            contact.phone || '',
            contact.email || '',
            contact.isPrimary ? 'Sì' : 'No'
          );
        } else {
          row.push('', '', '', '', '');
        }
      }
    }

    if (includeSensitive) {
      row.push(
        s.sensitiveInfo?.allergies || '',
        s.sensitiveInfo?.medicalNotes || '',
        s.sensitiveInfo?.importantNotes || ''
      );
    }

    rows.push(row.map(escapeCsvCell).join(';'));
  }

  // UTF-8 BOM ensures Excel / Numbers / Google Sheets render Italian accents cleanly
  return `\uFEFF${rows.join('\r\n')}`;
}

export function buildStudentsJson(options: StudentExportOptions): string {
  const {
    students,
    className,
    includeFamily = true,
    includeSensitive = false
  } = options;

  const payload = {
    exportedAt: new Date().toISOString(),
    className: className || students[0]?.className || 'ClassHub',
    totalStudents: students.length,
    includesFamilyContacts: includeFamily,
    includesSensitiveInfo: includeSensitive,
    students: students.map((s) => ({
      userId: s.userId,
      firstName: s.firstName,
      lastName: s.lastName,
      fullName: s.fullName,
      role: ROLE_LABELS[s.role]?.title || s.role,
      className: s.className || className || null,
      email: s.email,
      phone: s.details.phone || null,
      birthDate: s.details.birthDate || null,
      birthPlace: s.details.birthPlace || null,
      residenceCity: s.details.residenceCity || null,
      completionPercentage: s.completion.percentage,
      missingFields: s.completion.missingItems.map((m) => m.label),
      updatedAt: s.details.updatedAt || null,
      ...(includeFamily
        ? {
            familyContacts: s.familyContacts.map((c) => ({
              firstName: c.firstName,
              lastName: c.lastName,
              relation: formatRelationDisplay(c.relationType, c.relationLabel),
              phone: c.phone || null,
              email: c.email || null,
              isPrimary: Boolean(c.isPrimary)
            }))
          }
        : {}),
      ...(includeSensitive
        ? {
            sensitiveInfo: {
              allergies: s.sensitiveInfo?.allergies || null,
              medicalNotes: s.sensitiveInfo?.medicalNotes || null,
              importantNotes: s.sensitiveInfo?.importantNotes || null
            }
          }
        : {})
    }))
  };

  return JSON.stringify(payload, null, 2);
}

export function buildStudentsPrintableHtml(options: StudentExportOptions): string {
  const {
    students,
    className,
    includeFamily = true,
    includeSensitive = false
  } = options;

  const resolvedClass = className || students[0]?.className || 'ClassHub';
  const generatedLabel = formatDateTimeItalian(new Date().toISOString());
  const titleText =
    students.length === 1
      ? `Scheda Studente — ${students[0].fullName}`
      : `Elenco Studenti — ${resolvedClass}`;

  const cardsHtml = students
    .map((s, idx) => {
      const roleLabel = ROLE_LABELS[s.role]?.title || s.role;
      const familyHtml = includeFamily
        ? s.familyContacts.length > 0
          ? `<div class="section">
              <div class="section-title">Referenti Familiari (${s.familyContacts.length})</div>
              <div class="family-grid">
                ${s.familyContacts
                  .map(
                    (c) => `
                  <div class="family-item">
                    <div class="family-name">${escapeHtml(`${c.firstName} ${c.lastName}`.trim())}${
                      c.isPrimary ? ' <span class="badge badge-blue">Principale</span>' : ''
                    }</div>
                    <div class="muted">${escapeHtml(
                      formatRelationDisplay(c.relationType, c.relationLabel)
                    )}</div>
                    <div class="contact-line">
                      ${c.phone ? `Tel: ${escapeHtml(c.phone)}` : ''}
                      ${c.phone && c.email ? ' · ' : ''}
                      ${c.email ? `Email: ${escapeHtml(c.email)}` : ''}
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : `<div class="section"><div class="section-title">Referenti Familiari</div><div class="muted">Nessun referente registrato</div></div>`
        : '';

      const sensitiveHtml = includeSensitive
        ? `<div class="section sensitive-box">
            <div class="section-title">Informazioni Riservate</div>
            <div class="grid-3">
              <div><span class="lbl">Allergie / Intolleranze:</span> ${escapeHtml(
                s.sensitiveInfo?.allergies || 'Nessuna'
              )}</div>
              <div><span class="lbl">Note Mediche:</span> ${escapeHtml(
                s.sensitiveInfo?.medicalNotes || 'Nessuna'
              )}</div>
              <div><span class="lbl">Altre Note:</span> ${escapeHtml(
                s.sensitiveInfo?.importantNotes || 'Nessuna'
              )}</div>
            </div>
          </div>`
        : '';

      return `
        <article class="card">
          <div class="card-head">
            <div>
              <div class="student-title">${idx + 1}. ${escapeHtml(s.fullName || 'Studente')}</div>
              <div class="muted">${escapeHtml(roleLabel)} · ${escapeHtml(
        s.className || resolvedClass
      )}</div>
            </div>
            <span class="badge ${
              s.completion.percentage === 100 ? 'badge-green' : 'badge-amber'
            }">Profilo ${s.completion.percentage}%</span>
          </div>

          <div class="grid-3">
            <div><span class="lbl">Email:</span> ${escapeHtml(s.email || '—')}</div>
            <div><span class="lbl">Telefono:</span> ${escapeHtml(s.details.phone || '—')}</div>
            <div><span class="lbl">Data di nascita:</span> ${escapeHtml(
              formatDateItalian(s.details.birthDate) || '—'
            )}</div>
            <div><span class="lbl">Luogo di nascita:</span> ${escapeHtml(
              s.details.birthPlace || '—'
            )}</div>
            <div><span class="lbl">Residenza:</span> ${escapeHtml(
              s.details.residenceCity || '—'
            )}</div>
            <div><span class="lbl">Aggiornamento:</span> ${escapeHtml(
              formatDateTimeItalian(s.details.updatedAt) || '—'
            )}</div>
          </div>

          ${familyHtml}
          ${sensitiveHtml}
        </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleText)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 24px;
      line-height: 1.45;
      font-size: 13px;
    }
    .container { max-width: 960px; margin: 0 auto; }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 20px;
      padding-bottom: 14px;
      border-bottom: 1px solid #e2e8f0;
    }
    h1 { font-size: 20px; margin: 0 0 4px 0; }
    .meta { color: #64748b; font-size: 12px; }
    .print-btn {
      background: #2563eb;
      color: #fff;
      border: 0;
      padding: 9px 16px;
      border-radius: 10px;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
    .card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 16px 18px;
      margin-bottom: 14px;
      break-inside: avoid;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid #f1f5f9;
    }
    .student-title { font-size: 16px; font-weight: 700; }
    .muted { color: #64748b; font-size: 12px; }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 8px 16px;
    }
    .lbl { color: #64748b; font-weight: 600; }
    .section { margin-top: 12px; padding-top: 10px; border-top: 1px solid #f1f5f9; }
    .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 700; margin-bottom: 6px; }
    .family-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px; }
    .family-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 10px; }
    .family-name { font-weight: 600; font-size: 13px; }
    .contact-line { font-size: 12px; color: #334155; margin-top: 2px; }
    .sensitive-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 10px 12px; }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .badge-green { background: #dcfce7; color: #166534; }
    .badge-amber { background: #fef3c7; color: #92400e; }
    .badge-blue { background: #dbeafe; color: #1e40af; font-size: 10px; padding: 1px 6px; }
    @media print {
      body { background: #fff; padding: 0; }
      .print-btn { display: none; }
      .card { border-color: #cbd5e1; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="topbar">
      <div>
        <h1>${escapeHtml(titleText)}</h1>
        <div class="meta">ClassHub · ${escapeHtml(resolvedClass)} · ${
    students.length
  } ${students.length === 1 ? 'studente' : 'studenti'} · Esportato il ${escapeHtml(
    generatedLabel
  )}</div>
      </div>
      <button class="print-btn" onclick="window.print()">Stampa / Salva come PDF</button>
    </div>
    ${cardsHtml}
  </div>
</body>
</html>`;
}

function triggerFileDownload(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStudentsData(
  format: StudentExportFormat,
  options: StudentExportOptions
): string {
  const dateStamp = new Date().toISOString().split('T')[0];
  const baseSlug = sanitizeFileSlug(
    options.filePrefix ||
      (options.students.length === 1
        ? `scheda-${options.students[0].fullName}`
        : `studenti-${options.className || 'classe'}`)
  );

  if (format === 'csv') {
    const csv = buildStudentsCsv(options);
    const fileName = `classhub-${baseSlug}-${dateStamp}.csv`;
    triggerFileDownload(csv, 'text/csv;charset=utf-8;', fileName);
    return fileName;
  }

  if (format === 'html') {
    const html = buildStudentsPrintableHtml(options);
    const fileName = `classhub-${baseSlug}-${dateStamp}.html`;
    triggerFileDownload(html, 'text/html;charset=utf-8;', fileName);
    return fileName;
  }

  const json = buildStudentsJson(options);
  const fileName = `classhub-${baseSlug}-${dateStamp}.json`;
  triggerFileDownload(json, 'application/json;charset=utf-8;', fileName);
  return fileName;
}
