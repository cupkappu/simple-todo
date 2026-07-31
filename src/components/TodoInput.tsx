'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EmojiPicker } from '@/components/EmojiPicker';
import { TagInput } from '@/components/TagInput';
import { fetchTags, type OwnerTag } from '@/lib/api';
import type { Priority } from '@/lib/types';

const PRIORITIES: { value: Priority; color: string }[] = [
  { value: 'low',    color: 'bg-pixel-green'  },
  { value: 'medium', color: 'bg-pixel-yellow' },
  { value: 'high',   color: 'bg-pixel-red'    },
];


export function TodoInput({ onAdd }: { onAdd: (input: { title: string; notes: string | null; emoji: string | null; tags: string[]; priority: Priority; due_date: string | null }) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [emoji, setEmoji] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [priority, setPriority] = useState<Priority>('medium');
  const [due, setDue] = useState('');
  const [busy, setBusy] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [submitBounce, setSubmitBounce] = useState(false);
  const [tagSuggestions, setTagSuggestions] = useState<OwnerTag[]>([]);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  // Load tag suggestions for the create form's autocomplete once.
  useEffect(() => {
    fetchTags().then((r) => setTagSuggestions(r.tags)).catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t || busy) return;
    setBusy(true);
    setSubmitBounce(true);
    setFlashing(true);
    setTimeout(() => setSubmitBounce(false), 220);
    setTimeout(() => setFlashing(false), 320);
    try {
      await onAdd({ title: t, notes: notes.trim() || null, emoji, tags, priority, due_date: due || null });
      setTitle('');
      setNotes('');
      setEmoji(null);
      setTags([]);
      setDue('');
      setShowNotes(false);
      setShowTags(false);
      setPriority('medium');
      titleRef.current?.focus();
    } finally {
      setBusy(false);
     }
   }

  return (
    <form onSubmit={submit} className="pixel-border bg-white">
      <div className="flex items-stretch">
        <input
          ref={titleRef}
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="what needs doing?"
          className={`flex-1 min-w-0 px-3 py-3 outline-none text-[18px] bg-transparent ${flashing ? 'animate-pixel-input-flash' : ''}`}
        />
        <button
          type="submit"
          disabled={busy || !title.trim()}
          aria-label="add todo"
          title="add"
          className={`pixel-btn !border-0 !border-l-[3px] !border-pixel-ink !shadow-none !rounded-none !bg-pixel-blue hover:!bg-pixel-blue-deep text-white px-5 sm:px-7 disabled:!bg-pixel-mute/40 disabled:opacity-100 ${submitBounce ? 'animate-pixel-submit' : ''}`}
        >
          <img src="/icon-plus.png" width={22} height={22} alt="" className="inline-block" style={{ imageRendering: 'pixelated' }} />
        </button>
      </div>

      <div className="flex items-stretch border-t-[3px] border-pixel-ink flex-wrap">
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
                className={`w-9 sm:w-10 self-stretch ${p.color} ${i > 0 ? 'border-l-[2px] border-pixel-ink' : ''} ${selected ? 'outline outline-[3px] outline-pixel-ink -outline-offset-[3px]' : 'opacity-40 hover:opacity-80'} transition-opacity`}
              />
            );
          })}
        </div>
        <label
          className="relative flex items-stretch border-l-[3px] border-pixel-ink cursor-pointer min-h-[44px]"
          onClick={(e) => {
            e.preventDefault();
            const el = dateRef.current;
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
            <img src="/icon-calendar.png" width={20} height={20} alt="" className="shrink-0" style={{ imageRendering: 'pixelated' }} />
            <span className="pixel-mono">{due || 'date'}</span>
          </span>
          <input
            ref={dateRef}
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
            tabIndex={-1}
            aria-hidden
          />
        </label>
        {due && (
          <button
            type="button"
            onClick={() => setDue('')}
            aria-label="clear due date"
            className="px-2 text-[14px] text-pixel-ink/50 hover:text-pixel-red border-l-[2px] border-pixel-ink/30"
          >
            ×
          </button>
        )}

        <div className="border-l-[3px] border-pixel-ink flex items-stretch">
          <EmojiPicker value={emoji} onPick={setEmoji} />
        </div>

        <button
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          aria-expanded={showNotes}
          aria-label="toggle notes"
          className={`flex items-center gap-2 px-3 py-2 text-[12px] border-l-[3px] border-pixel-ink ${showNotes ? 'bg-pixel-purple/20' : 'text-pixel-ink/60 hover:bg-pixel-purple/10'}`}
        >
          <img src="/icon-edit.png" width={30} height={12} alt="" className="shrink-0" style={{ imageRendering: 'pixelated' }} />
          <span>notes</span>
        </button>
        <button
          type="button"
          onClick={() => setShowTags((v) => !v)}
          aria-expanded={showTags}
          aria-label="toggle tags"
          className={`flex items-center gap-2 px-3 py-2 text-[12px] border-l-[3px] border-pixel-ink ${showTags ? 'bg-pixel-blue/20' : 'text-pixel-ink/60 hover:bg-pixel-blue/10'}`}
        >
          <span className="pixel-sm">#</span>
          <span>tags</span>
          {tags.length > 0 && <span className="pixel-sm text-[11px] text-pixel-ink/50">({tags.length})</span>}
        </button>
      </div>

      {showTags && (
        <div className="border-t-[3px] border-pixel-ink p-2">
          <TagInput value={tags} onChange={setTags} suggestions={tagSuggestions} />
        </div>
      )}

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
