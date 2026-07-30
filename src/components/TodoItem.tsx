'use client';
import { useState, useRef, useEffect } from 'react';
import type { Todo, Priority } from '@/lib/types';

const PRIORITIES: { value: Priority; color: string }[] = [
  { value: 'low',    color: 'bg-pixel-green'  },
  { value: 'medium', color: 'bg-pixel-yellow' },
  { value: 'high',   color: 'bg-pixel-red'    },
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

export function TodoItem({
  todo,
  onToggle,
  onUpdate,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging,
  isDragOver,
  isNew,
  justCompleted,
}: {
  todo: Todo;
  onToggle: (id: number, completed: boolean) => Promise<void>;
  onUpdate: (id: number, patch: Partial<Todo>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onDragStart: (e: React.DragEvent, id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: (e: React.DragEvent, id: number) => void;
  onDragEnd: () => void;
  isDragging: boolean;
  isDragOver: boolean;
  isNew?: boolean;
  justCompleted?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState({
    title: todo.title,
    notes: todo.notes ?? '',
    priority: todo.priority,
    due_date: todo.due_date ?? '',
  });
  const [completing, setCompleting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const editDateRef = useRef<HTMLInputElement>(null);
  const prevDone = useRef(todo.completed === 1);

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!editing) {
      setDraft({
        title: todo.title,
        notes: todo.notes ?? '',
        priority: todo.priority,
        due_date: todo.due_date ?? '',
      });
    }
  }, [todo.id, todo.title, todo.notes, todo.priority, todo.due_date, editing]);

  // Trigger complete animation when completed flips to 1
  useEffect(() => {
    const nowDone = todo.completed === 1;
    if (nowDone && !prevDone.current) {
      setCompleting(true);
      const t = setTimeout(() => setCompleting(false), 400);
      prevDone.current = nowDone;
      return () => clearTimeout(t);
    }
    prevDone.current = nowDone;
  }, [todo.completed]);

  const done = todo.completed === 1;
  const overdue = isOverdue(todo);
  const dueToday = isDueToday(todo);

  async function save() {
    await onUpdate(todo.id, {
      title: draft.title.trim() || todo.title,
      notes: draft.notes.trim() || null,
      priority: draft.priority,
      due_date: draft.due_date || null,
    });
    setEditing(false);
  }

  function cancel() {
    setDraft({
      title: todo.title,
      notes: todo.notes ?? '',
      priority: todo.priority,
      due_date: todo.due_date ?? '',
    });
    setEditing(false);
  }

  const showComplete = justCompleted || completing;

  return (
    <div
      draggable={!editing}
      onDragStart={(e) => onDragStart(e, todo.id)}
      onDragOver={(e) => onDragOver(e, todo.id)}
      onDrop={(e) => onDrop(e, todo.id)}
      onDragEnd={onDragEnd}
      className={`pixel-border-sm bg-white transition ${isDragging ? 'opacity-30' : ''} ${isDragOver ? 'translate-x-[2px] -translate-y-[2px] shadow-[5px_5px_0_0_#5b7cff] animate-pixel-pulse-out' : ''} ${done && !showComplete ? 'opacity-60' : ''} ${isNew ? 'animate-pixel-new-flash' : ''} ${showComplete ? 'animate-pixel-complete' : ''}`}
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
            <button
              type="button"
              onClick={() => editDateRef.current?.showPicker?.()}
              className={`flex items-center gap-2 px-3 py-2 text-[12px] border-r-[2px] border-pixel-ink/20 hover:bg-pixel-bg ${draft.due_date ? 'bg-pixel-yellow/30' : 'text-pixel-ink/60'}`}
            >
              <img src="/icon-calendar.svg" width={14} height={14} alt="" className="shrink-0" />
              <span className="pixel-mono">{draft.due_date || 'date'}</span>
            </button>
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
            <input
              ref={editDateRef}
              type="date"
              value={draft.due_date}
              onChange={(e) => setDraft((d) => ({ ...d, due_date: e.target.value }))}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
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
        </div>
      ) : (
        <div className="flex items-stretch">
          {/* checkbox */}
          <button
            aria-label={done ? 'Mark incomplete' : 'Mark complete'}
            onClick={() => onToggle(todo.id, !done)}
            className={`shrink-0 w-10 h-auto border-r-[3px] border-pixel-ink flex items-center justify-center transition-colors duration-100 active:animate-pixel-press ${done ? 'bg-pixel-green' : 'bg-white hover:bg-pixel-bg'}`}
          >
            {done ? <span className="text-[18px] font-bold animate-pixel-check inline-block">✓</span> : <span className="w-4 h-4 border-2 border-pixel-ink" />}
          </button>

          {/* priority stripe */}
          <div className={`w-2 shrink-0 ${PRIORITIES.find(p => p.value === todo.priority)?.color}`} aria-hidden />

          {/* main content */}
          <div className="flex-1 min-w-0 p-3">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-[18px] leading-[1.4] break-words ${done ? 'line-through' : ''}`}>
                {todo.title}
              </span>
              <span className={`pixel-sm text-[11px] uppercase px-1.5 py-px ${PRIORITIES.find(p => p.value === todo.priority)?.color} border-2 border-pixel-ink`}>
                {todo.priority}
              </span>
            </div>
            {(todo.due_date || todo.notes) && (
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {todo.due_date && (
                  <span
                    className={`pixel-sm text-[11px] px-1.5 py-px border-2 border-pixel-ink uppercase ${
                      overdue ? 'bg-pixel-red text-white animate-pixel-blink' : dueToday ? 'bg-pixel-yellow' : 'bg-pixel-bg'
                    }`}
                    title={overdue ? 'overdue' : dueToday ? 'due today' : ''}
                  >
                    {overdue ? 'LATE ' : dueToday ? 'TODAY ' : ''}{todo.due_date}
                  </span>
                )}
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
              <p className={`mt-2 text-[16px] text-pixel-ink/80 break-words whitespace-pre-wrap border-l-[3px] border-pixel-ink/30 pl-2 ${done ? 'line-through' : ''}`}>
                {todo.notes}
              </p>
            )}
          </div>

          {/* actions */}
          <div className="flex flex-col border-l-[3px] border-pixel-ink shrink-0 min-w-[3.5rem] sm:min-w-[4rem]">
            <button
              onClick={() => setEditing(true)}
              className="flex-1 min-h-[28px] px-2 sm:px-3 hover:bg-pixel-purple/20 border-b-[2px] border-pixel-ink/30 active:animate-pixel-press"
              aria-label="Edit"
              title="edit"
            >
              <span className="pixel-sm text-[12px]">edit</span>
            </button>
            <button
              onClick={() => onDelete(todo.id)}
              className="flex-1 min-h-[28px] px-2 sm:px-3 hover:bg-pixel-pink/30 active:animate-pixel-press"
              aria-label="Delete"
              title="delete"
            >
              <span className="pixel-sm text-[12px] text-pixel-red">del</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
