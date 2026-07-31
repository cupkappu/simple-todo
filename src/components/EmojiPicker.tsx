'use client';
import { useEffect, useRef, useState } from 'react';

type EmojiEntry = { file: string; label: string };

const MANIFEST_URL = '/emoji/dotto/manifest.json';
const SVG_BASE = '/emoji/dotto/';

function useEmojiManifest() {
  const [entries, setEntries] = useState<EmojiEntry[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((m: { emojis: EmojiEntry[] }) => {
        if (alive) setEntries(m.emojis);
      })
      .catch(() => {
        if (alive) setEntries([]);
      });
    return () => {
      alive = false;
    };
  }, []);
  return entries;
}

/**
 * Pixel-art emoji picker (Dotto Emoji, CC BY-SA 4.0).
 *
 * The manifest lists every SVG filename; the grid lazy-loads each image
 * only when it scrolls into view, so the 369-file set never blocks the
 * picker opening. Selected emoji is reported to the caller as the raw
 * filename (e.g. "winking_face.svg"), which is what gets persisted.
 *
 * UX:
 *   - On mobile (<640px) the picker opens as a bottom sheet modal —
 *     full-width, dimmed backdrop, drag handle. This avoids the popover
 *     overflowing the viewport on narrow screens.
 *   - On desktop (≥640px) the picker opens as a dropdown anchored to the
 *     trigger button.
 */
export function EmojiPicker({
  value,
  onPick,
}: {
  value: string | null;
  onPick: (file: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const entries = useEmojiManifest();
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (panelRef.current?.contains(e.target as Node)) return;
      if (btnRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Lock body scroll when the mobile bottom sheet is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const current = value ? `${SVG_BASE}${encodeURIComponent(value)}` : null;

  // Shared inner content: header + grid + footer. Used in both the popover
  // and the bottom sheet so the visual chrome stays consistent.
  const panel = (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="choose emoji"
      className="bg-white pixel-border shadow-[4px_4px_0_0_#1a1736] flex flex-col"
    >
      <div className="flex items-center justify-between border-b-[2px] border-pixel-ink/20 px-2 py-1">
        <span className="pixel-sm text-[11px] uppercase text-pixel-ink/60">pixel emoji</span>
        {value && (
          <button
            type="button"
            onClick={() => {
              onPick(null);
              setOpen(false);
            }}
            className="pixel-sm text-[11px] text-pixel-red hover:underline"
          >
            remove
          </button>
        )}
      </div>
      {entries === null ? (
        <div className="p-4 text-center pixel-sm text-[12px] text-pixel-ink/50">loading…</div>
      ) : entries.length === 0 ? (
        <div className="p-4 text-center pixel-sm text-[12px] text-pixel-ink/50">emoji failed to load</div>
      ) : (
        <div
          className="grid grid-cols-8 sm:grid-cols-8 gap-0.5 overflow-y-auto p-2 sm:max-h-[260px] flex-1 sm:flex-none"
          // Mobile sheet lets the grid fill available height (calc'd by flex parent);
          // desktop popover is height-capped to keep the page context visible.
          style={{ maxHeight: 'min(60vh, 480px)' }}
        >
          {entries.map((e) => {
            const src = `${SVG_BASE}${encodeURIComponent(e.file)}`;
            return (
              <button
                key={e.file}
                type="button"
                title={e.label}
                aria-label={e.label}
                onClick={() => {
                  onPick(e.file);
                  setOpen(false);
                }}
                className={`p-1 hover:bg-pixel-bg border-2 ${value === e.file ? 'border-pixel-blue bg-pixel-purple/10' : 'border-transparent'}`}
              >
                <img
                  src={src}
                  alt=""
                  width={16}
                  height={16}
                  loading="lazy"
                  decoding="async"
                  className="w-4 h-4 block mx-auto"
                  style={{ imageRendering: 'pixelated' }}
                />
              </button>
            );
          })}
        </div>
      )}
      <div className="border-t-[2px] border-pixel-ink/20 px-2 py-1 flex items-center justify-between">
        <span className="pixel-sm text-[10px] text-pixel-ink/40">Dotto Emoji · CC BY-SA 4.0</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="pixel-sm text-[11px] text-pixel-ink/60 hover:text-pixel-ink sm:hidden"
          aria-label="close emoji picker"
        >
          close
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex items-stretch">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="pick emoji"
        title="emoji"
        className={`flex items-center gap-2 px-3 py-2 border-l-[3px] border-pixel-ink text-[12px] ${open ? 'bg-pixel-purple/20' : 'text-pixel-ink/60 hover:bg-pixel-purple/10'}`}
      >
        {current ? (
          <img src={current} width={16} height={16} alt="" className="shrink-0" style={{ imageRendering: 'pixelated' }} />
        ) : (
          <span className="pixel-mono text-[13px] leading-none">☺</span>
        )}
        <span className="pixel-mono hidden sm:inline">{value ? 'emoji' : 'emoji'}</span>
      </button>

      {open && (
        <>
          {/* Desktop dropdown: popover anchored to the trigger. */}
          <div className="hidden sm:block absolute top-full left-0 z-50 mt-1 w-[264px] max-w-[calc(100vw-1rem)]">
            {panel}
          </div>
          {/* Mobile bottom sheet: full-width, fixed, with backdrop. */}
          <div
            className="sm:hidden fixed inset-0 z-50 bg-pixel-ink/40 flex items-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="w-full">{panel}</div>
          </div>
        </>
      )}
    </div>
  );
}
