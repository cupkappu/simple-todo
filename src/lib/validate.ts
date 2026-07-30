import type { Priority } from './db';

const PRIORITIES: Priority[] = ['low', 'medium', 'high'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parsePriority(v: unknown, fallback: Priority = 'medium'): Priority {
  if (typeof v === 'string' && (PRIORITIES as string[]).includes(v)) return v as Priority;
  return fallback;
}

export function parseDate(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string' || !DATE_RE.test(v)) return null;
  // basic sanity check on date parts
  const [, m, d] = v.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return v;
}

export function parseString(v: unknown, max = 5000): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return null;
  return v.slice(0, max);
}
