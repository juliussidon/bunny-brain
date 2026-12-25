import './panel.css';
import { addWire, removeWire, setThreshold, setWeight, thresholdOf } from '../../sim/network';
import type { ActionId, Demo, HiddenId, Lang, Level, Network, NeuronId, Step, Wire } from '../../sim/types';
import { onFrame, reducedMotion, THINK } from '../clock';
import { NEURON_TEXT, UI_TEXT } from '../texts';
import { ICONS } from './icons';
import { createPulses, type PulsePath } from './pulses';

type Column = 'sense' | 'hidden' | 'action';
interface Neuron { id: NeuronId; column: Column; button: HTMLButtonElement; core: HTMLElement; sum: HTMLElement }
interface Point { x: number; y: number }
const ORDER: Column[] = ['sense', 'hidden', 'action'];
const SVG = 'http://www.w3.org/2000/svg';
const HELP = '#4d8dff', BLOCK = '#ff6b8a';
const VICTORY = 1500; // ms in which the connections that led to the win light up once more

export function createNetworkPanel(el: HTMLElement, { lang, onChange, onDid }: { lang: Lang; onChange(net: Network): void; onDid(kind: Demo['kind']): void }) {
  const t = UI_TEXT[lang], names = NEURON_TEXT[lang];
  el.innerHTML = `<canvas></canvas><svg class="wires"></svg><div class="cols"></div>
    <div class="wire-menu" role="group" aria-label="${t.connection}" hidden>
      <button type="button" data-sign></button>
      <span class="strength" role="group" aria-label="${t.strength}">${[1, 2, 3].map((n) => `<button type="button" data-strength="${n}" aria-label="${t.strength} ${n}"><i style="height:${n * 2 + 1}px"></i></button>`).join('')}</span>
      <button type="button" class="remove" aria-label="${t.remove}">✕</button>
    </div><p class="hint"></p><svg class="pointer" viewBox="0 0 24 24" aria-hidden="true" hidden><path d="M4 2.500 20 11l-7 2.200L9.500 20z"/></svg>`;
  const svg = el.querySelector<SVGSVGElement>('.wires')!;
  const cols = el.querySelector<HTMLElement>('.cols')!;
  const menu = el.querySelector<HTMLElement>('.wire-menu')!;
  const signButton = menu.querySelector<HTMLButtonElement>('[data-sign]')!;
  const strength = menu.querySelector<HTMLElement>('.strength')!;
  const hint = el.querySelector<HTMLElement>('.hint')!;
  const pointer = el.querySelector<SVGSVGElement>('.pointer')!;
  const pulses = createPulses(el.querySelector('canvas')!, reducedMotion());

  let level: Level | null = null;
  let net: Network = { wires: [] };
  let neurons: Neuron[] = [];
  let paths = new Map<string, { wire: Wire; group: SVGGElement; line: SVGPathElement }>();
  let locked = false;
  let picked: Neuron | null = null;           // first neuron of a tap-tap connection
  let selected: string | null = null;         // wire with the open menu
  let drag: { from: Neuron; before: Neuron | null; x: number; y: number; moved: boolean } | null = null;
  let skipClick = false;
  let shown: { step: Step; duration: number; time: number; stage: number } | null = null;

  const used = new Set<string>();             // connections that carried a signal since the start of this run
  let victory = Infinity;                     // ms since the win

  const preview = document.createElementNS(SVG, 'path');
  preview.setAttribute('class', 'preview');
  const key = (w: { from: string; to: string }) => `${w.from}>${w.to}`;
  const find = (id: NeuronId) => neurons.find((n) => n.id === id)!;
  let demo: { demo: Demo; time: number; wire?: string } | null = null; // the animated pointer, until the player has done it
  const training = () => !!level?.lab;
  const can = (feature: 'blocking' | 'strength' | 'threshold' | 'sums') => !!level?.features?.includes(feature);
  /** Real terms appear once the idea behind them is familiar. */
  const nameOf = (id: NeuronId) => (id === 'always' && level && level.id > 5 ? `${names.always} (Bias)` : names[id]);
  const defaultHint = () => (training() ? '' : level?.fixed ? t.hintFixed : level?.features ? t.hintEdit : t.hint);

  // ---------- geometry ----------
  /** Where a wire touches a neuron: signals leave on the right and arrive on the left. */
  function anchor(n: Neuron, side: 'out' | 'in'): Point {
    const box = el.getBoundingClientRect(), c = n.core.getBoundingClientRect();
    const half = n.core.offsetWidth / 2; // not c.width: a firing neuron is drawn larger
    return { x: c.left + c.width / 2 + (side === 'out' ? half : -half) - box.left, y: c.top + c.height / 2 - box.top };
  }
  const curve = (a: Point, b: Point) => {
    const bend = (b.x - a.x) * 0.45;
    return `M${a.x},${a.y} C${a.x + bend},${a.y} ${b.x - bend},${b.y} ${b.x},${b.y}`;
  };
  function layout() {
    for (const { wire, group } of paths.values()) {
      const d = curve(anchor(find(wire.from), 'out'), anchor(find(wire.to), 'in'));
      for (const p of group.querySelectorAll('path')) p.setAttribute('d', d);
      const label = group.querySelector('text');
      if (label) {
        const p = group.querySelector('path')!, at = p.getPointAtLength(p.getTotalLength() * 0.42);
        label.setAttribute('x', String(at.x)); label.setAttribute('y', String(at.y - 9));
      }
    }
    placeMenu();
  }
  /** Neurons get as big as the fullest column allows. */
  function fitNeurons() {
    // Height one neuron needs per size; in-between neurons carry a threshold button as well
    const need: Record<string, [number, number]> = { l: [118, training() ? 118 : 156], m: [88, training() ? 88 : 122], s: [68, 78], row: [40, 70] };
    const extra = (c: Column) => (c === 'sense' && level?.senses.includes('always') ? 24 : 0); // gap above the always-on neuron
    const fits = ([plain, between]: [number, number]) => ORDER.every((c) => neurons.filter((n) => n.column === c).length * (c === 'hidden' ? between : plain) + extra(c) <= cols.clientHeight);
    el.dataset.size = Object.keys(need).find((size) => fits(need[size])) ?? 'xs';
  }
  function placeMenu() {
    const entry = selected && !locked ? paths.get(selected) : undefined;
    menu.hidden = !entry;
    if (!entry) return;
    const { weight } = entry.wire, size = Math.abs(weight);
    signButton.hidden = !can('blocking');
    menu.querySelector<HTMLElement>('.remove')!.hidden = !!level?.fixed;
    signButton.textContent = weight < 0 ? t.blocks : t.helps;
    signButton.classList.toggle('block', weight < 0);
    strength.hidden = !can('strength');
    for (const b of strength.querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.strength) === size));
    // Not in the middle: that is where wires cross
    const p = entry.line.getPointAtLength(entry.line.getTotalLength() * 0.36);
    const w = menu.offsetWidth / 2 + 6, h = menu.offsetHeight / 2 + 4;
    menu.style.left = `${Math.min(el.clientWidth - w, Math.max(w, p.x))}px`;
    menu.style.top = `${Math.min(el.clientHeight - h, Math.max(h, p.y))}px`;
  }

  // ---------- wires ----------
  function renderWires() {
    svg.replaceChildren(preview);
    paths = new Map();
    for (const wire of net.wires) {
      const group = document.createElementNS(SVG, 'g');
      const id = key(wire), size = Math.abs(wire.weight);
      group.setAttribute('class', `wire${wire.weight < 0 ? ' block' : ''}${id === selected ? ' selected' : ''}`);
      const width = training() ? Math.min(12, 1 + size * 1.4) : [3, 5.5, 9][size - 1];
      group.style.setProperty('--w', String(width));
      const add = (c: string, to: SVGGElement = group) => { const p = document.createElementNS(SVG, 'path'); p.setAttribute('class', c); to.append(p); return p; };
      add('glow');
      // Round like a light guide: many thin layers from the dark rim to the bright middle, so no step is visible
      const body = document.createElementNS(SVG, 'g'), layers = Math.max(3, Math.min(10, Math.round(width * 1.2)));
      body.setAttribute('class', 'body'); group.append(body);
      for (let i = 0; i < layers; i++) {
        const k = i / (layers - 1), p = add('layer', body), up = Math.min(1, k / 0.5), on = Math.max(0, (k - 0.5) / 0.5);
        p.style.strokeWidth = `${width * (1 - 0.86 * k)}px`;
        p.style.stroke = on ? `color-mix(in oklab, var(--heart) ${Math.round(on * 100)}%, var(--tone))` : `color-mix(in oklab, var(--tone) ${Math.round(up * 100)}%, var(--rim))`;
      }
      const line = body.firstChild as SVGPathElement, hit = add('hit');
      hit.dataset.wire = id;
      if (training()) {
        hit.remove();
        if (net.wires.length <= 3) {
          const label = document.createElementNS(SVG, 'text');
          label.textContent = number(wire.weight, 2); // one example only moves a weight by a few hundredths
          group.append(label);
        }
        svg.append(group);
        paths.set(id, { wire, group, line });
        continue;
      }
      hit.setAttribute('tabindex', '0');
      hit.setAttribute('role', 'button');
      const details = `${can('blocking') ? `, ${wire.weight < 0 ? t.blocks : t.helps}` : ''}${can('strength') ? `, ${t.strength} ${size}` : ''}`;
      hit.setAttribute('aria-label', `${t.connection}: ${names[wire.from]} → ${names[wire.to]}${details}`);
      hit.addEventListener('click', () => select(selected === id ? null : id));
      hit.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select(selected === id ? null : id);
          if (selected) menu.querySelector<HTMLElement>('button:not([hidden])')?.focus();
        }
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(wire); }
      });
      svg.append(group);
      paths.set(id, { wire, group, line });
    }
    layout();
  }
  function select(id: string | null) {
    if (locked) return;
    if (id) onDid('wire');
    selected = id;
    for (const [k, { group }] of paths) group.classList.toggle('selected', k === id);
    placeMenu();
  }
  function change(next: Network) {
    if (next === net) return;
    if (next.wires.length > net.wires.length) onDid('connect');
    net = next;
    renderWires();
    onChange(net);
  }
  function drop(wire: Wire) {
    if (locked || level?.fixed) return;
    selected = null;
    change(removeWire(net, wire.from, wire.to));
    find(wire.from).button.focus();
  }
  const current = () => (selected ? paths.get(selected)?.wire : undefined);
  const reweigh = (f: (weight: number) => number) => { const w = current(); if (w && !locked) change(setWeight(net, w.from, w.to, f(w.weight))); };
  signButton.addEventListener('click', () => reweigh((w) => -w));
  for (const b of strength.querySelectorAll('button')) b.addEventListener('click', () => reweigh((w) => Math.sign(w) * Number(b.dataset.strength)));
  menu.querySelector('.remove')!.addEventListener('click', () => { const w = current(); if (w) drop(w); });
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const id = selected;
    select(null);
    svg.querySelector<SVGElement>(`[data-wire="${id}"]`)?.focus();
  });
  el.addEventListener('click', (e) => { if (!(e.target as Element).closest('.wire-menu, .hit, .neuron')) select(null); });

  // ---------- connecting ----------
  function pick(n: Neuron | null) {
    picked = n;
    for (const other of neurons) {
      other.button.classList.toggle('picked', other === n);
      other.button.setAttribute('aria-pressed', String(other === n));
      other.button.classList.toggle('target', !!n && other.column !== n.column);
    }
  }
  function connect(a: Neuron, b: Neuron) {
    if (locked || a.column === b.column) return;
    const [from, to] = ORDER.indexOf(a.column) < ORDER.indexOf(b.column) ? [a, b] : [b, a];
    select(null);
    change(addWire(net, from.id as Wire['from'], to.id as Wire['to']));
  }
  function tap(n: Neuron) {
    if (!picked || picked.column === n.column) { pick(picked === n ? null : n); return; }
    const first = picked;
    pick(null);
    connect(first, n);
  }
  function createNeuron(id: NeuronId, column: Column): Neuron {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `neuron ${column}`;
    button.dataset.neuron = id;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', nameOf(id));
    if (id === 'always') button.classList.add('bias');
    button.innerHTML = `<span class="core">${ICONS[id]}<span class="sum"></span></span><span class="label">${nameOf(id)}</span>`;
    const n: Neuron = { id, column, button, core: button.querySelector('.core')!, sum: button.querySelector('.sum')! };
    button.addEventListener('pointerdown', (e) => {
      if (locked || level?.fixed || e.button !== 0) return;
      skipClick = false;
      drag = { from: n, before: picked, x: e.clientX, y: e.clientY, moved: false };
    });
    button.addEventListener('click', () => {
      if (locked || level?.fixed || skipClick) { skipClick = false; return; }
      tap(n);
    });
    return n;
  }
  let showThresholds: (() => void)[] = [];
  function createThreshold(id: HiddenId): HTMLElement {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'threshold'; b.dataset.threshold = id;
    b.disabled = !can('threshold');
    const show = () => { b.textContent = `${t.threshold} ${thresholdOf(net, id)}`; b.setAttribute('aria-label', `${names[id]}: ${b.textContent}`); };
    b.addEventListener('click', () => { if (locked) return; onDid('threshold'); change(setThreshold(net, id, (thresholdOf(net, id) + 1) % 3)); show(); });
    show();
    showThresholds.push(show);
    return b;
  }

  const move = (e: PointerEvent) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    if (!drag.moved) { drag.moved = true; pick(drag.from); select(null); }
    const box = el.getBoundingClientRect(), core = drag.from.core.getBoundingClientRect();
    const end = { x: e.clientX - box.left, y: e.clientY - box.top };
    const forward = drag.from.column === 'sense' || (drag.from.column === 'hidden' && e.clientX > core.left + core.width / 2);
    preview.setAttribute('d', forward ? curve(anchor(drag.from, 'out'), end) : curve(end, anchor(drag.from, 'in')));
  };
  const finish = (e: PointerEvent) => {
    if (!drag) return;
    const { from, before, moved } = drag;
    stopDrag();
    if (!moved) return;
    skipClick = true;
    setTimeout(() => { skipClick = false; }, 50);
    if (e.type === 'pointercancel') return;
    const id = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-neuron]')?.dataset.neuron;
    const to = neurons.find((n) => n.id === id);
    if (to === from) { pick(before); tap(from); } // a shaky tap, not a drag
    else if (to) connect(from, to);
  };
  function stopDrag() {
    if (drag?.moved) pick(null);
    drag = null;
    preview.removeAttribute('d');
  }
  addEventListener('pointermove', move);
  addEventListener('pointerup', finish);
  addEventListener('pointercancel', finish);

  // ---------- animated pointer ----------
  function endDemo() {
    if (!demo) return;
    demo = null;
    pointer.toggleAttribute('hidden', true);
    if (!drag) preview.removeAttribute('d');
  }
  /** One round: move there, press, let go, short break. */
  function drawDemo(dt: number) {
    if (!demo) return;
    demo.time += dt;
    const { demo: d } = demo, still = reducedMotion();
    const p = still ? 0.6 : (demo.time % 2800) / 2800;
    let at: Point | null = null, pressed = p > 0.35 && p < 0.75;
    if (d.kind === 'connect') {
      const a = anchor(find(d.from), 'out'), b = anchor(find(d.to), 'in');
      const k = Math.min(1, Math.max(0, (p - 0.15) / 0.55)), e = k * k * (3 - 2 * k);
      at = { x: a.x - 18 + (b.x + 36 - a.x) * e, y: a.y + (b.y - a.y) * e };
      pressed = p > 0.1 && p < 0.8;
      if (!drag) { if (pressed && k > 0.05) preview.setAttribute('d', curve(a, { x: at.x, y: at.y })); else preview.removeAttribute('d'); }
    } else if (d.kind === 'wire') {
      const entry = (demo.wire && paths.get(demo.wire)) || [...paths.values()][paths.size - 1];
      if (entry) at = entry.line.getPointAtLength(entry.line.getTotalLength() * 0.5);
    } else if (d.kind === 'threshold') {
      const button = cols.querySelector(`[data-threshold="${d.at}"]`);
      if (button) { const r = button.getBoundingClientRect(), box = el.getBoundingClientRect(); at = { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; }
    }
    pointer.toggleAttribute('hidden', !at || locked || !!selected || (p > 0.92 && !still));
    if (at) pointer.style.transform = `translate(${at.x - 5}px, ${at.y - 3}px) scale(${pressed ? 0.86 : 1})`;
    pointer.classList.toggle('pressed', pressed);
  }

  // ---------- running ----------
  const number = (v: number, digits = 0) => v.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: Math.max(1, digits) }).replace('-', '−');
  /** What arrives at a neuron, written out: "1 + 1 − 2 = 0". */
  function calculation(step: Step, id: NeuronId): string {
    const terms = net.wires.filter((w) => w.to === id).map((w) => signal(step, w.from) * w.weight).filter((v) => v !== 0);
    if (!terms.length) return '0';
    const sum = terms.map((v, i) => (i === 0 ? number(v) : `${v < 0 ? '−' : '+'} ${number(Math.abs(v))}`)).join(' ');
    return terms.length === 1 ? sum : `${sum} = ${number(terms.reduce((a, b) => a + b, 0))}`;
  }
  function clearLights() {
    flow = null;
    for (const n of neurons) { n.button.classList.remove('on', 'fired', 'won'); n.sum.textContent = ''; }
    for (const { group } of paths.values()) group.classList.remove('live', 'won');
    hint.textContent = defaultHint();
  }
  const isTie = ({ totals, action }: Step) => action !== null && Object.values(totals).filter((v) => v === totals[action]).length > 1;
  const signal = (step: Step, id: NeuronId) => step.senses[id as keyof Step['senses']] ?? step.hidden[id as HiddenId] ?? 0;
  const lightWires = (step: Step, column: Column) => {
    for (const { wire, group } of paths.values()) if (find(wire.from).column === column && signal(step, wire.from) > 0) { group.classList.add('live'); used.add(key(wire)); }
  };
  const stage = (id: NeuronId) => ORDER.indexOf(find(id).column) / 2;
  /** Light that has got `progress` of the way from the senses to the actions. */
  const pulse = (wire: Wire, line: SVGPathElement, progress: number): PulsePath[] => {
    const p = (progress - stage(wire.from)) / (stage(wire.to) - stage(wire.from));
    return p >= 0 && p <= 1 ? [{ path: line, color: wire.weight < 0 ? BLOCK : HELP, progress: p, size: Math.min(3, Math.abs(wire.weight)) }] : [];
  };

  /** Training: one example on its way through the network. `arrived` stays true while the same example is repeated. */
  let flow: { seen: string; on: Set<NeuronId>; fired: ActionId | null; duration: number; time: number; arrived: boolean } | null = null;

  const stopFrames = onFrame((dt) => {
    const live: PulsePath[] = [];
    if (flow && flow.time < flow.duration) {
      flow.time += dt;
      const progress = Math.min(1, flow.time / flow.duration);
      // Bigger weight, bigger light; a weight of zero lets nothing through
      if (progress < 1) for (const { wire, line } of paths.values()) if (flow.on.has(wire.from) && Math.abs(wire.weight) > 0.02) live.push(...pulse(wire, line, progress));
      if (progress >= 0.9 && !flow.arrived) { flow.arrived = true; if (flow.fired) find(flow.fired).button.classList.add('fired'); }
    }
    if (shown) {
      shown.time += dt;
      const { step, duration, time } = shown;
      const progress = Math.min(1, time / (duration * THINK));
      if (shown.stage === 0 && progress >= 0.5) {
        shown.stage = 1;
        for (const n of neurons) if (n.column === 'hidden' && signal(step, n.id) > 0) n.button.classList.add('on');
        if (can('sums')) for (const n of neurons) if (n.column === 'hidden') n.sum.textContent = calculation(step, n.id);
        lightWires(step, 'hidden');
      }
      if (shown.stage === 1 && progress >= 1) {
        shown.stage = 2;
        if (step.action) find(step.action).button.classList.add('fired');
        if (can('sums')) for (const n of neurons) if (n.column === 'action') n.sum.textContent = calculation(step, n.id);
        if (isTie(step)) hint.textContent = t.tie;
      }
      if (progress < 1) for (const { wire, line } of paths.values()) {
        if (signal(step, wire.from) > 0) live.push(...pulse(wire, line, progress));
      }
    }
    if (victory < VICTORY) {
      victory += dt;
      if (!training()) for (const { wire, line } of paths.values()) if (used.has(key(wire))) live.push(...pulse(wire, line, (victory % (VICTORY / 2)) / (VICTORY / 2.2)));
    }
    pulses.draw(dt, live);
    drawDemo(dt);
  });

  const refit = () => { pulses.resize(el.clientWidth, el.clientHeight); fitNeurons(); layout(); };
  const observer = new ResizeObserver(refit);
  observer.observe(el);
  document.fonts?.ready.then(layout);

  return {
    setLevel(next: Level, start: Network) {
      stopDrag();
      endDemo();
      showThresholds = [];
      level = next; net = start; selected = null; shown = null; picked = null; flow = null;
      const groups: [Column, string, NeuronId[]][] = [['sense', t.senses, level.senses], ['hidden', level.id > 13 ? t.hiddenLayer : t.between, level.hidden ?? []], ['action', t.actions, level.actions]];
      neurons = groups.flatMap(([column, , ids]) => ids.map((id) => createNeuron(id, column)));
      cols.replaceChildren(...groups.filter(([, , ids]) => ids.length).map(([column, title]) => {
        const col = document.createElement('div'), heading = document.createElement('h2');
        col.className = `col ${column}s`;
        heading.textContent = title;
        col.append(heading, ...neurons.filter((n) => n.column === column).map((n) => {
          if (n.id === 'always') {
            const box = document.createElement('div');
            box.className = 'constant';
            box.append(Object.assign(document.createElement('h3'), { textContent: t.constant }), n.button);
            return box;
          }
          if (column !== 'hidden' || training()) return n.button;
          const cell = document.createElement('div');
          cell.className = 'cell';
          cell.append(n.button, createThreshold(n.id as HiddenId));
          return cell;
        }));
        return col;
      }));
      fitNeurons();
      clearLights();
      renderWires();
    },
    /** Other connections in the same level: starting afresh, or taking that back. */
    setNetwork(next: Network) {
      stopDrag(); pick(null); selected = null;
      change(next);
      for (const show of showThresholds) show();
    },
    setLocked(value: boolean) {
      locked = value || training();
      el.classList.toggle('locked', value);
      if (value) { stopDrag(); pick(null); selected = null; for (const { group } of paths.values()) group.classList.remove('selected'); }
      placeMenu();
    },
    showStep(step: Step | null, duration: number) {
      clearLights();
      if (!step || step.t === 0) { used.clear(); victory = Infinity; }
      shown = step && { step, duration, time: 0, stage: 0 };
      if (!step) return;
      for (const n of neurons) if (n.column === 'sense' && signal(step, n.id) > 0) n.button.classList.add('on');
      lightWires(step, 'sense');
    },
    /** Solved: everything that took part lights up once more. */
    celebrate() {
      victory = 0;
      for (const [id, { wire, group }] of paths) if (training() || used.has(id)) {
        group.classList.add('won');
        for (const n of [wire.from, wire.to]) find(n).button.classList.add('won');
      }
    },
    /** Animated pointer for a new control; disappears once the player has used it. */
    showDemo(next: Demo | null, wire?: string) {
      endDemo();
      if (next) demo = { demo: next, time: 0, wire };
    },
    /** After the space around the network has changed. The observer misses it when the final size is the same as before. */
    refit,
    /** Where a wire is on the screen, for the bubble that explains it. */
    wireBox(id: string) {
      const entry = paths.get(id);
      if (!entry) return null;
      const p = entry.line.getPointAtLength(entry.line.getTotalLength() * 0.5), box = el.getBoundingClientRect();
      const x = p.x + box.left, y = p.y + box.top;
      return { left: x - 8, right: x + 8, top: y - 8, bottom: y + 8 };
    },
    /** Training: new weights, and what the network currently sees and says. */
    showLearning(next: Network, texts: Partial<Record<NeuronId, string>>, fired: ActionId | null, duration = 650) {
      net = next;
      renderWires();
      const on = new Set(neurons.filter((n) => n.id in texts && (n.column === 'sense' || (n.column === 'hidden' && !texts[n.id]!.startsWith('−')))).map((n) => n.id));
      const seen = neurons.filter((n) => n.column === 'sense' && n.id in texts).map((n) => n.id + texts[n.id]).join();
      // While it learns, this is called many times for one example: let the light arrive before the next one sets off
      if (!on.size || reducedMotion()) flow = null;
      else if (flow?.seen !== seen || flow.time >= flow.duration) flow = { seen, on, fired, duration, time: 0, arrived: flow?.seen === seen && flow.arrived };
      else Object.assign(flow, { on, fired });
      for (const { wire, group } of paths.values()) group.classList.toggle('live', on.has(wire.from));
      for (const n of neurons) {
        n.sum.textContent = texts[n.id] ?? '';
        n.button.classList.toggle('on', on.has(n.id));
        n.button.classList.toggle('fired', n.id === fired && (!flow || flow.arrived));
      }
    },
    destroy() {
      stopFrames();
      observer.disconnect();
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', finish);
      removeEventListener('pointercancel', finish);
      el.replaceChildren();
    },
  };
}
