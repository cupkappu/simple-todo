'use client';
import { useEffect, useRef, useState } from 'react';
import type { OwnerTag } from '@/lib/api';

const TAG_RE = /^[a-z0-9][a-z0-9 \-_/]{0,31}$/;

/** Curated pastel palette for tag chip backgrounds. Each tag is colored by
 *  hashing its name, so the same tag always looks the same. */
const PALETTE = [
  { bg: 'bg-pixel-green/30',  border: 'border-pixel-green',  text: 'text-pixel-ink' },
  { bg: 'bg-pixel-yellow/40', border: 'border-pixel-yellow', text: 'text-pixel-ink' },
  { bg: 'bg-pixel-pink/30',   border: 'border-pixel-pink',   text: 'text-pixel-ink' },
  { bg: 'bg-pixel-blue/25',   border: 'border-pixel-blue',   text: 'text-pixel-ink' },
  { bg: 'bg-pixel-purple/30', border: 'border-pixel-purple', text: 'text-pixel-ink' },
  { bg: 'bg-pixel-mute/30',   border: 'border-pixel-mute',   text: 'text-pixel-ink' },
];

function hashStr(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return h >>> 0;
}

function paletteFor(name: string) {
  return PALETTE[hashStr(name) % PALETTE.length];
}

/**
 * Pixel-style tag input with autocomplete from the owner's existing tag set.
 *
 * - Chips for selected tags (click × to remove).
 * - Input field with placeholder; type to filter suggestions, Enter to add
 *   the current text as a new tag, Backspace on empty to remove the last chip.
 * - Suggestions list shows existing matching tags plus an "add X" row for the
 *   typed text when it isn't already a tag.
 */
export function TagInput({
  value,
  onChange,
  suggestions,
  placeholder = 'add tag…',
}: {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions: OwnerTag[];
  placeholder?: string;
}) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const valueSet = new Set(value);
  const lower = input.trim().toLowerCase();

  const matches: { name: string; count?: number; isNew: boolean }[] = [];
  if (lower) {
    for (const s of suggestions) {
      if (s.name.includes(lower) && !valueSet.has(s.name)) {
        matches.push({ name: s.name, count: s.count, isNew: false });
      }
    }
    if (TAG_RE.test(lower) && !valueSet.has(lower)) {
      matches.push({ name: lower, isNew: true });
    }
  } else if (open) {
    // No query — show a few recent (highest-count) tags the user hasn't used here.
    for (const s of suggestions) {
      if (!valueSet.has(s.name) && matches.length < 8) {
        matches.push({ name: s.name, count: s.count, isNew: false });
      }
    }
  }

  // Cap to keep the dropdown compact.
  const shown = matches.slice(0, 8);

  function addTag(raw: string) {
    const n = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (!TAG_RE.test(n)) return;
    if (valueSet.has(n)) return;
    onChange([...value, n]);
    setInput('');
    setActiveIdx(0);
    inputRef.current?.focus();
  }

  function removeTag(name: string) {
    onChange(value.filter((t) => t !== name));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (lower && shown[activeIdx]) {
        addTag(shown[activeIdx].name);
      } else if (lower) {
        addTag(lower);
      }
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      removeTag(value[value.length - 1]);
    } else if (e.key === 'ArrowDown' && shown.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === 'ArrowUp' && shown.length > 0) {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 p-2 border-2 border-pixel-ink/40 bg-white focus-within:border-pixel-ink">
        {value.map((tag) => {
          const p = paletteFor(tag);
          return (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[12px] border-2 ${p.bg} ${p.border} ${p.text} pixel-sm font-bold`}
            >
              <span className="lowercase">#{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`remove tag ${tag}`}
                className="leading-none text-[14px] hover:text-pixel-red -mr-1"
              >
                ×
              </button>
            </span>
          );
        })}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
            setActiveIdx(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={value.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[80px] outline-none text-[13px] bg-transparent pixel-sm lowercase"
          aria-label="tag input"
        />
      </div>
      {open && shown.length > 0 && (
        <div
          className="absolute z-40 top-full left-0 right-0 mt-1 max-h-[220px] overflow-y-auto bg-white border-2 border-pixel-ink shadow-[3px_3px_0_0_#1a1736]"
          role="listbox"
        >
          {shown.map((m, i) => {
            const p = paletteFor(m.name);
            return (
              <button
                key={`${m.name}-${i}`}
                type="button"
                role="option"
                aria-selected={i === activeIdx}
                onMouseDown={(e) => e.preventDefault() /* keep focus on input */}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => addTag(m.name)}
                className={`w-full text-left px-2 py-1.5 text-[13px] flex items-center gap-2 ${i === activeIdx ? 'bg-pixel-purple/15' : 'hover:bg-pixel-bg/40'}`}
              >
                <span className={`inline-block w-3 h-3 border ${p.bg} ${p.border}`} />
                <span className="pixel-sm font-bold lowercase">#{m.name}</span>
                {m.isNew ? (
                  <span className="ml-auto text-[11px] text-pixel-ink/50 uppercase pixel-sm">add new</span>
                ) : (
                  <span className="ml-auto text-[11px] text-pixel-ink/50 pixel-sm">{m.count}×</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
