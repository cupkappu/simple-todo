'use client';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

/**
 * Effects Layer — a global overlay that owns visual effects which outlive
 * their triggering DOM nodes (particle bursts, and later toasts / flashes).
 *
 * Business components call `useEffects().spawnBurstAtElement(el)` and never
 * manage effect state or timers themselves.
 */

export interface Particle {
  key: number;
  x: number;
  y: number;
  color: string;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  duration: number;
}

export interface SpawnOptions {
  count?: number;
  colors?: string[];
  distance?: number;
}

export interface EffectsApi {
  spawnParticles: (x: number, y: number, opts?: SpawnOptions) => void;
  spawnBurstAtElement: (el: Element, opts?: SpawnOptions) => void;
}

const DEFAULT_COLORS = ['#7be4a8', '#a78bff', '#ffd86b', '#5b7cff', '#ff7ad9'];

const EffectsContext = createContext<EffectsApi | null>(null);

export function useEffects(): EffectsApi {
  const ctx = useContext(EffectsContext);
  if (!ctx) throw new Error('useEffects must be used inside <EffectsProvider>');
  return ctx;
}

export function EffectsProvider({ children }: { children: ReactNode }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const keyRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const spawnParticles = useCallback((x: number, y: number, opts?: SpawnOptions) => {
    const count = opts?.count ?? 12;
    const colors = opts?.colors ?? DEFAULT_COLORS;
    const distance = opts?.distance ?? 70;

    const specs: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const dist = distance * 0.55 + Math.random() * distance * 0.7;
      specs.push({
        key: ++keyRef.current,
        x,
        y,
        color: colors[i % colors.length],
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        size: 5 + Math.floor(Math.random() * 3),
        delay: Math.random() * 80,
        duration: 1000 + Math.random() * 400,
      });
    }

    setParticles((prev) => [...prev, ...specs]);

    // Auto-cleanup after the longest particle finishes.
    const maxDur = specs.reduce((m, s) => Math.max(m, s.delay + s.duration), 0);
    const keys = new Set(specs.map((s) => s.key));
    clearTimeout(timeoutRef.current ?? undefined);
    timeoutRef.current = setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !keys.has(p.key)));
    }, maxDur + 100);
  }, []);

  const spawnBurstAtElement = useCallback(
    (el: Element, opts?: SpawnOptions) => {
      const r = el.getBoundingClientRect();
      spawnParticles(r.left + r.width / 2, r.top + r.height / 2, opts);
    },
    [spawnParticles]
  );

  const api = useMemo<EffectsApi>(
    () => ({ spawnParticles, spawnBurstAtElement }),
    [spawnParticles, spawnBurstAtElement]
  );

  return (
    <EffectsContext.Provider value={api}>
      {children}
      {/* overlay layer: fixed, click-through, above everything */}
      <div className="pointer-events-none fixed inset-0 z-50" aria-hidden>
        {particles.map((p) => {
          const style = {
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            marginLeft: -p.size / 2,
            marginTop: -p.size / 2,
            background: p.color,
            border: '1px solid #1a1736',
            '--dx': `${p.dx}px`,
            '--dy': `${p.dy}px`,
            animation: `particle-fly ${p.duration}ms steps(8, end) ${p.delay}ms forwards`,
          } as CSSProperties;
          return <span key={p.key} className="absolute" style={style} />;
        })}
      </div>
    </EffectsContext.Provider>
  );
}
