/**
 * Guided inline form validation utilities for ClassHub.
 * All validators return an Italian user-friendly error message or null when valid.
 */

export function validateRequired(value: string | undefined | null, label: string): string | null {
  if (!value || !value.trim()) {
    return `Inserisci ${label.toLowerCase()}.`;
  }
  return null;
}

export function validateEmail(value: string | undefined | null, required = false): string | null {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return required ? "Inserisci un indirizzo email valido." : null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return "Formato email non valido (es. nome@esempio.it).";
  }
  return null;
}

export function validatePhone(value: string | undefined | null, required = false): string | null {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return required ? "Inserisci un numero di telefono valido." : null;
  }
  if (!/^[+\d\s().-]+$/.test(trimmed)) {
    return "Usa solo cifre, spazi, prefisso '+' o trattini.";
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 16) {
    return "Il numero deve contenere tra 6 e 16 cifre.";
  }
  return null;
}

export function validateUrl(value: string | undefined | null, required = false): string | null {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return required ? "Inserisci un collegamento URL valido." : null;
  }
  try {
    const parsed = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return "Inserisci un link web completo (es. https://drive.google.com/...).";
    }
    return null;
  } catch {
    return "Collegamento URL non valido.";
  }
}

export function validateTimeRange(startTime?: string, endTime?: string): string | null {
  const s = (startTime || '').trim();
  const e = (endTime || '').trim();
  if (!s || !e) return null;
  if (!/^\d{1,2}:\d{2}$/.test(s) || !/^\d{1,2}:\d{2}$/.test(e)) {
    return null;
  }
  const [sh, sm] = s.split(':').map(Number);
  const [eh, em] = e.split(':').map(Number);
  if (eh * 60 + em <= sh * 60 + sm) {
    return "L'orario di fine deve essere successivo all'orario di inizio.";
  }
  return null;
}

export function validateBirthDate(value: string | undefined | null, required = false): string | null {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return required ? "Seleziona la data di nascita." : null;
  }
  const parsed = new Date(`${trimmed}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return "Data non valida.";
  }
  const now = new Date();
  if (parsed > now) {
    return "La data di nascita non può essere nel futuro.";
  }
  const year = parsed.getFullYear();
  if (year < 1940) {
    return "Verifica l'anno inserito.";
  }
  return null;
}

export function isValidEmailInput(value: string): boolean {
  return validateEmail(value, false) === null;
}

export function isValidPhoneInput(value: string): boolean {
  return validatePhone(value, false) === null;
}
