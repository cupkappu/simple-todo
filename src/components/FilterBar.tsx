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
  const tabs: { key: Filter; label: string; sub: string }[] = [
    { key: 'all',     label: 'all',  sub: 'all tasks' },
    { key: 'pending', label: 'todo', sub: 'active' },
    { key: 'done',    label: 'done', sub: 'finished' },
  ];

  const progress = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);
  const remaining = stats.total - stats.done;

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
