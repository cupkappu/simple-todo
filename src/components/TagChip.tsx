/**
 * Read-only tag chip used in todo display rows. Same palette/coloring
 * rule as the TagInput so the colors stay consistent end-to-end.
 */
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

export function TagChip({ name }: { name: string }) {
  const p = paletteFor(name);
  return (
    <span
      className={`pixel-sm text-[10px] px-1.5 py-px border-2 ${p.bg} ${p.border} text-pixel-ink font-bold lowercase whitespace-nowrap`}
      title={`#${name}`}
    >
      #{name}
    </span>
  );
}
