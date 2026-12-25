// The level map: small floating islands along a winding path. The page brings the buttons, this file places them.
import { LEVELS } from '../levels';

const NARROW = 560;
/** Centre of each island for a map of this width; the path goes to and fro like a snake. */
export function placeIslands(width: number, count = LEVELS.length) {
  const cols = Math.max(3, Math.min(7, Math.floor(width / (width < NARROW ? 104 : 142)))), cell = width / cols, row = width < NARROW ? 134 : 130;
  const spots = Array.from({ length: count }, (_, i) => {
    const line = Math.floor(i / cols), k = i % cols, col = line % 2 ? cols - 1 - k : k;
    return { x: (col + 0.5) * cell, y: line * row + 66 + Math.sin(i * 1.9) * 7 };
  });
  return { cols, cell, row, spots, height: Math.ceil(count / cols) * row + 14 };
}
/** Smooth line through all centres; at the ends of the rows it swings outwards. */
export function trailOf(spots: { x: number; y: number }[], cell: number) {
  return spots.map(({ x, y }, i) => {
    const before = spots[i - 1];
    if (!before) return `M${x} ${y}`;
    if (Math.abs(x - before.x) > 1) { const m = (x + before.x) / 2; return `C${m} ${before.y} ${m} ${y} ${x} ${y}`; }
    const out = x + (before.x > (spots[i - 2]?.x ?? 0) ? 1 : -1) * cell * 0.64; // around the names, not through them
    return `C${out} ${before.y - 6} ${out} ${y + 6} ${x} ${y}`;
  }).join('');
}

export function createMap(list: HTMLElement) {
  const map = list.querySelector<HTMLElement>('[data-map]')!, trail = map.querySelector<SVGSVGElement>('.trail')!;
  const buttons = LEVELS.map((l) => map.querySelector<HTMLElement>(`[data-level="${l.id}"]`)!);
  let solvedNow = new Set<number>();
  function layout() {
    const width = map.clientWidth;
    if (!width) return;
    const { spots, height, cell } = placeIslands(width);
    map.style.height = `${height}px`;
    map.style.setProperty('--cell', `${cell}px`);
    buttons.forEach((b, i) => { b.style.left = `${spots[i].x}px`; b.style.top = `${spots[i].y}px`; });
    // Long chapter signs at the edge move inwards
    for (const sign of map.querySelectorAll<HTMLElement>('em')) {
      const x = spots[buttons.indexOf(sign.parentElement!)].x, half = sign.offsetWidth / 2 + 1;
      sign.style.marginLeft = `${Math.max(half, Math.min(width - half, x)) - x}px`;
    }
    trail.setAttribute('viewBox', `0 0 ${width} ${height}`);
    // Solid as far as everything is solved, dotted from there on
    let done = 0;
    while (done < LEVELS.length && solvedNow.has(LEVELS[done].id)) done++;
    const [all, walked] = trail.querySelectorAll('path');
    all.setAttribute('d', trailOf(spots, cell));
    walked.setAttribute('d', done ? trailOf(spots.slice(0, done + 1), cell) : '');
  }
  new ResizeObserver(layout).observe(map);
  return { update(solved: Set<number>) { solvedNow = solved; layout(); } };
}
