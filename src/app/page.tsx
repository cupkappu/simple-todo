'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TodoInput } from '@/components/TodoInput';
import { TodoItem } from '@/components/TodoItem';
import { FilterBar, type Filter } from '@/components/FilterBar';
import {
  fetchTodos,
  createTodoApi,
  updateTodoApi,
  deleteTodoApi,
  reorderTodosApi,
} from '@/lib/api';
import type { Todo, Stats, Priority } from '@/lib/types';

const PARTICLE_COLORS = ['#7be4a8', '#a78bff', '#ffd86b', '#5b7cff', '#ff7ad9'];

function ParticleBurst({ x, y }: { x: number; y: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Fire 12 particles in random directions with WAAPI.
    for (let i = 0; i < 12; i++) {
      const span = document.createElement('span');
      span.style.position = 'absolute';
      span.style.left = '0px';
      span.style.top = '0px';
      span.style.width = '6px';
      span.style.height = '6px';
      span.style.marginLeft = '-3px';
      span.style.marginTop = '-3px';
      span.style.background = PARTICLE_COLORS[i % PARTICLE_COLORS.length];
      span.style.border = '1px solid #1a1736';
      span.style.pointerEvents = 'none';
      span.style.imageRendering = 'pixelated';
      el.appendChild(span);

      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.6;
      const dist = 40 + Math.random() * 50; // 40–90px
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const delay = Math.random() * 80;
      const dur = 1000 + Math.random() * 400;
      const anim = span.animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) scale(0.7)`, opacity: 0.9 },
          { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 },
        ],
        { duration: dur, delay, easing: 'steps(8, end)', fill: 'forwards' }
      );
      anim.onfinish = () => span.remove();
    }
  }, []);

  return <div ref={ref} className="pointer-events-none fixed z-50" style={{ left: x, top: y }} />;
}

export default function HomePage() {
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
  // Particle bursts rendered outside the list so they survive item removal.
  const [particles, setParticles] = useState<{ key: number; x: number; y: number }[]>([]);
  const particleKeyRef = useRef(0);
  const [initialReveal, setInitialReveal] = useState(true);
  const [filterKey, setFilterKey] = useState(0);

  // FLIP animation: when a todo is removed from the visible list,
  // items below it slide up smoothly to fill the gap.
  const listRef = useRef<HTMLUListElement>(null);
  const lastPositions = useRef<Map<string, number>>(new Map());


  const refresh = useCallback(async () => {
    try {
      setError(null);
      const { todos, stats } = await fetchTodos();
      setTodos(todos);
      setStats(stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'failed to load');
    } finally {
      setLoading(false);
      setInitialReveal(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleAdd = useCallback(
    async (input: { title: string; notes: string | null; priority: Priority; due_date: string | null }) => {
      const before = await (await fetch('/api/todos', { cache: 'no-store' })).json() as { todos: Todo[] };
      await createTodoApi(input);
      const after = await fetchTodos();
      const newOne = after.todos.find(t => !before.todos.some(b => b.id === t.id));
      if (newOne) {
        setNewIds(prev => new Set(prev).add(newOne.id));
        setTimeout(() => {
          setNewIds(prev => {
            const next = new Set(prev);
            next.delete(newOne.id);
            return next;
          });
        }, 400);
      }
      setTodos(after.todos);
      setStats(after.stats);
    },
    []
  );

  const handleToggle = useCallback(
    (id: number, completed: boolean) => {
      if (completed) {
        // 1) Mark as "animating completion" immediately so the row stays
        //    visible in 'pending' and the TodoItem plays its animation.
        setCompletingIds(prev => new Set(prev).add(id));
        // Spawn particle burst at the checkbox position (independent of the
        // row — the row may disappear before the particles finish flying).
        const li = document.querySelector(`li[data-id="${id}"]`);
        const btn = li?.querySelector('button[aria-label="Mark complete"]');
        if (btn) {
          const r = btn.getBoundingClientRect();
          const key = ++particleKeyRef.current;
          setParticles(prev => [...prev, { key, x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
          // Particles outlive the row (row removed ~1100ms, particles ~1500ms).
          setTimeout(() => {
            setParticles(prev => prev.filter(p => p.key !== key));
          }, 1500);
        }
        // 2) After the click animation finishes, actually commit completed=1.
        setTimeout(() => {
          setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: 1 } : t)));
          updateTodoApi(id, { completed: true })
            .then(() => fetchTodos())
            .then(({ stats }) => setStats(stats))
            .catch(() => refresh());
        }, 450);
        // 3) After the fade-out, remove from completingIds so the row
        //    disappears from the 'pending' filter.
        setTimeout(() => {
          setCompletingIds(prev => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }, 1100);
      } else {
        // Unchecking is instant — no celebration animation.
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: 0 } : t)));
        updateTodoApi(id, { completed: false })
          .then(() => fetchTodos())
          .then(({ stats }) => setStats(stats))
          .catch(() => refresh());
      }
    },
    [refresh]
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
      const target = todos.find(t => t.id === id);
      if (!target) return;
      setLeavingIds(prev => new Set(prev).add(id));
      setTimeout(async () => {
        setLeavingIds(prev => {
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
      // completion animation can play out (~900ms).
      return todos.filter((t) => t.completed === 0 || completingIds.has(t.id));
    }
    if (filter === 'done') return todos.filter((t) => t.completed === 1);
    return todos;
  }, [todos, filter, completingIds]);

  // FLIP animation via the Web Animations API. When a todo is removed
  // from the visible list (or reordered by drag), items animate from their
  // previous position to the new one in BOTH directions.
  //
  // Why WAAPI instead of CSS transitions: setting transform(delta) and then
  // transform(0) inside the same synchronous layout-effect means the browser
  // never renders the delta state — the transition starts from the previous
  // frame's (untransformed) position, so the animation silently no-ops in
  // one direction. element.animate() takes an explicit from keyframe and is
  // deterministic regardless of frame timing.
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
      // Animate from the old offset to the final position, pixel-stepped.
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
    setFilterKey(k => k + 1);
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
        <FilterBar filter={filter} onChange={changeFilter} stats={stats} />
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
            {filter === 'done' ? 'nothing done yet' : filter === 'pending' ? 'all clear!' : 'no todos yet — add one above'}
          </p>
        </div>
      ) : (
        <ul ref={listRef} key={filterKey} className="flex flex-col gap-2 sm:gap-3 animate-pixel-fade-in">
          {visible.map((t) => {
            const isNew = newIds.has(t.id);
            const isLeaving = leavingIds.has(t.id);
            const isCompleting = completingIds.has(t.id);
            const animClass = isLeaving ? 'animate-pixel-slide-out' : '';
            return (
              <li
                key={t.id}
                data-id={String(t.id)}
                draggable={t.completed === 0}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(t.id)); setDragId(t.id); }}
                onDragOver={(e) => { if (t.completed === 0) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOverId(t.id); } }}
                onDrop={(e) => {
                  e.preventDefault();
                  const raw = e.dataTransfer.getData('text/plain');
                  if (!raw) return;
                  const sourceId = Number(raw);
                  setDragId(null);
                  setOverId(null);
                  if (sourceId === t.id) return;
                  const active = todos.filter((x) => x.completed === 0);
                  const done = todos.filter((x) => x.completed === 1);
                  const sIdx = active.findIndex((x) => x.id === sourceId);
                  const tIdx = active.findIndex((x) => x.id === t.id);
                  if (sIdx < 0 || tIdx < 0) return;
                  const next = active.slice();
                  const [moved] = next.splice(sIdx, 1);
                  next.splice(tIdx, 0, moved);
                  setTodos([...next, ...done]);
                  reorderTodosApi(next.map((x) => x.id)).then(() => {}).catch(() => refresh());
                }}
                onDragEnd={() => { setDragId(null); setOverId(null); }}
                className={`${isLeaving ? 'animate-pixel-slide-out' : ''} ${isNew ? 'animate-pixel-drop-bounce' : ''}`}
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
                  isAnimatingComplete={isCompleting}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* particle bursts — fixed overlay, independent of list rows */}
      {particles.map(p => (
        <ParticleBurst key={p.key} x={p.x} y={p.y} />
      ))}
    </main>
  );
}
