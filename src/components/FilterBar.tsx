'use client';
import type { Stats } from '@/lib/types';

export type Filter = 'all' | 'pending' | 'done';

export function FilterBar({
  filter,
  onChange,
  stats,
}: {
  filter: Filter;
  onChange: (f: Filter) => void;
  stats: Stats;
}) {
  const tabs: { key: Filter; label: string }[] = [
    { key: 'all',     label: 'all'  },
    { key: 'pending', label: 'todo' },
    { key: 'done',    label: 'done' },
  ];

  const progress = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="pixel-border-sm flex">
        {tabs.map((t, i) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              onClick={() => onChange(t.key)}
              aria-pressed={active}
              className={`flex-1 py-2 px-2 pixel-sm text-[14px] ${
                i > 0 ? 'border-l-[3px] border-pixel-ink' : ''
              } ${
                active
                  ? t.key === 'done'    ? 'bg-pixel-green'
                  : t.key === 'pending' ? 'bg-pixel-yellow'
                  : 'bg-pixel-blue text-white'
                  : 'bg-white hover:bg-pixel-bg'
              }`}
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
        <div className="flex-1 relative bg-pixel-bg/40">
          <div
            className="absolute inset-y-0 left-0 bg-pixel-green/70"
            style={{ width: `${progress}%` }}
            aria-hidden
          />
          <div className="relative px-3 py-1.5 flex items-center justify-end">
            <span className="pixel-mono text-[13px]">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
