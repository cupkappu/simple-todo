'use client';
import { useEffect, useRef, useState } from 'react';
import type { Stats } from '@/lib/types';
import type { OwnerTag } from '@/lib/api';
import { TagChip } from '@/components/TagChip';
import { fetchTags } from '@/lib/api';

export type Filter = 'all' | 'pending' | 'done';

const PALETTE = [
  { bg: 'bg-pixel-green/30',  border: 'border-pixel-green' },
  { bg: 'bg-pixel-yellow/40', border: 'border-pixel-yellow' },
  { bg: 'bg-pixel-pink/30',   border: 'border-pixel-pink' },
  { bg: 'bg-pixel-blue/25',   border: 'border-pixel-blue' },
  { bg: 'bg-pixel-purple/30', border: 'border-pixel-purple' },
  { bg: 'bg-pixel-mute/30',   border: 'border-pixel-mute' },
];
function hashStr(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return h >>> 0;
}
function paletteFor(name: string) {
  return PALETTE[hashStr(name) % PALETTE.length];
}

export function FilterBar({
  filter,
  onFilterChange,
  activeTags,
  onActiveTagsChange,
  stats,
}: {
  filter: Filter;
  onFilterChange: (f: Filter) => void;
  activeTags: string[];
  onActiveTagsChange: (next: string[]) => void;
  stats: Stats;
}) {
  const tabs: { key: Filter; label: string; sub: string }[] = [
    { key: 'all',     label: 'all',  sub: 'all tasks' },
    { key: 'pending', label: 'todo', sub: 'active' },
    { key: 'done',    label: 'done', sub: 'finished' },
  ];

  const progress = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);
  const remaining = stats.total - stats.done;

  const [allTags, setAllTags] = useState<OwnerTag[]>([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const tagPickerRef = useRef<HTMLDivElement>(null);

  // Refresh the owner's tag list on mount (so the filter row is always
  // visible) and again when the picker opens (to pick up newly created
  // tags without a page reload).
  // immediately. We also refresh it when the user opens the picker so
  // newly created tags appear in the "+ filter" menu without a reload.
  useEffect(() => {
    if (!tagPickerOpen) return;
    fetchTags().then((r) => setAllTags(r.tags)).catch(() => {});
  }, [tagPickerOpen]);
  useEffect(() => {
    fetchTags().then((r) => setAllTags(r.tags)).catch(() => {});
  }, []);
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!tagPickerRef.current?.contains(e.target as Node)) setTagPickerOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  // Tags used in the current set but not yet selected — surfaced under the
  // "+" picker.
  const activeSet = new Set(activeTags);
  const remainingTags = allTags
    .filter((t) => !activeSet.has(t.name))
    .sort((a, b) => b.count - a.count);

  function toggleTag(name: string) {
    if (activeSet.has(name)) {
      onActiveTagsChange(activeTags.filter((t) => t !== name));
    } else {
      onActiveTagsChange([...activeTags, name]);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {allTags.length > 0 && (
        <div className="pixel-border-sm bg-white flex items-center gap-1.5 px-2 py-1.5 flex-wrap">
          <span className="pixel-sm text-[10px] uppercase tracking-wider text-pixel-ink/40 mr-1">tags</span>
          {activeTags.map((name) => {
            const p = paletteFor(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleTag(name)}
                title={`remove filter #${name}`}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] border-2 ${p.bg} ${p.border} text-pixel-ink pixel-sm font-bold lowercase`}
              >
                <span>#{name}</span>
                <span className="leading-none text-[13px] -mr-1">×</span>
              </button>
            );
          })}
          {activeTags.length === 0 && (
            <span className="pixel-sm text-[10px] text-pixel-ink/40 italic">no filter — showing all</span>
          )}
          <div className="ml-auto relative" ref={tagPickerRef}>
            <button
              type="button"
              onClick={() => setTagPickerOpen((v) => !v)}
              aria-expanded={tagPickerOpen}
              aria-label="add tag filter"
              className={`pixel-sm text-[11px] px-2 py-0.5 border-2 ${tagPickerOpen ? 'bg-pixel-blue text-white border-pixel-ink' : 'bg-white border-pixel-ink/40 text-pixel-ink/70 hover:border-pixel-ink'}`}
            >
              + filter
            </button>
            {tagPickerOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 w-[220px] max-h-[260px] overflow-y-auto bg-white border-2 border-pixel-ink shadow-[3px_3px_0_0_#1a1736]">
                {remainingTags.length === 0 ? (
                  <div className="p-3 pixel-sm text-[12px] text-pixel-ink/50 text-center">
                    {allTags.length === 0 ? 'no tags yet' : 'all tags already filtered'}
                  </div>
                ) : (
                  remainingTags.map((t) => {
                    const p = paletteFor(t.name);
                    return (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => {
                          toggleTag(t.name);
                          setTagPickerOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 text-[12px] flex items-center gap-2 hover:bg-pixel-bg/40"
                      >
                        <span className={`inline-block w-3 h-3 border ${p.bg} ${p.border}`} />
                        <span className="pixel-sm font-bold lowercase">#{t.name}</span>
                        <span className="ml-auto text-[11px] text-pixel-ink/50 pixel-sm">{t.count}×</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pixel-border-sm flex">
        {tabs.map((t, i) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              onClick={() => onFilterChange(t.key)}
              aria-pressed={active}
              title={t.sub}
              className={`flex-1 py-2 px-2 pixel-sm text-[14px] transition-colors duration-100 ${
                i > 0 ? 'border-l-[3px] border-pixel-ink' : ''
              } ${
                active
                  ? t.key === 'done'    ? 'bg-pixel-green text-pixel-ink'
                  : t.key === 'pending' ? 'bg-pixel-yellow text-pixel-ink'
                  : 'bg-pixel-blue text-white'
                  : 'bg-white hover:bg-pixel-bg text-pixel-ink'
              } ${active ? 'animate-pixel-filter-pop' : ''}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="pixel-border-sm bg-white flex items-stretch text-[14px]">
        <div className="px-3 py-1.5 border-r-[2px] border-pixel-ink/30 flex items-center gap-1.5">
          <span className="pixel-sm text-[11px] text-pixel-ink/60">done</span>
          <span className="pixel-mono">{stats.done}/{stats.total}</span>
        </div>
        <div className="flex-1 relative bg-pixel-bg/40 overflow-hidden">
          <div
            key={progress}
            className="absolute inset-y-0 left-0 bg-pixel-green/70 origin-left animate-pixel-progress-grow"
            style={{ width: `${progress}%` }}
            aria-hidden
          />
          <div className="relative px-3 py-1.5 flex items-center justify-end gap-2">
            <span className="pixel-sm text-[10px] text-pixel-ink/50">{remaining} left</span>
            <span className="pixel-mono text-[13px]">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Keep the import site happy if anything still references TagChip (it's a
// re-export for convenience — nothing in this file uses it).
export { TagChip };
