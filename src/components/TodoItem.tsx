'use client';
import { useEffect, useState, useRef } from 'react';
import { MarkdownNote } from '@/components/MarkdownNote';
import { EmojiPicker } from '@/components/EmojiPicker';
import { TagInput } from '@/components/TagInput';
import { TagChip } from '@/components/TagChip';
import { fetchTags, type OwnerTag } from '@/lib/api';
import type { Todo, Priority } from '@/lib/types';

const PRIORITIES: { value: Priority; color: string; text: string }[] = [
  { value: 'low',    color: 'bg-pixel-green',  text: 'text-pixel-ink'  },
  { value: 'medium', color: 'bg-pixel-yellow', text: 'text-pixel-ink'  },
  { value: 'high',   color: 'bg-pixel-red',    text: 'text-white'     },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function isOverdue(todo: Todo): boolean {
  return !!todo.due_date && todo.due_date < todayStr() && todo.completed === 0;
}
function isDueToday(todo: Todo): boolean {
  return !!todo.due_date && todo.due_date === todayStr() && todo.completed === 0;
}

type TimeoutId = ReturnType<typeof setTimeout>;

function DeleteActions({
  isAnimatingComplete,
  onEdit,
  onConfirm,
}: {
  isAnimatingComplete: boolean;
  onEdit: () => void;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const timeoutRef = useRef<TimeoutId | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function open() {
    setConfirming(true);
    clearTimeout(timeoutRef.current ?? undefined);
    timeoutRef.current = setTimeout(() => setConfirming(false), 5000);
  }

  function close() {
    setConfirming(false);
    clearTimeout(timeoutRef.current ?? undefined);
  }

  function confirm() {
    close();
    onConfirm();
  }

  useEffect(() => {
    if (!confirming) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
    }
    function onPointer(e: PointerEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) close();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [confirming]);

  useEffect(() => {
    if (!panelRef.current) return;
    if (confirming) {
      panelRef.current.animate(
        [{ transform: 'translateX(100%)' }, { transform: 'translateX(0%)' }],
        { duration: 180, easing: 'steps(4, end)', fill: 'forwards' }
      );
    } else {
      panelRef.current.animate(
        [{ transform: 'translateX(0%)' }, { transform: 'translateX(100%)' }],
        { duration: 140, easing: 'steps(3, end)', fill: 'forwards' }
      );
    }
  }, [confirming]);

  return (
    <div
      ref={containerRef}
      className="relative border-l-[3px] border-pixel-ink shrink-0 min-w-[3.5rem] sm:min-w-[4rem] overflow-hidden self-stretch"
    >
      <div className={`flex flex-col h-full transition-opacity duration-100 ${confirming ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button
          onClick={onEdit}
          className="flex-1 min-h-[34px] px-2 sm:px-3 hover:bg-pixel-purple/20 border-b-[2px] border-pixel-ink/30 active:animate-pixel-press flex items-center justify-center"
          aria-label="Edit"
          title="edit"
          disabled={isAnimatingComplete}
        >
          <span className="pixel-sm text-[12px]">edit</span>
        </button>
        <button
          onClick={open}
          className="flex-1 min-h-[34px] px-2 sm:px-3 hover:bg-pixel-pink/30 active:animate-pixel-press flex items-center justify-center"
          aria-label="Delete"
          title="delete"
          disabled={isAnimatingComplete}
        >
          <span className="pixel-sm text-[12px] text-pixel-red">del</span>
        </button>
      </div>

      {confirming && (
        <div
          ref={panelRef}
          className="absolute inset-0 flex flex-col border-l-[3px] border-pixel-ink text-white"
          style={{ transform: 'translateX(100%)' }}
        >
          <button
            onClick={close}
            className="flex-1 min-h-[34px] px-2 sm:px-3 bg-pixel-blue hover:bg-pixel-blue-deep active:animate-pixel-press flex items-center justify-center border-b-[2px] border-pixel-ink"
            aria-label="Cancel delete"
            title="cancel"
          >
            <img src="/icon-cancel.png?v=3" width={24} height={24} alt="" style={{ imageRendering: 'pixelated' }} />
          </button>
          <button
            onClick={confirm}
            className="flex-1 min-h-[34px] px-2 sm:px-3 bg-pixel-red hover:bg-pixel-red/80 active:animate-pixel-press flex items-center justify-center"
            aria-label="Confirm delete"
            title="confirm delete"
          >
            <img src="/icon-confirm.png?v=3" width={24} height={24} alt="" style={{ imageRendering: 'pixelated' }} />
          </button>
        </div>
      )}
    </div>
  );
}

export function TodoItem({
  todo,
  onToggle,
  onUpdate,
  onDelete,
  isDragging,
  isDragOver,
  isNew,
  leaving,
  isAnimatingComplete,
}: {
  todo: Todo;
  onToggle: (id: number, completed: boolean) => void | Promise<void>;
  onUpdate: (id: number, patch: Partial<Todo>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  isDragging: boolean;
  isDragOver: boolean;
  isNew?: boolean;
  leaving?: boolean;
  isAnimatingComplete?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [notesPreview, setNotesPreview] = useState(true);
  const [notesDraft, setNotesDraft] = useState(todo.notes ?? '');
  const [tagSuggestions, setTagSuggestions] = useState<OwnerTag[]>([]);
  const [draft, setDraft] = useState({
    title: todo.title,
    notes: todo.notes ?? '',
    emoji: todo.emoji ?? null,
    tags: todo.tags,
    priority: todo.priority,
    due_date: todo.due_date ?? '',
  });
  const titleRef = useRef<HTMLInputElement>(null);
  const editDateRef = useRef<HTMLInputElement>(null);

  // Load the owner's tag list once for autocomplete in the edit form.
  useEffect(() => {
    fetchTags().then((r) => setTagSuggestions(r.tags)).catch(() => {});
  }, []);

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!editing) {
      setDraft({
        title: todo.title,
        notes: todo.notes ?? '',
        emoji: todo.emoji ?? null,
        tags: todo.tags,
        priority: todo.priority,
        due_date: todo.due_date ?? '',
      });
      setNotesDraft(todo.notes ?? '');
      setNotesPreview(true);
    }
  }, [todo.id, todo.title, todo.notes, todo.emoji, todo.tags, todo.priority, todo.due_date, editing]);

  const done = todo.completed === 1;
  const overdue = isOverdue(todo);
  const dueToday = isDueToday(todo);
  const showDone = done || !!isAnimatingComplete;

  async function save() {
    await onUpdate(todo.id, {
      title: draft.title.trim() || todo.title,
      notes: draft.notes.trim() || null,
      emoji: draft.emoji,
      tags: draft.tags,
      priority: draft.priority,
      due_date: draft.due_date || null,
    });
    setEditing(false);
  }

  function cancel() {
    setDraft({
      title: todo.title,
      notes: todo.notes ?? '',
      emoji: todo.emoji ?? null,
      tags: todo.tags,
      priority: todo.priority,
      due_date: todo.due_date ?? '',
    });
    setEditing(false);
  }

  // Persist notes changes made in the inline preview/edit panel (e.g. checkbox
  // toggles inside the markdown view). Single field update — title/priority/
  // date stay untouched.
  async function saveNotes(next: string | null) {
    await onUpdate(todo.id, { notes: next && next.trim() ? next.trim() : null });
  }

  return (
    <div
      draggable={!editing && !isAnimatingComplete}
      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(todo.id)); }}
      onDragOver={(e) => { if (todo.completed === 0) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } }}
      onDrop={(e) => { e.preventDefault(); }}
      onDragEnd={() => {}}
      className={`pixel-border-sm bg-white transition-colors duration-100 ${isDragging ? 'opacity-30' : ''} ${isDragOver ? 'translate-x-[2px] -translate-y-[2px] shadow-[5px_5px_0_0_#5b7cff] animate-pixel-pulse-out' : ''} ${done && !isAnimatingComplete ? 'opacity-60' : ''} ${isNew ? 'animate-pixel-new-flash' : ''} ${isAnimatingComplete ? 'animate-pixel-row-pop' : ''} ${leaving ? 'animate-pixel-shake' : ''} hover:translate-x-[2px] transition-transform`}
    >
      {editing ? (
        <div className="flex flex-col">
          {/* title row */}
          <div className="flex items-stretch border-b-[2px] border-pixel-ink/20">
            <input
              ref={titleRef}
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              className="flex-1 min-w-0 px-3 py-2 outline-none text-[18px] bg-transparent"
              maxLength={200}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
            />
            <button
              type="button"
              onClick={save}
              className="pixel-btn !border-0 !border-l-[3px] !border-pixel-ink !shadow-none !rounded-none bg-pixel-green text-pixel-ink px-3 text-[12px] uppercase"
            >
              save
            </button>
            <button
              type="button"
              onClick={cancel}
              className="pixel-btn !border-0 !border-l-[3px] !border-pixel-ink !shadow-none !rounded-none bg-pixel-bg px-3 text-[12px] uppercase"
              aria-label="Cancel"
            >
              ×
            </button>
          </div>

          {/* notes row */}
          <textarea
            value={draft.notes}
            onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
            placeholder="add notes…"
            className="w-full px-3 py-2 outline-none resize-none text-[15px] bg-pixel-bg/30 border-b-[2px] border-pixel-ink/20"
            rows={2}
            maxLength={5000}
          />

          {/* controls row: priority + date */}
          <div className="flex items-stretch flex-wrap">
            <div className="flex items-stretch border-r-[2px] border-pixel-ink/20">
              {PRIORITIES.map((p, i) => {
                const selected = draft.priority === p.value;
                return (
                  <button
                    type="button"
                    key={p.value}
                    onClick={() => setDraft((d) => ({ ...d, priority: p.value }))}
                    title={p.value}
                    aria-label={`priority ${p.value}`}
                    aria-pressed={selected}
                    className={`w-8 self-stretch ${p.color} ${i > 0 ? 'border-l-[2px] border-pixel-ink/20' : ''} ${selected ? 'outline outline-[3px] outline-pixel-ink -outline-offset-[3px]' : 'opacity-40 hover:opacity-70'} transition-opacity`}
                  />
                );
              })}
            </div>
            <label
              className="relative flex items-stretch border-r-[2px] border-pixel-ink/20 cursor-pointer min-h-[44px]"
              onClick={(e) => {
                e.preventDefault();
                const el = editDateRef.current;
                if (!el) return;
                try {
                  el.showPicker();
                } catch {
                  el.focus();
                  el.click();
                }
              }}
            >
              <span className="flex items-center gap-2 px-3 py-2 text-[12px] pointer-events-none">
                <img src="/icon-calendar.png" width={18} height={18} alt="" className="shrink-0" style={{ imageRendering: 'pixelated' }} />
                <span className="pixel-mono">{draft.due_date || 'date'}</span>
              </span>
              <input
                ref={editDateRef}
                type="date"
                value={draft.due_date}
                onChange={(e) => setDraft((d) => ({ ...d, due_date: e.target.value }))}
                className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
                tabIndex={-1}
                aria-hidden
              />
            </label>
            {draft.due_date && (
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, due_date: '' }))}
                aria-label="clear date"
                className="px-2 text-[14px] text-pixel-ink/50 hover:text-pixel-red"
              >
                ×
              </button>
            )}
            <EmojiPicker
              value={draft.emoji}
              onPick={(f) => setDraft((d) => ({ ...d, emoji: f }))}
            />
            <div className="flex-1" />
            <button
              type="button"
              onClick={cancel}
              className="px-3 text-[12px] uppercase text-pixel-ink/60 hover:text-pixel-ink"
            >
              cancel
            </button>
          </div>
          <div className="border-t-[2px] border-pixel-ink/20 p-2">
            <div className="flex items-center gap-2 mb-1">
              <span className="pixel-sm text-[10px] uppercase tracking-wider text-pixel-ink/40">tags</span>
              <span className="pixel-sm text-[10px] text-pixel-ink/30">enter to add · backspace to remove</span>
            </div>
            <TagInput
              value={draft.tags}
              suggestions={tagSuggestions}
              onChange={(tags) => setDraft((d) => ({ ...d, tags }))}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-stretch">
          {/* checkbox */}
          <button
            aria-label={showDone ? 'Mark incomplete' : 'Mark complete'}
            onClick={() => onToggle(todo.id, !done)}
            className={`group relative shrink-0 w-11 h-auto border-r-[3px] border-pixel-ink flex items-center justify-center transition-colors duration-100 ${showDone ? 'bg-pixel-green' : 'bg-white hover:bg-pixel-bg'} ${isAnimatingComplete ? 'animate-pixel-yellow-flash' : ''}`}
          >
            {!showDone && (
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-100 pointer-events-none"
                aria-hidden
              >
                <path d="M4 13 L9 18 L20 6" fill="none" stroke="#1a1736" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" />
              </svg>
            )}
            {!showDone && (
              <span className="absolute w-4 h-4 border-[3px] border-pixel-ink bg-white group-hover:opacity-0 transition-opacity duration-100" aria-hidden />
            )}
            {showDone && (
              <svg viewBox="0 0 24 24" width="22" height="22" className={isAnimatingComplete ? 'animate-pixel-check-stroke' : ''} aria-hidden>
                <path d="M4 13 L9 18 L20 6" fill="none" stroke="#1a1736" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" strokeDasharray="24" strokeDashoffset={isAnimatingComplete ? '0' : '0'} />
              </svg>
            )}
          </button>

          {/* priority stripe */}
          <div className={`relative w-2 shrink-0 bg-pixel-ink/80 overflow-hidden`} aria-hidden>
            <div className={`absolute inset-0 ${PRIORITIES.find(p => p.value === todo.priority)?.color} ${isNew ? 'animate-pixel-stripe-grow origin-bottom' : ''} ${done && !isAnimatingComplete ? 'opacity-40' : ''}`} />
          </div>

          {/* main content */}
          <div className="flex-1 min-w-0 p-3">
            <div className="flex items-baseline gap-2 flex-wrap">
              {todo.emoji && (
                <img
                  src={`/emoji/dotto/${encodeURIComponent(todo.emoji)}`}
                  width={16}
                  height={16}
                  alt=""
                  className="shrink-0 self-center"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
              <span
                className={`text-[18px] leading-[1.4] break-words font-bold ${showDone ? 'line-through' : ''} ${done && !isAnimatingComplete ? 'text-pixel-ink/60' : ''}`}
                style={
                  isAnimatingComplete
                    ? {
                        backgroundImage: 'linear-gradient(to right, #1a1736 0%, #1a1736 100%)',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: '0 60%',
                        backgroundSize: '0% 3px',
                        transition: 'background-size 280ms steps(4, end)',
                      }
                    : undefined
                }
              >
                {todo.title}
              </span>
              <span className={`pixel-sm text-[11px] uppercase font-bold tracking-wider px-1.5 py-px ${PRIORITIES.find(p => p.value === todo.priority)?.color} ${PRIORITIES.find(p => p.value === todo.priority)?.text} ${done && !isAnimatingComplete ? 'opacity-50' : ''} border-2 border-pixel-ink`}>
                {todo.priority}
              </span>
            </div>
            {(todo.due_date || todo.notes || todo.tags.length > 0) && (
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                {todo.due_date && (
                  <span
                    className={`pixel-sm text-[11px] px-1.5 py-px border-2 border-pixel-ink uppercase font-bold ${
                      overdue ? 'bg-pixel-red text-white animate-pixel-blink' : dueToday ? 'bg-pixel-yellow' : 'bg-pixel-bg'
                    } ${done && !isAnimatingComplete ? 'opacity-50' : ''}`}
                    title={overdue ? 'overdue' : dueToday ? 'due today' : ''}
                  >
                    {overdue ? 'LATE ' : dueToday ? 'TODAY ' : ''}{todo.due_date}
                  </span>
                )}
                {todo.tags.map((t) => (
                  <TagChip key={t} name={t} />
                ))}
                {todo.notes && (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="pixel-sm text-[12px] text-pixel-ink/60 hover:text-pixel-ink"
                  >
                    {expanded ? '▾ notes' : '▸ notes'}
                  </button>
                )}
              </div>
            )}
            {expanded && todo.notes && (
              <div className="mt-2 border-l-[3px] border-pixel-ink/30 pl-2">
                <div className="flex items-center gap-2 mb-1">
                  <span className="pixel-sm text-[10px] uppercase tracking-wider text-pixel-ink/40">markdown</span>
                  <button
                    type="button"
                    onClick={() => setNotesPreview((v) => !v)}
                    className="pixel-sm text-[11px] text-pixel-ink/60 hover:text-pixel-ink ml-auto"
                  >
                    {notesPreview ? 'edit' : 'preview'}
                  </button>
                </div>
                {notesPreview ? (
                  <MarkdownNote
                    source={todo.notes}
                    done={showDone}
                    onChangeSource={(next) => saveNotes(next)}
                  />
                ) : (
                  <textarea
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    onBlur={() => {
                      if (notesDraft !== (todo.notes ?? '')) saveNotes(notesDraft);
                    }}
                    className="w-full outline-none resize-none text-[14px] bg-pixel-bg/30 border-2 border-pixel-ink/30 p-2 font-mono leading-snug"
                    rows={Math.min(12, Math.max(3, notesDraft.split('\n').length + 1))}
                    maxLength={5000}
                  />
                )}
              </div>
            )}
          </div>

          {/* actions: edit + delete with inline confirm panel */}
          <DeleteActions
            isAnimatingComplete={!!isAnimatingComplete}
            onEdit={() => setEditing(true)}
            onConfirm={() => onDelete(todo.id)}
          />
        </div>
      )}
    </div>
  );
}
