// Speech bubbles that explain something new right where it is.
import './coach.css';
import type { Coach, Demo, Lang } from '../sim/types';
import { onFrame } from './clock';
import type { createNetworkPanel } from './network/panel';
import { UI_TEXT } from './texts';

interface Box { left: number; top: number; right: number; bottom: number }
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

export function createCoach(root: HTMLElement, panel: ReturnType<typeof createNetworkPanel>, lang: Lang) {
  const t = UI_TEXT[lang];
  const bubble = document.createElement('div');
  bubble.className = 'coach';
  bubble.hidden = true;
  bubble.innerHTML = '<i aria-hidden="true"></i><p aria-live="polite"></p><button type="button" data-coach-next></button>';
  root.append(bubble);
  const text = bubble.querySelector('p')!, button = bubble.querySelector('button')!, arrow = bubble.querySelector('i')!;
  let steps: Coach[] = [], index = 0, marked: Element | null = null;

  function target(): Box | null {
    const { at } = steps[index], [kind, what] = at.split(':');
    if (kind === 'wire') return panel.wireBox(what);
    const el = root.querySelector(kind === 'neuron' ? `[data-neuron="${what}"] .core` : kind === 'threshold' ? `[data-threshold="${what}"]` : `[data-coach="${what}"]`);
    return el && el.checkVisibility() ? el.getBoundingClientRect() : null;
  }
  /** Beside, below or above the target: wherever it covers the least. */
  function place() {
    const at = target();
    bubble.style.visibility = at ? '' : 'hidden';
    if (!at) return;
    const w = bubble.offsetWidth, h = bubble.offsetHeight, gap = 16, edge = 8;
    const x = (at.left + at.right) / 2, y = (at.top + at.bottom) / 2;
    const avoid = [...root.querySelectorAll('.neuron .core, .controls button, .threshold, .helpers button')].map((e) => e.getBoundingClientRect());
    const inside = (v: number, size: number, max: number) => Math.min(max - size - edge, Math.max(edge, v));
    // Phones have the world above the network: a good place when everything around the target is needed
    const world = root.querySelector('.world')!.getBoundingClientRect(), net = root.querySelector('.network')!.getBoundingClientRect();
    const best = [
      { side: 'right', left: at.right + gap, top: inside(y - h / 2, h, innerHeight) }, { side: 'left', left: at.left - gap - w, top: inside(y - h / 2, h, innerHeight) },
      { side: 'below', left: inside(x - w / 2, w, innerWidth), top: at.bottom + gap }, { side: 'above', left: inside(x - w / 2, w, innerWidth), top: at.top - gap - h },
      ...(world.bottom <= net.top ? [{ side: 'free', left: inside(x - w / 2, w, innerWidth), top: world.top + 10 }] : []),
    ].map((p) => {
      const box = { left: p.left, top: p.top, right: p.left + w, bottom: p.top + h };
      const outside = Math.max(0, edge - box.left) + Math.max(0, box.right - innerWidth + edge) + Math.max(0, edge - box.top) + Math.max(0, box.bottom - innerHeight + edge);
      return { ...p, cost: outside * 1000 + overlap(box, at) * 3 + avoid.reduce((sum, a) => sum + overlap(box, a), 0) + (p.side === 'free' ? 700 : 0) };
    }).sort((a, b) => a.cost - b.cost)[0];
    const left = inside(best.left, w, innerWidth), top = inside(best.top, h, innerHeight);
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    bubble.dataset.side = best.side;
    arrow.style.left = best.side === 'below' || best.side === 'above' ? `${Math.min(w - 24, Math.max(24, x - left))}px` : '';
    arrow.style.top = best.side === 'left' || best.side === 'right' ? `${Math.min(h - 22, Math.max(22, y - top))}px` : '';
  }
  function show() {
    marked?.classList.remove('spot');
    marked = null;
    const step = steps[index];
    bubble.hidden = !step;
    panel.showDemo(step?.demo ?? null, step?.at.startsWith('wire:') ? step.at.slice(5) : undefined);
    if (!step) { steps = []; return; }
    text.textContent = step.text[lang];
    button.textContent = index < steps.length - 1 ? t.more : t.gotIt;
    const [kind, what] = step.at.split(':');
    marked = kind === 'neuron' ? root.querySelector(`[data-neuron="${what}"]`) : kind === 'lab' ? root.querySelector(`[data-coach="${what}"]`) : kind === 'threshold' ? root.querySelector(`[data-threshold="${what}"]`) : null;
    marked?.classList.add('spot');
    place();
  }
  const next = () => { index++; show(); };
  button.addEventListener('click', next);
  // Using a training control is the best sign that its bubble has been understood
  const used = (e: Event) => {
    const [kind, what] = steps[index]?.at.split(':') ?? [];
    if (kind !== 'lab') return;
    const box = root.querySelector(`[data-does="${what}"]`) ?? root.querySelector(`[data-coach="${what}"]`), control = (e.target as Element).closest('button, input');
    if (control && box?.contains(control)) next();
  };
  root.addEventListener('click', (e) => { if (!(e.target as Element).closest('input')) used(e); });
  root.addEventListener('change', used);
  onFrame(() => { if (!bubble.hidden) place(); });

  return {
    /** Is a bubble on the screen? */
    busy: () => !bubble.hidden,
    start(list: Coach[]) { steps = list; index = 0; show(); },
    stop() { if (steps.length) { steps = []; show(); } },
    /** The player has just done what the pointer shows. */
    did(kind: Demo['kind']) { if (steps[index]?.demo?.kind === kind) next(); },
  };
}
