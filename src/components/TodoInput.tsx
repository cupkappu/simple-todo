'use client';
import { useRef, useState, type FormEvent } from 'react';
import type { Priority } from '@/lib/types';

const PRIORITIES: { value: Priority; color: string; bg: string }[] = [
  { value: 'low',    color: 'bg-pixel-green',  bg: 'bg-pixel-green/20'  },
  { value: 'medium', color: 'bg-pixel-yellow', bg: 'bg-pixel-yellow/20' },
  { value: 'high',   color: 'bg-pixel-red',    bg: 'bg-pixel-red/20'    },
];

function formatDateChip(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${y}/${m}/${d}`;
}

export function TodoInput({ onAdd }: { onAdd: (input: { title: string; notes: string | null; priority: Priority; due_date: string | null }) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [priority, setPriority] = useState<Priority>('medium');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = title.trim();
    setBusy(true);
    try {
      await onAdd({ title: t, notes: notes.trim() || null, priority, due_date: due || null });
      setTitle('');
      setNotes('');
      setDue('');
      setShowNotes(false);
      setPriority('medium');
      titleRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="pixel-border bg-white">
      {/* primary row: title + add */}
      <div className="flex items-stretch">
        <input
          ref={titleRef}
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="what needs doing?"
          className="flex-1 min-w-0 px-3 py-3 outline-none text-[18px] bg-transparent"
        />
        <button
          type="submit"
          disabled={busy || !title.trim()}
          aria-label="add todo"
          className="pixel-btn !border-0 !border-l-[3px] !border-pixel-ink !shadow-none !rounded-none !bg-pixel-blue hover:!bg-pixel-blue-deep text-white px-5 sm:px-6 disabled:!bg-pixel-mute/40 disabled:opacity-100"

        >
          <span className="text-[22px] leading-none font-bold">{busy ? '·' : '+'}</span>
        </button>

      </div>

      {/* secondary row: priority + date + notes */}
      <div className="flex items-stretch border-t-[3px] border-pixel-ink flex-wrap">
        {/* priority segmented control — color-only, selected gets black box outline */}
        <div className="flex items-stretch">
          {PRIORITIES.map((p, i) => {
            const selected = priority === p.value;
            return (
              <button
                type="button"
                key={p.value}
                onClick={() => setPriority(p.value)}
                title={p.value}
                aria-label={`priority ${p.value}`}
                aria-pressed={selected}
                className={`w-9 sm:w-10 self-stretch ${p.color} ${i > 0 ? 'border-l-[2px] border-pixel-ink' : ''} ${selected ? 'outline outline-[3px] outline-pixel-ink -outline-offset-[3px]' : 'opacity-40 hover:opacity-70'} transition-opacity`}
              />
            );
          })}
        </div>
        {/* date — click to open native picker, icon + YYYY/MM/DD */}
        <button
          type="button"
          onClick={() => dateRef.current?.showPicker?.()}
          className={`flex items-center gap-2 px-3 py-2 text-[12px] border-l-[3px] border-pixel-ink hover:bg-pixel-bg ${due ? 'bg-pixel-yellow/30' : 'text-pixel-ink/60'}`}
        >
          <img src="/icon-calendar.svg" width={14} height={14} alt="" className="shrink-0" />
          <span className="pixel-mono">{due || 'date'}</span>
        </button>

        {due && (
          <button
            type="button"
            onClick={() => setDue('')}
            aria-label="clear date"
            className="px-2 text-[14px] text-pixel-ink/50 hover:text-pixel-red border-l-[2px] border-pixel-ink/30"
          >
            ×
          </button>
        )}
        <input
          ref={dateRef}
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
        />

        {/* notes toggle — pushed right */}
        <button
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          aria-expanded={showNotes}
          className={`px-3 py-2 text-[12px] border-l-[3px] border-pixel-ink ml-auto ${showNotes ? 'bg-pixel-purple/20' : 'text-pixel-ink/60 hover:bg-pixel-purple/10'}`}
        >
          {showNotes ? '▾ notes' : '✏ notes'}
        </button>
      </div>

      {/* optional notes row */}
      {showNotes && (
        <div className="border-t-[3px] border-pixel-ink">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="add details (optional)…"
            className="w-full p-3 outline-none resize-none text-[15px] bg-transparent"
            rows={2}
            maxLength={5000}
            autoFocus
          />
        </div>
      )}
    </form>
  );
}
