import type { Priority } from './db';
import { normalizeTagName } from './db';

export const TODO_TITLE_MAX = 200;
export const TODO_NOTES_MAX = 5000;
export const TODO_EMOJI_MAX = 100;
export const TODO_TAGS_MAX = 12;

const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const EDITABLE_FIELDS: Record<string, true> = {
  title: true,
  notes: true,
  emoji: true,
  priority: true,
  due_date: true,
  completed: true,
  tags: true,
};

// Fields that exist on the Todo model but cannot be changed through an update.
const IMMUTABLE_FIELDS: Record<string, true> = {
  id: true,
  owner: true,
  created_at: true,
  updated_at: true,
  position: true,
};

export type TodoPatch = Partial<{
  title: string;
  notes: string | null;
  emoji: string | null;
  priority: Priority;
  due_date: string | null;
  completed: boolean;
  tags: string[];
}>;

export type PatchError = { error: string; field?: string };

export type ParsePatchResult =
  | { ok: true; patch: TodoPatch }
  | { ok: false; error: PatchError };

function fail(error: string, field?: string): ParsePatchResult {
  return { ok: false, error: field === undefined ? { error } : { error, field } };
}

function parseDueDate(v: unknown): { ok: true; value: string | null } | { ok: false } {
  if (v === null || v === '') return { ok: true, value: null };
  if (typeof v !== 'string' || !DATE_RE.test(v)) return { ok: false };
  const [y, m, d] = v.split('-').map(Number);
  if (y < 1 || m < 1 || m > 12 || d < 1) return { ok: false };
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return { ok: false };
  }
  return { ok: true, value: v };
}

/**
 * Strict tag parser for updates: accepts a comma/space separated string or an
 * array of strings, normalizes every name, and rejects invalid entries or more
 * than TODO_TAGS_MAX tags. An empty input clears the tag list.
 */
function parseTagsStrict(v: unknown): string[] | null {
  let raw: string[];
  if (typeof v === 'string') {
    raw = v.split(/[,\s]+/);
  } else if (Array.isArray(v)) {
    if (!v.every((x): x is string => typeof x === 'string')) return null;
    raw = v;
  } else {
    return null;
  }
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (r.trim() === '') continue;
    const n = normalizeTagName(r);
    if (!n) return null;
    if (!seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  if (out.length > TODO_TAGS_MAX) return null;
  return out;
}

/**
 * Validate a partial update body. Only fields present in the body are
 * returned in `patch`; unknown and immutable fields are rejected instead of
 * being silently ignored.
 */
export function parseTodoPatch(input: unknown): ParsePatchResult {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return fail('invalid_body');
  }
  const body = input as Record<string, unknown>;
  const keys = Object.keys(body);
  for (const key of keys) {
    if (IMMUTABLE_FIELDS[key]) return fail('immutable_field', key);
    if (!EDITABLE_FIELDS[key]) return fail('unknown_field', key);
  }
  if (keys.length === 0) return fail('empty_body');

  const patch: TodoPatch = {};

  if (Object.prototype.hasOwnProperty.call(body, 'title')) {
    const v = body.title;
    if (typeof v !== 'string') return fail('invalid_title', 'title');
    const trimmed = v.trim();
    if (!trimmed) return fail('title_required', 'title');
    if (trimmed.length > TODO_TITLE_MAX) return fail('invalid_title', 'title');
    patch.title = trimmed;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'notes')) {
    const v = body.notes;
    if (v === null) {
      patch.notes = null;
    } else if (typeof v === 'string') {
      if (v.length > TODO_NOTES_MAX) return fail('invalid_notes', 'notes');
      patch.notes = v;
    } else {
      return fail('invalid_notes', 'notes');
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'emoji')) {
    const v = body.emoji;
    if (v === null) {
      patch.emoji = null;
    } else if (typeof v === 'string') {
      if (v.length > TODO_EMOJI_MAX) return fail('invalid_emoji', 'emoji');
      patch.emoji = v;
    } else {
      return fail('invalid_emoji', 'emoji');
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'priority')) {
    const v = body.priority;
    if (typeof v !== 'string' || !(PRIORITIES as readonly string[]).includes(v)) {
      return fail('invalid_priority', 'priority');
    }
    patch.priority = v as Priority;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'due_date')) {
    const parsed = parseDueDate(body.due_date);
    if (!parsed.ok) return fail('invalid_due_date', 'due_date');
    patch.due_date = parsed.value;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'completed')) {
    if (typeof body.completed !== 'boolean') {
      return fail('invalid_completed', 'completed');
    }
    patch.completed = body.completed;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'tags')) {
    const tags = parseTagsStrict(body.tags);
    if (tags === null) return fail('invalid_tags', 'tags');
    patch.tags = tags;
  }

  return { ok: true, patch };
}
