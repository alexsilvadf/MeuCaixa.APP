export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function todayIso(reference = new Date()): string {
  return `${reference.getFullYear()}-${pad2(reference.getMonth() + 1)}-${pad2(reference.getDate())}`;
}

export function nowIso(reference = new Date()): string {
  return reference.toISOString();
}

export function addDaysIso(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return todayIso(date);
}

export function addMonthsIso(iso: string, months: number): string {
  const date = parseIsoDate(iso);
  date.setMonth(date.getMonth() + months);
  return todayIso(date);
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function toIsoDate(value: Date | string | null | undefined): string {
  if (!value) {
    return '';
  }
  if (value instanceof Date) {
    return todayIso(value);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split('/');
    return `${year}-${month}-${day}`;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : todayIso(parsed);
}

export function formatDateBr(value: string | Date | null | undefined): string {
  const iso = toIsoDate(value ?? '');
  if (!iso) {
    return '';
  }
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function formatDateTimeBr(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return formatDateBr(value);
  }
  return `${formatDateBr(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatCurrencyBr(value: number | null | undefined): string {
  return (value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function startOfWeekIso(iso: string): string {
  const date = parseIsoDate(iso);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return todayIso(date);
}

export function endOfWeekIso(iso: string): string {
  return addDaysIso(startOfWeekIso(iso), 6);
}

export function startOfMonthIso(iso: string): string {
  const date = parseIsoDate(iso);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-01`;
}

export function endOfMonthIso(iso: string): string {
  const date = parseIsoDate(iso);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return todayIso(last);
}

export function monthLabel(iso: string): string {
  const date = parseIsoDate(iso);
  return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
}

export function compareIso(a: string, b: string): number {
  return a.localeCompare(b);
}

export function isBetween(iso: string, inicio: string, fim: string): boolean {
  return iso >= inicio && iso <= fim;
}

export function newId(): string {
  return crypto.randomUUID();
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
