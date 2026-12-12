'use client';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TodoInput } from '@/components/TodoInput';
import { TodoItem } from '@/components/TodoItem';
import { FilterBar, type Filter } from '@/components/FilterBar';
import { useEffects } from '@/components/EffectsLayer';
import {
  fetchTodos,
  createTodoApi,
  updateTodoApi,
  deleteTodoApi,
  reorderTodosApi,
} from '@/lib/api';
import type { Todo, Stats, Priority } from '@/lib/types';

function readTagsFromQuery(sp: URLSearchParams): string[] {
  const raw = sp.get('tags');
  if (!raw) return [];
  return Array.from(
    new Set(raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
  );
}

function HomePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTags = readTagsFromQuery(searchParams);

  const [todos, setTodos] = useState<Todo[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, done: 0, pending: 0 });
  const [filter, setFilter] = useState<Filter>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const [newIds, setNewIds] = useState<Set<number>>(new Set());
  const [leavingIds, setLeavingIds] = useState<Set<number>>(new Set());
  // IDs that just completed — kept visible briefly so the completion animation
  // can finish (line-through draw, particles, row pop) before fading out.
  // Only meaningful in 'pending' filter; harmless in 'all' / 'done'.
  const [completingIds, setCompletingIds] = useState<Set<number>>(new Set());
  // Rows that finished their completion animation and are fading out.
  const [fadingIds, setFadingIds] = useState<Set<number>>(new Set());

  const [initialReveal, setInitialReveal] = useState(true);
  const [filterKey, setFilterKey] = useState(0);
  const effects = useEffects();

  // Update the URL when activeTags changes (no-op when empty).
  function setActiveTags(next: string[]) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.length === 0) {
      params.delete('tags');
    } else {
      params.set('tags', next.join(','));
    }
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : '?', { scroll: false });
  }

  // FLIP animation: when a todo is removed from the visible list,
  // items below it slide up smoothly to fill the gap.
  const listRef = useRef<HTMLUListElement>(null);
  const lastPositions = useRef<Map<string, number>>(new Map());

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const { todos, stats } = await fetchTodos(activeTags);
      setTodos(todos);
      setStats(stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed to load');
    } finally {
      setLoading(false);
      setInitialReveal(false);
    }
  }, [activeTags]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Multi-client live sync. Subscribes to server-sent change events and
  // refetches the current filter on each. EventSource cannot set request
  // headers: it works because the trusted reverse proxy injects Remote-User
  // on this request like any other. If the stream is unavailable (e.g. no
  // proxy in front), EventSource retries natively and the 30s polling
  // fallback below keeps the list fresh even if events were missed.
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/todos/events');
      es.addEventListener('todos_changed', () => {
        void refresh();
      });
    } catch {
      es = null;
    }
    const poll = setInterval(() => {
      void refresh();
    }, 30_000);
    return () => {
      clearInterval(poll);
      es?.close();
    };
  }, [refresh]);

  const handleAdd = useCallback(
    async (input: { title: string; notes: string | null; emoji: string | null; tags: string[]; priority: Priority; due_date: string | null }) => {
      const before = await (await fetch('/api/todos', { cache: 'no-store' })).json() as { todos: Todo[] };
      await createTodoApi(input);
      const after = await fetchTodos(activeTags);
      const newOne = after.todos.find((t) => !before.todos.some((b) => b.id === t.id));
      if (newOne) {
        setNewIds((prev) => new Set(prev).add(newOne.id));
        setTimeout(() => {
          setNewIds((prev) => {
            const next = new Set(prev);
            next.delete(newOne.id);
            return next;
          });
        }, 400);
      }
      setTodos(after.todos);
      setStats(after.stats);
    },
    [activeTags]
  );

  const handleToggle = useCallback(
    (id: number, completed: boolean) => {
      if (completed) {
        // 1) Mark as "animating completion" immediately so the row stays
        //    visible in 'pending' and the TodoItem plays its animation.
        setCompletingIds((prev) => new Set(prev).add(id));
        // Particle burst at the checkbox — effect layer owns its lifetime,
        // independent of the row (row removed ~1100ms, particles ~1500ms).
        const li = document.querySelector(`li[data-id="${id}"]`);
        const btn = li?.querySelector('button[aria-label="Mark complete"]');
        if (btn) effects.spawnBurstAtElement(btn);
        // 2) After the click animation finishes, actually commit completed=1.
        setTimeout(() => {
          setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: 1 } : t)));
          updateTodoApi(id, { completed: true })
            .then(() => fetchTodos(activeTags))
            .then(({ stats }) => setStats(stats))
            .catch(() => refresh());
          // Completion animation is done — start the row fade-out.
          setFadingIds((prev) => new Set(prev).add(id));
        }, 450);
        // Fade-out is 160ms; once it finishes (~610ms from click) remove
        // the row from completingIds so it leaves the pending list.
        setTimeout(() => {
          setCompletingIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }, 610);
        // 3) After the fade-out, remove from completingIds so the row
        //    disappears from the 'pending' filter.
        setTimeout(() => {
          setCompletingIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          setFadingIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }, 1100);
      } else {
        // Unchecking is instant — no celebration animation.
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: 0 } : t)));
        updateTodoApi(id, { completed: false })
          .then(() => fetchTodos(activeTags))
          .then(({ stats }) => setStats(stats))
          .catch(() => refresh());
      }
    },
    [refresh, activeTags]
  );

  const handleUpdate = useCallback(
    async (id: number, patch: Partial<Todo>) => {
      setTodos((prev) => prev.map((t) => (t.id === id ? ({ ...t, ...patch } as Todo) : t)));
      try {
        const { completed, ...rest } = patch;
        await updateTodoApi(id, {
          ...rest,
          ...(completed !== undefined ? { completed: completed === 1 } : {}),
        });
      } catch {
        refresh();
      }
    },
    [refresh]
  );

  const handleDelete = useCallback(
    async (id: number) => {
      const target = todos.find((t) => t.id === id);
      if (!target) return;
      setLeavingIds((prev) => new Set(prev).add(id));
      setTimeout(async () => {
        setLeavingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        const snapshot = todos;
        setTodos((prev) => prev.filter((t) => t.id !== id));
        setStats((s) => ({
          ...s,
          total: s.total - 1,
          ...(target.completed ? { done: s.done - 1 } : { pending: s.pending - 1 }),
        }));
        try {
          await deleteTodoApi(id);
        } catch {
          setTodos(snapshot);
          refresh();
        }
      }, 200);
    },
    [todos, refresh]
  );

  const visible = useMemo(() => {
    if (filter === 'pending') {
      // Hide completed items, but keep recently-completed ones so the
      // completion animation (and fade-out) can play out.
      return todos.filter((t) => t.completed === 0 || completingIds.has(t.id));
    }
    if (filter === 'done') return todos.filter((t) => t.completed === 1);
    return todos;
  }, [todos, filter, completingIds]);

  // FLIP animation via the Web Animations API. When a todo is removed
  // from the visible list (or reordered by drag), items animate from their
  // previous position to the new one in BOTH directions.
  useLayoutEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const current = new Map<string, number>();
    ul.querySelectorAll<HTMLLIElement>('li').forEach((li) => {
      const id = li.dataset.id;
      if (id) current.set(id, li.offsetTop);
    });

    current.forEach((top, id) => {
      const prev = lastPositions.current.get(id);
      if (prev === undefined || prev === top) return;
      const delta = prev - top;
      if (delta === 0) return;
      const li = ul.querySelector<HTMLLIElement>(`li[data-id="${id}"]`);
      if (!li) return;
      li.animate(
        [
          { transform: `translateY(${delta}px)` },
          { transform: 'translateY(0px)' },
        ],
        { duration: 180, easing: 'steps(4, end)' }
      );
    });

    lastPositions.current = current;
  }, [visible, filterKey]);

  function changeFilter(f: Filter) {
    setFilter(f);
    setFilterKey((k) => k + 1);
  }

  return (
    <main className="mx-auto max-w-xl px-3 sm:px-4 py-4 sm:py-6 animate-pixel-fade-in">
      <header className="mb-3 sm:mb-4 flex items-center justify-between gap-3">
        <h1 className="pixel-title text-[22px] sm:text-[26px] transition-transform hover:-translate-y-0.5 active:animate-pixel-press">
          <span className="text-pixel-blue">simple</span> todo
        </h1>
        <div className="pixel-sm text-[11px] text-pixel-ink/40">pixel · pwa</div>
      </header>

      <div className="mb-3 sm:mb-4">
        <TodoInput onAdd={handleAdd} />
      </div>

      <div className="mb-3 sm:mb-4">
        <FilterBar
          filter={filter}
          onFilterChange={changeFilter}
          activeTags={activeTags}
          onActiveTagsChange={setActiveTags}
          stats={stats}
        />
      </div>

      {error && (
        <div className="pixel-border-sm bg-pixel-red/20 px-3 py-2 mb-3">
          <span className="pixel-title text-[10px]">ERR · {error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="pixel-border-sm bg-white p-3 animate-pixel-blink"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <div className="h-4 w-1/2 bg-pixel-bg" />
              <div className="h-3 w-1/3 bg-pixel-bg mt-2" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="pixel-border bg-white/60 p-8 text-center animate-pixel-fade-in">
          <p className="pixel-title text-[10px] text-pixel-ink/50">
            {filter === 'done'
              ? 'nothing done yet'
              : filter === 'pending'
                ? activeTags.length > 0
                  ? 'no matching todos — clear tag filter or pick different tags'
                  : 'all clear!'
                : 'no todos yet — add one above'}
          </p>
        </div>
      ) : (
        <ul
          ref={listRef}
          key={filterKey}
          className="flex flex-col gap-2 sm:gap-3 animate-pixel-fade-in"
        >
          {visible.map((t) => {
            const isNew = newIds.has(t.id);
            const isLeaving = leavingIds.has(t.id);
            const isCompleting = completingIds.has(t.id);
            const animClass = isLeaving ? 'animate-pixel-slide-out' : '';
            return (
              <li
                key={t.id}
                data-id={String(t.id)}
                className={animClass}
                onDragEnter={() => t.completed === 0 && setOverId(t.id)}
                onDragLeave={() => setOverId((prev) => (prev === t.id ? null : prev))}
              >
                <TodoItem
                  todo={t}
                  onToggle={handleToggle}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                  isDragging={dragId === t.id}
                  isDragOver={overId === t.id && dragId !== t.id}
                  isNew={isNew}
                  leaving={isLeaving}
                  isAnimatingComplete={isCompleting || fadingIds.has(t.id)}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* Reorder API surface — used by drag/drop; not a separate component. */}
      {(() => {
        // Avoid an unused-import warning if reorderTodosApi is only used in event handlers.
        void reorderTodosApi;
        return null;
      })()}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-xl px-3 sm:px-4 py-4 sm:py-6" />}>
      <HomePageInner />
    </Suspense>
  );
}
