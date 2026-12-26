// Training levels: the player decides something, the network really learns from it, and a test shows the result.
// What can be decided depends on the level (`lab`); examples and learning are in train/labs.ts.
import { foxVerdict, keyVerdict } from './verdict';
import './trainer.css';
import { runLevel } from '../../sim/run';
import type { Lab, Lang, Level, Network, NeuronId, SenseId, Step } from '../../sim/types';
import { FOREIGN, pathOf, PICK_ROUTES, ROUTES } from '../../train/routes';
import {
  berries, BLANK, bushOf, BUSHES, DIAL, DIAL_STEPS, FIT, FOX_TRIES, HEARTS, HIDDEN, HIDDEN_EXAMPLES, hiddenStart, hiddenStep, MAX_FLAGS, needed, POOL, practise, REWARDS, RIVAL_SEED, SHOW_COUNT, TESTS, TRAY, WRONG_SIGNS,
  type Bush, type RewardLab,
} from '../../train/labs';
import { predict, seeded, type Shroom, type Weights } from '../../train/learn';
import { forward, type Mlp } from '../../train/mlp';
import { asNetwork, attempt, learnFrom, newLearner, type Episode, type Learner, type Points } from '../../train/reward';
import { onFrame } from '../clock';
import { ICONS } from '../network/icons';
import type { createNetworkPanel } from '../network/panel';
import { NEURON_TEXT, UI_TEXT } from '../texts';
import type { createWorld } from '../world/scene';
import { berryPicture, drawBerry, drawShroom, picture } from './picture';

export type Phase = 'idle' | 'training' | 'testing';
interface Options {
  lang: Lang;
  panel: ReturnType<typeof createNetworkPanel>;
  world: ReturnType<typeof createWorld>;
  say(...lines: { text: string; bold?: string; kind?: 'win' | 'fail' | 'fine' }[]): void;
  onPhase(phase: Phase): void;
  onWin(note: string): void;
  /** The player changed something, so the last message no longer fits. */
  onEdit(): void;
  /** The training has run to its end. */
  onLearned(): void;
}
type ShroomLab = Exclude<Lab, RewardLab>;
const W = 300, H = 100;   // drawing area of the curve
const TASTY = '#38e1d0', TOXIC = '#ff6b8a';
const CHECK: Record<Bush, Shroom[]> = { red: berries('red', 60, 12, 0.45), blue: berries('blue', 60, 12, 0.4) }; // new berries, only for the error shown
const FIT_MS = 1100;      // how long the player watches the network learn a few examples
const NEURON_OF = { bias: 'always', red: 'red', size: 'size' } as const satisfies Record<keyof Weights, SenseId>;
/** What the letters of a path mean for the rabbit. */
const ROUTE_SIGNS: Partial<Record<string, SenseId>> = { R: 'rockAhead', P: 'puddleAhead', l: 'gapLeft', r: 'gapRight' };
/** Has a "Train" button. In the other training levels the rabbit learns straight away. */
export const canTrain = (lab: Lab) => lab === 'hidden' || lab in REWARDS;

export function createTrainer(el: HTMLElement, { lang, panel, world, say, onPhase, onWin, onEdit, onLearned }: Options) {
  const t = UI_TEXT[lang], names = NEURON_TEXT[lang];
  const percent = (v: number) => `${Math.round(v * 100)}${lang === 'de' ? '\u00a0' : ''}%`;
  const number = (v: number, digits = 1) => v.toLocaleString(lang, { maximumFractionDigits: digits }).replace(/^-0$/, '0').replace('-', '−');
  const fill = (text: string, values: Record<string, string | number>) => Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), text);

  let level: Level, kind: Lab = 'dials';
  let isOpen = false, phase: Phase = 'idle';
  let token = 0;              // changes whenever something running has to stop
  let due = 0;                // steps owed to the clock
  let tests = 0, tries = 0;
  let tested = false, turned = false; // tested since the last change? a sign turned?
  // what is learned
  let weights: Weights = BLANK, nets: Record<Bush, Mlp> = { red: hiddenStart(1), blue: hiddenStart(1) }, learner: Learner, rival: Learner, steps = 0;
  let series: { n: number; v: number; other: number }[] = [];
  let fitting: { list: Shroom[]; done: number } | null = null;
  // what the player decides
  let dialStep = 0, neurons: Record<Bush, number> = { red: 1, blue: 1 }, bush: Bush = 'red', points: Points = { carrot: 0, bump: 0, step: 0 }, flags: number[] = [], routes: number[] = [];
  let told = new Map<number, boolean>();   // mushroom in the pool → answer
  let watched: Shroom | null = null;       // the rabbit thinks aloud about this one while it learns
  let asked: number | null = null;         // the mushroom in front of the rabbit
  let signs: boolean[] = [];
  let latest: Episode | null = null, latestRival: Episode | null = null, arrived: boolean[] = [], arrivedRival: boolean[] = [], rand = seeded(1), rivalRand = seeded(RIVAL_SEED);

  let shownRows = '';         // the path that is currently built in the world

  let canvases: HTMLCanvasElement[] = [];
  const $$ = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
  const $ = (s: string) => el.querySelector<HTMLElement>(s);
  const setup = () => (kind in REWARDS ? REWARDS[kind as RewardLab] : null);

  /** 34: the same level on another path. */
  const stage = (features: string): Level => ({ ...level, rows: pathOf(features) });
  const practiceStage = (attempt: number) => (kind === 'abroad' ? stage(ROUTES[routes[attempt % routes.length]]) : level);
  let latestStage: Level;
  function showStage(next: Level) { const rows = next.rows.join(); if (rows !== shownRows) { shownRows = rows; world.setLevel(next); } }

  // ---------- the network as numbers ----------
  const chance = (s: Shroom) => (kind === 'hidden' ? forward(nets[bushOf(s)], s).p : predict(weights, s));
  const isRight = (s: Shroom) => chance(s) > 0.5 === s.tasty;
  const dialKeys = () => DIAL_STEPS.slice(0, dialStep + 1).map((d) => d.key);
  function network(): Network {
    if (setup()) return asNetwork(level, learner.policy);
    if (kind === 'dials') return { wires: dialKeys().map((k) => ({ from: NEURON_OF[k], to: 'eat' as const, weight: weights[k] })) };
    if (kind !== 'hidden') return { wires: [{ from: 'size', to: 'eat', weight: weights.size }, { from: 'red', to: 'eat', weight: weights.red }, { from: 'always', to: 'eat', weight: weights.bias }] };
    const net = nets[bush], ids = level.hidden!.slice(0, neurons[bush]), draw = (w: number) => w / 2; // these weights get large; only the thickness is shown
    return { wires: [
      ...ids.flatMap((to, i) => (['size', 'ripe', 'always'] as const).map((from, k) => ({ from, to, weight: draw(net.hidden[i][k]) }))),
      ...ids.map((from, i) => ({ from, to: 'eat' as const, weight: draw(net.out[i]) })), { from: 'always' as const, to: 'eat' as const, weight: draw(net.out[ids.length]) },
    ] };
  }
  /** What the network sees and says about one mushroom. */
  function showGuess(s: Shroom | null, aloud = true) {
    const guess = s ? chance(s) : 0;
    const texts: Partial<Record<NeuronId, string>> = s ? { size: number(s.size, 2), [kind === 'hidden' ? 'ripe' : 'red']: number(s.red, 2), always: '1', eat: percent(guess) } : {};
    if (s && kind === 'hidden') forward(nets[bushOf(s)], s).hidden.forEach((h, i) => { texts[level.hidden![i]] = number(h); });
    panel.showLearning(network(), texts, s && guess > 0.5 ? 'eat' : null);
    world.think(s && aloud ? fill(t.thought, { p: percent(guess) }) : null);
  }

  // ---------- map and curve ----------
  const shown = (): Shroom[] => (kind === 'show' ? examples() : kind === 'signs' ? POOL.map((s, i) => ({ ...s, tasty: signs[i] })) : []);
  /** 27 has one map for each bush. */
  const drawMap = () => { for (const c of canvases) drawOne(c, c.dataset.map as Bush | undefined); };
  function drawOne(canvas: HTMLCanvasElement, of?: Bush) {
    const w = canvas.clientWidth, h = canvas.clientHeight, ctx = canvas.getContext('2d')!;
    if (!w || !h) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cell = 4;
    for (let x = 0; x < w; x += cell) for (let y = 0; y < h; y += cell) {
      const p = chance({ size: (x + cell / 2) / w, red: 1 - (y + cell / 2) / h, tasty: true, blue: of === 'blue' });
      ctx.fillStyle = `rgba(56,225,208,${p > 0.5 ? 0.17 + 0.17 * p : 0.02 + 0.1 * p})`;
      ctx.fillRect(x, y, cell, cell);
    }
    const many = !!of, edge = many ? 9 : 15;
    const r = many ? 2 : 3;
    for (const s of of ? HIDDEN_EXAMPLES[of] : shown()) {
      let x = edge + s.size * (w - 2 * edge), y = edge + (1 - s.red) * (h - 2 * edge);
      if (many) drawBerry(ctx, s, x - 2, y, 0.42); else drawShroom(ctx, s, x - 4, y);
      x += many ? 6 : 9;
      ctx.beginPath();
      if (s.tasty) { ctx.fillStyle = TASTY; ctx.arc(x, y, r + 0.8, 0, 7); ctx.fill(); }
      else { ctx.strokeStyle = TOXIC; ctx.lineWidth = 2; ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); }
    }
  }
  const limit = () => setup()?.attempts ?? HIDDEN.steps;
  function drawCurve() {
    const line = el.querySelector('.line');
    if (!line || !series.length) return;
    const path = (pick: 'v' | 'other') => series.map((s, i) => `${i ? 'L' : 'M'}${((s.n / limit()) * W).toFixed(1)} ${(1 + (1 - s[pick]) * (H - 2)).toFixed(1)}`).join('');
    line.setAttribute('d', path('v'));
    el.querySelector('.line-rival')?.setAttribute('d', path('other'));
    const { n, v } = series[series.length - 1];
    $('[data-curve]')!.textContent = fill(t.arrivalsAfter, { e: percent(v), n });
  }
  /** How far off each net is with berries it has never seen. */
  function drawError() {
    if (kind !== 'hidden') return;
    for (const b of BUSHES) $(`[data-error="${b}"]`)!.textContent = percent(CHECK[b].reduce((sum, s) => sum + Math.abs((s.tasty ? 1 : 0) - chance(s)), 0) / CHECK[b].length);
    $('[data-curve]')!.textContent = fill(t.practised, { n: number(steps) });
  }
  function draw(s: Shroom | null = null, aloud = true) { showGuess(s, aloud); drawMap(); drawCurve(); drawError(); }

  // ---------- the player's controls ----------
  const pressed = (selector: string, on: (b: HTMLElement) => boolean) => { for (const b of $$(selector)) b.setAttribute('aria-pressed', String(on(b))); };
  const describe = (s: Shroom) => fill(t.trayShow, { size: t.sizes[Math.round(s.size * 2)], red: t.reds[Math.min(3, Math.floor(s.red * 4))] });
  const dialName = (k: keyof Weights) => (k === 'bias' ? t.mood : t.dialNames[k]);
  function build() {
    const reward = setup(), shroomLab = !reward;
    const berries = kind === 'hidden', draw = berries ? berryPicture : picture, usual = berries ? 0.5 : 0.25;
    const scale = (key: 'red' | 'size') => { const name = names[berries && key === 'red' ? 'ripe' : key]; return `<span aria-label="${fill(t.scale, { name })}">${name}: 0 ${draw(key === 'red' ? { size: 0.6, red: 0 } : { size: 0, red: usual })} … ${berries && key === 'red' ? draw({ size: 0.6, red: 0.5 }) + draw({ size: 0.6, red: 0.5, blue: true }) + ' … ' : ''}1 ${draw(key === 'red' ? { size: 0.6, red: 1 } : { size: 1, red: usual })}</span>`; };
    const rule = shroomLab ? `<div class="rule" data-coach="rule"><p><b>${t.rule}:</b> ${t.rules[berries ? 'berries' : 'mushrooms']}</p><p class="scale">${scale('red')}${scale('size')}</p></div>` : '';
    const tray = (sign: boolean) => `<div class="tray" role="group" aria-label="${t.tray}" data-coach="tray">${TRAY.map((i) => `<button type="button" data-shroom="${i}">${picture(POOL[i])}<i></i>${sign ? '<span></span>' : ''}</button>`).join('')}</div>`;
    const dial = (k: keyof Weights) => `<label data-dial-row="${k}"><span>${dialName(k)}</span><output></output><input type="range" data-dial="${k}" min="${-DIAL[k]}" max="${DIAL[k]}" step="${DIAL.step}"><small><span>${k === 'bias' ? t.wary : t.dislikes}</span><span>${k === 'bias' ? t.hungry : t.likes}</span></small></label>`;
    const tools: Record<Lab, string> = {
      dials: `<p class="dial-step"><b data-dial-title></b> <span data-dial-text></span></p><div class="dials" data-coach="dials">${DIAL_STEPS.map((d) => dial(d.key)).join('')}</div><p class="calc" data-calc></p>`,
      show: `${tray(false)}<div class="tools answers" role="group" aria-label="${t.answers}" data-coach="answers" data-does="tray"><button type="button" data-answer="1"><i class="dot"></i>${t.sayTasty}</button><button type="button" data-answer="0"><i class="cross"></i>${t.sayToxic}</button></div>`,
      signs: tray(true),
      hidden: `<div class="bushes" data-coach="neurons"><p data-budget></p>${BUSHES.map((b) => `<div class="tools" role="group" aria-label="${t.bush[b]}: ${t.neurons}" data-bush="${b}">${berryPicture({ size: 0.6, red: 0.5, blue: b === 'blue' })}<span>${t.bush[b]}</span>${Array.from({ length: HIDDEN.max }, (_, i) => `<button type="button" data-count="${i + 1}" data-of="${b}">${i + 1}</button>`).join('')}</div>`).join('')}</div>`,
      reward: '', clover: '', fox: '', race: '', key: '',
      abroad: `<div class="routes" data-coach="routes"><p><span data-routes></span> · ${t.routesNote}</p><div role="group">${ROUTES.map((route, i) => {
        const on = [...route].flatMap((c) => ROUTE_SIGNS[c] ?? []);
        return `<button type="button" data-route="${i}" aria-label="${fill(t.route, { n: i + 1 })}: ${on.map((s) => names[s]).join(', ')}"><b>${i + 1}</b>${on.map((s) => ICONS[s]).join('')}</button>`;
      }).join('')}</div></div>`,
      school: `<div class="path" data-coach="flags"><p><span data-flags></span> · ${t.flagsNote}</p><div role="group">${[...level.rows[0]].map((tile, x) => {
        const icon = ({ R: 'rockAhead', P: 'puddleAhead', C: 'crateAhead', S: 'streamAhead' } as const)[tile as 'R'];
        return REWARDS.school.flags!.includes(x) ? `<button type="button" data-flag="${x}" aria-label="${fill(t.flagAt, { n: x })}">${icon ? ICONS[icon] : ''}<b>${x}</b></button>` : `<span>${icon ? ICONS[icon] : ''}</span>`;
      }).join('')}</div></div>`,
    };
    const given = reward ? Object.entries(reward.choices) as [keyof Points, number[]][] : [];
    const gives = (k: keyof Points) => (k === 'bump' && (t.bumps as Partial<Record<Lab, string>>)[kind]) || t.gives[k];
    const table = given.length ? `<div class="points" data-coach="points">${given.map(([k, values]) => `<div role="group" aria-label="${gives(k)}"><span>${gives(k)}</span>${values.map((v) => `<button type="button" data-points="${k}" data-value="${v}">${v > 0 ? '+' : ''}${number(v)}</button>`).join('')}</div>`).join('')}</div>` : '';
    el.dataset.kind = kind;
    el.innerHTML = `${rule}${tools[kind]}${table}
      ${berries ? `${BUSHES.map((b) => `<figure class="map" data-map-of="${b}"${b === 'red' ? ' data-coach="map"' : ''}><figcaption>${t.bush[b]} · ${t.error} <b data-error="${b}"></b></figcaption>
        <div class="plot"><canvas role="img" data-map="${b}" aria-label="${t.bush[b]}. ${t.berryMapAlt}"></canvas><span class="x">${t.big}</span><span class="y">${t.riper}</span></div></figure>`).join('')}
        <p class="legend wide"><span><i class="dot"></i>${t.tasty}</span><span><i class="cross"></i>${t.toxic}</span><span data-curve></span></p>` : ''}
      ${shroomLab && kind !== 'dials' && !berries ? `<figure class="map" data-coach="map"><figcaption>${t.map}</figcaption>
        <div class="plot"><canvas role="img" aria-label="${t.mapAlt}"></canvas><span class="x">${t.big}</span><span class="y">${t.redder}</span></div>
        <p class="legend"><span><i class="dot"></i>${t.tasty}</span><span><i class="cross"></i>${t.toxic}</span></p></figure>` : ''}
      ${reward ? `<figure class="curve" data-coach="curve"><figcaption>${t.arrivals}</figcaption>
        <div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="M0 ${H / 2}H${W}"/><path class="base" d="M0 ${H - 0.5}H${W}"/>${kind === 'race' ? '<path class="line-rival"/>' : ''}<path class="line"/></svg><span class="top">100 %</span></div>
        <p class="legend"><span data-curve></span></p></figure>` : ''}${kind === 'race' || kind === 'fox' ? `<p class="rival">${kind === 'race' ? t.rival : t.foxNote}</p>` : ''}`;
    canvases = [...el.querySelectorAll('canvas')];
    for (const c of canvases) sizes.observe(c);
    for (const input of el.querySelectorAll<HTMLInputElement>('[data-dial]')) {
      input.addEventListener('input', () => {
        const key = input.dataset.dial as keyof Weights;
        if (phase === 'testing') { input.value = String(weights[key]); return; }
        weights = { ...weights, [key]: Number(input.value) };
        leaveTest(); onEdit(); showDials();
      });
      input.addEventListener('change', dialDone); // only once the player lets go
    }
    for (const b of $$('[data-answer]')) b.addEventListener('click', () => void answer(b.dataset.answer === '1'));
    for (const b of $$('[data-shroom]')) b.addEventListener('click', () => { if (phase !== 'testing') (kind === 'show' ? choose : turnSign)(Number(b.dataset.shroom)); });
    for (const b of $$('[data-count]')) b.addEventListener('click', () => { 
      if (phase === 'testing') return;
      const of = b.dataset.of as Bush, n = Number(b.dataset.count), free = HIDDEN.budget - neurons[of === 'red' ? 'blue' : 'red'];
      if (n > free) { say({ text: fill(t.budgetFull, { all: HIDDEN.budget, n: free }) }); return; }
      neurons = { ...neurons, [of]: n }; bush = of;
      reset(); onEdit();
    });
    for (const b of $$('[data-points]')) b.addEventListener('click', () => {
      if (phase === 'testing') return;
      points = { ...points, [b.dataset.points!]: Number(b.dataset.value) };
      reset(); onEdit(); // other points, other rabbit: it starts from scratch
    });
    for (const b of $$('[data-route]')) b.addEventListener('click', () => {
      if (phase === 'testing') return;
      const i = Number(b.dataset.route);
      if (!routes.includes(i) && routes.length === PICK_ROUTES) { say({ text: t.routesFull }); return; }
      routes = routes.includes(i) ? routes.filter((r) => r !== i) : [...routes, i].sort();
      reset(); onEdit();
      showStage(stage(ROUTES[routes.includes(i) ? i : routes[0] ?? i])); // look at the path just chosen
    });
    for (const b of $$('[data-flag]')) b.addEventListener('click', () => {
      if (phase === 'testing') return;
      const x = Number(b.dataset.flag);
      if (!flags.includes(x) && flags.length === MAX_FLAGS) { say({ text: t.flagsFull }); return; }
      flags = flags.includes(x) ? flags.filter((f) => f !== x) : [...flags, x];
      reset(); onEdit();
    });
  }
  function showControls() {
    pressed('[data-count]', (b) => Number(b.dataset.count) === neurons[b.dataset.of as Bush]);
    if (kind === 'hidden') $('[data-budget]')!.textContent = fill(t.budget, { n: neurons.red + neurons.blue, all: HIDDEN.budget });
    pressed('[data-points]', (b) => (points[b.dataset.points as keyof Points] ?? 0) === Number(b.dataset.value));
    pressed('[data-flag]', (b) => flags.includes(Number(b.dataset.flag)));
    pressed('[data-route]', (b) => routes.includes(Number(b.dataset.route)));
    if (kind === 'abroad') $('[data-routes]')!.textContent = fill(t.routes, { n: routes.length });
    if (kind === 'school') { $('[data-flags]')!.textContent = fill(t.flags, { n: flags.length }); world.setFlags(flags); }
    for (const b of $$('[data-shroom]')) {
      const i = Number(b.dataset.shroom), label = kind === 'signs' ? signs[i] : told.get(i);
      b.setAttribute('aria-pressed', String(i === asked || told.has(i)));
      b.classList.toggle('asked', i === asked);
      b.querySelector('i')!.className = label === undefined ? '' : label ? 'dot' : 'cross';
      const word = label === undefined ? '' : label ? t.tasty : t.toxic, sign = b.querySelector('span');
      if (sign) sign.textContent = word;
      b.setAttribute('aria-label', `${describe(POOL[i])}${word ? `: ${word}` : ''}`);
    }
  }

  // ---------- 24: one slider after the other ----------
  const showHearts = (left: number | null) => world.hearts(left, left === null ? '' : fill(t.hearts, { n: left }));
  const dialList = () => DIAL_STEPS[dialStep].list;
  function showDials() {
    const list = dialList(), right = list.map(isRight), keys = dialKeys();
    world.showTest(list); world.judge(right); showHearts(dialStep === DIAL_STEPS.length - 1 ? HEARTS : null);
    for (const row of $$('[data-dial-row]')) {
      const k = row.dataset.dialRow as keyof Weights, input = row.querySelector('input')!;
      row.hidden = !keys.includes(k);
      input.value = String(weights[k]);
      row.querySelector('output')!.textContent = number(weights[k]);
    }
    $('[data-dial-title]')!.textContent = `${fill(t.dialStep, { n: dialStep + 1 })} · ${fill(t.dialsRight, { n: right.filter(Boolean).length, all: list.length })}.`;
    $('[data-dial-text]')!.textContent = t.dialSteps[dialStep];
    // The sum for one mushroom, preferably one it still gets wrong
    const s = list[Math.max(0, right.indexOf(false))], total = keys.reduce((sum, k) => sum + weights[k] * (k === 'bias' ? 1 : s[k]), 0);
    const terms = keys.map((k) => (k === 'bias' ? number(weights.bias) : `${number(s[k], 2)} × ${weights[k] < 0 ? `(${number(weights[k])})` : number(weights[k])}`)).join(' + ');
    $('[data-calc]')!.innerHTML = `${picture(s)}<span>${terms}${keys.length > 1 ? ` = <b>${number(total, 2)}</b>` : ''}. ${total > 0 ? t.calcEats : t.calcLeaves}</span>`;
    panel.showLearning(network(), Object.fromEntries(keys.map((k) => [NEURON_OF[k], k === 'bias' ? '1' : number(s[k], 2)])), total > 0 ? 'eat' : null);
    world.think(null);
  }
  function dialDone() {
    const right = dialList().filter(isRight).length, last = dialStep === DIAL_STEPS.length - 1;
    if (phase === 'testing' || right < (last ? needed('dials') : dialList().length)) return;
    if (last) { say({ bold: fill(t.dialsRight, { n: right, all: dialList().length }) + '.', kind: 'win', text: t.dialsReady }); return; }
    dialStep++;
    showSenses(); showDials();
    say({ bold: fill(t.dialDone, { n: dialStep }), kind: 'win', text: fill(t.dialNext, { name: dialName(DIAL_STEPS[dialStep].key) }) });
    panel.refit();
  }
  /** Only the inputs that already have a slider. */
  const showSenses = () => panel.setLevel({ ...level, senses: level.senses.filter((s) => dialKeys().some((k) => NEURON_OF[k] === s)) }, network());

  // ---------- 25 and 26: the player's examples ----------
  /** In the order of the pool, so the order of tapping does not matter. */
  const examples = () => [...told].sort(([a], [b]) => a - b).map(([i, tasty]) => ({ ...POOL[i], tasty }));
  /** Learns the current examples from scratch while the player watches the map. */
  function refit() { weights = BLANK; fitting = { list: kind === 'signs' ? shown() : examples(), done: 0 }; }
  function fitUntil(end: number) {
    if (!fitting) return;
    weights = practise(fitting.list, weights, fitting.done, end);
    fitting.done = end;
    if (end >= FIT.steps) fitting = null;
  }
  function choose(i: number) {
    token++;
    watched = null;
    leaveTest();
    if (told.has(i)) { told.delete(i); asked = null; world.setClose(false); refit(); say({ text: t.showRemoved }); }
    else if (told.size === SHOW_COUNT) say({ text: t.showFull });
    else { asked = i; world.setClose(true); world.showExample(POOL[i]); say({ text: t.showAsk }); }
    showControls(); draw(asked === null ? null : POOL[asked]);
  }
  async function answer(tasty: boolean) {
    if (phase !== 'idle') return;
    if (asked === null) { say({ text: told.size === SHOW_COUNT ? t.showReady : t.showPick }); return; }
    const mine = ++token, left = SHOW_COUNT - told.size - 1;
    watched = POOL[asked];
    told.set(asked, tasty); asked = null;
    refit(); showControls();
    world.react(tasty ? 'munch' : 'refuse');
    say({ text: left === 0 ? t.showReady : left === 1 ? t.showLast : fill(t.showTold, { n: left }) });
    await new Promise((r) => setTimeout(r, FIT_MS));
    if (mine !== token) return;
    watched = null;
    world.reset(); world.setClose(false);
    showGuess(null);
  }
  function turnSign(i: number) {
    leaveTest(); turned = true;
    watched = POOL[i]; world.setClose(true); world.showExample(watched);
    signs = signs.map((s, k) => (k === i ? !s : s));
    refit(); showControls(); draw(watched);
    say({ text: t.signTurned });
  }

  // ---------- flow ----------
  function setPhase(next: Phase) {
    phase = next;
    for (const c of $$('button, input')) { if (next === 'testing') c.setAttribute('aria-disabled', 'true'); else c.removeAttribute('aria-disabled'); }
    onPhase(next);
  }
  /** 27: puts the net of this bush on the screen. */
  function showBush(of: Bush) {
    bush = of;
    panel.setLevel({ ...level, hidden: level.hidden!.slice(0, neurons[of]) }, network());
    for (const row of $$('[data-bush], [data-map-of]')) row.classList.toggle('shown', (row.dataset.bush ?? row.dataset.mapOf) === of);
  }
  const early = () => canTrain(kind) && steps < limit();
  const tooEarly = () => fill(t.tooEarly, { n: steps, all: limit() });
  /** Nothing the player can give points for has any. */
  const noPoints = () => { const all = Object.keys(setup()?.choices ?? {}); return all.length > 0 && all.every((k) => !points[k as keyof Points]); };
  /** Ticks, crosses and the happy rabbit of a finished test go away as soon as the player changes something. */
  function leaveTest() { tested = false; world.reset(); setPhase('idle'); }
  function stop() { token++; leaveTest(); draw(); }
  function reset() {
    token++;
    due = 0; steps = 0; fitting = null; asked = null; watched = null; latest = latestRival = null; arrived = []; arrivedRival = [];
    weights = BLANK; series = [];
    leaveTest(); world.setClose(false);
    if (kind === 'dials') { dialStep = 0; showSenses(); showDials(); return; }
    if (kind === 'hidden') { nets = { red: hiddenStart(neurons.red), blue: hiddenStart(neurons.blue) }; showBush(bush); }
    if (kind === 'signs') refit();
    if (setup()) { learner = newLearner(level); rival = newLearner(level); series.push({ n: 0, v: 0, other: 0 }); }
    draw(); showControls();
  }

  // ---------- learning over time ----------
  const share = (list: boolean[]) => { const last = list.slice(-20); return last.filter(Boolean).length / last.length; };
  /** One real learning step. */
  function learnOne() {
    const reward = setup();
    if (!reward) { nets = { red: hiddenStep('red', nets.red, steps), blue: hiddenStep('blue', nets.blue, steps) }; steps++; return; }
    latestStage = practiceStage(steps);
    latest = attempt(latestStage, learner.policy, points, rand, { flags, maxSteps: reward.maxSteps });
    learner = learnFrom(level, learner, latest, reward.rate);
    arrived.push(latest.won);
    if (reward.rival) {
      latestRival = attempt(level, rival.policy, reward.rival, rivalRand);
      rival = learnFrom(level, rival, latestRival, reward.rate);
      arrivedRival.push(latestRival.won);
    }
    series.push({ n: ++steps, v: share(arrived), other: reward.rival ? share(arrivedRival) : 0 });
  }
  /** Steps per second: slow enough to follow at first, then faster. */
  const pace = () => (setup() ? 2 + steps * 0.16 : 60 + steps * 0.4);
  onFrame((dt) => {
    if (!isOpen) return;
    if (fitting) { fitUntil(Math.min(FIT.steps, fitting.done + Math.max(1, Math.round((dt / FIT_MS) * FIT.steps)))); drawMap(); showGuess(watched); if (!fitting && kind === 'signs' && watched) world.react(chance(watched) > 0.5 ? 'munch' : 'refuse'); }
    if (phase !== 'training') return;
    due += (dt / 1000) * pace();
    if (due < 1) return;
    for (; due >= 1 && steps < limit(); due--) learnOne();
    // It learns from hundreds of berries a second; the network shows one of them at a time, so its signals can be followed
    if (setup()) drawCurve(); else draw(HIDDEN_EXAMPLES[bush][Math.floor(performance.now() / 1100) % HIDDEN_EXAMPLES[bush].length], false);
    if (steps < limit()) return;
    stop(); onLearned();
    say({ text: setup() ? fill(t.rewardDone, { n: steps }) : t.hiddenDone });
  });
  const lights = (step: Step) => panel.showLearning(network(), Object.fromEntries(level.senses.filter((s) => step.senses[s]).map((s) => [s, ''])), step.action, 260);
  /** Shows some of the attempts in the world while the others go on in the background. */
  async function playAttempts(mine: number) {
    while (mine === token) {
      if (!latest) learnOne();
      const own = latest!.steps.slice(0, 14), other = latestRival?.steps.slice(0, 12) ?? [];
      showStage(latestStage);
      for (let i = 0; i < Math.max(own.length, other.length); i++) {
        if (own[i]) lights(own[i]);
        await world.playStep(own[i] ?? null, 300, other[i] ?? null);
        if (mine !== token) return;
      }
      await new Promise((r) => setTimeout(r, 200));
      if (mine !== token) return;
      world.reset();
    }
  }
  const sizes = new ResizeObserver(() => { if (isOpen) drawMap(); });

  // ---------- test ----------
  function whyFailed(list: Shroom[]): string {
    if (early()) return tooEarly();
    if (kind === 'dials') return t.dialsFail;
    if (kind === 'signs') return t.signsFail;
    if (kind === 'hidden') { const wrong = BUSHES.filter((b) => !list.filter((s) => bushOf(s) === b).every(isRight)); return wrong.length > 1 ? t.bothFail : fill(t.bushFail, { bush: t.bushAt[wrong[0]] }); }
    const own = examples();
    return [...told].some(([i, tasty]) => POOL[i].tasty !== tasty) ? t.showWrong : own.every((s) => s.tasty === own[0].tasty) ? t.showOneSided : t.showFail;
  }
  async function testShrooms() {
    const mine = ++token, list = TESTS[kind as ShroomLab][tests++ % 3];
    fitUntil(FIT.steps); asked = null; watched = null;
    setPhase('testing');
    world.reset(); world.setClose(false); world.showTest(list);
    drawMap(); showControls();
    let right = 0;
    const walk = (x: number, event: Step['event']): Step => ({ t: 0, x, toX: x + 1, lane: 0, toLane: 0, y: 0, toY: 0, senses: {}, hidden: {}, totals: {}, action: 'walk', event });
    const count = (n: number) => say({ text: fill(kind === 'hidden' ? t.testingBerries : t.testing, { right, n }) });
    count(0);
    for (let i = 0; i < list.length; i++) {
      if (kind === 'hidden' && bush !== bushOf(list[i])) showBush(bushOf(list[i]));
      showGuess(null);
      await world.playStep(walk(i, 'moved'), 700);
      if (mine !== token) return;
      showGuess(list[i]);
      const ok = isRight(list[i]);
      await world.taste(i, chance(list[i]) > 0.5, ok, 700);
      if (mine !== token) return;
      if (ok) right++;
      count(i + 1);
      if (kind === 'dials') {
        const left = HEARTS - (i + 1 - right);
        showHearts(left);
        if (!ok && left) world.play('heart'); // the last one ends the test, which has its own sound
        if (!left) { showGuess(null); world.react('refuse'); setPhase('idle'); say({ bold: t.heartsGone, kind: 'fail', text: t.dialsFail }); return; }
      }
    }
    showGuess(null);
    if (right < needed(kind)) { setPhase('idle'); say({ bold: fill(t.testFailed, { right, need: needed(kind) }), kind: 'fail', text: whyFailed(list) }); return; }
    await world.playStep(walk(8, 'won'), 700);
    if (mine !== token) return;
    setPhase('idle');
    onWin(fill(kind === 'dials' ? t.testAlive : t.testWon, { right }));
  }
  /** Plays both lists side by side. False if something else has started meanwhile. */
  async function playPath(mine: number, own: Step[], other: Step[] = []): Promise<boolean> {
    for (let i = 0; i < Math.max(own.length, other.length); i++) {
      if (own[i]) { panel.showStep(own[i], 700); world.notice(own[i]); }
      await world.playStep(own[i] ?? null, 700, other[i] ?? null);
      if (mine !== token) return false;
    }
    panel.showStep(null, 0);
    return true;
  }
  /** No more trying around: the rabbit now always does what it has learned. */
  async function testPath() {
    const mine = ++token, there = kind === 'abroad' ? stage(FOREIGN[tests % FOREIGN.length]) : level, best = (l: Learner, p: Points) => attempt(there, l.policy, p, dice, { flags, greedy: true, maxSteps: 40 });
    const dice = seeded(900 + tests++); // only the fox needs luck
    const fail = (text: string) => { setPhase('idle'); say({ bold: t.failed, kind: 'fail', text: early() && !noPoints() ? tooEarly() : text }); };
    // Nothing learned: a run would only show the order of the actions, not a decision
    if (Object.values(learner.policy).every((v) => !v) && kind !== 'reward') { fail(kind === 'school' ? t.schoolNone : kind === 'key' && !noPoints() ? t.keyNone : t.rewardNone); return; }
    setPhase('testing');
    world.reset();
    showStage(there);
    say({ kind: 'fine', text: kind === 'abroad' ? t.abroadStart : t.running });

    if (kind === 'reward') {
      const result = runLevel(level, network());
      if (!await playPath(mine, result.steps)) return;
      if (result.won) { setPhase('idle'); onWin(fill(t.rewardWon, { n: steps })); return; }
      const crashed = ['bumped', 'fell', 'strained'].includes(result.reason ?? '');
      fail(!points.carrot && !points.bump && !points.step ? t.rewardNone : points.step > 0 && !crashed ? t.rewardDance : points.step < 0 && crashed ? t.rewardCrash : t.rewardOther);
      return;
    }
    let own = best(learner, points);
    const other = kind === 'race' ? best(rival, REWARDS.race.rival!) : null;
    // Going round in circles stops after one round; two more make it clear that this never ends
    const loop = own.circles && ['ate', 'grabbed'].includes(own.steps.at(-1)!.event) ? own.steps.slice(own.steps.at(-1)!.event === 'ate' ? -1 : -2) : [];
    if (!await playPath(mine, [...own.steps, ...loop, ...loop], other?.steps)) return;
    const caught = () => own.steps.at(-1)!.hit === 'fox';
    for (let n = 2; caught() && n <= FOX_TRIES; n++) {
      say({ bold: t.foxCaught, kind: 'fail', text: fill(t.foxAgain, { n }) });
      await new Promise((r) => setTimeout(r, 900));
      if (mine !== token) return;
      world.reset();
      own = best(learner, points);
      if (!await playPath(mine, own.steps)) return;
    }
    const length = own.steps.length, last = own.steps.at(-1)!;
    if (own.won && other?.won && other.steps.length <= length) { fail(fill(t.raceLost, { own: length, other: other.steps.length })); return; }
    if (own.won) {
      setPhase('idle');
      onWin(fill(kind === 'fox' ? t[foxVerdict(level, learner.policy, points, own)] : kind === 'key' ? t.keyWon : kind === 'abroad' ? t.abroadWon : other ? t.raceWon : t.rewardWon, { n: kind === 'fox' ? length : steps, own: length, other: other?.steps.length ?? 0 }));
      return;
    }
    const practised = routes.flatMap((r) => [...ROUTES[r]].flatMap((c) => ROUTE_SIGNS[c] ?? []));
    const unknown = level.senses.find((s) => s !== 'pathClear' && last.senses[s] && !practised.includes(s));
    const overCrate = own.steps.some((s) => s.action === 'jump' && level.rows[s.lane][s.x + 1] === 'C');
    fail(kind === 'school' ? (overCrate ? t.schoolCrate : fill(t.schoolStuck, { n: last.x }))
      : kind === 'fox' ? t[foxVerdict(level, learner.policy, points, own)]
      : kind === 'key' ? t[keyVerdict(level, learner.policy, points, own)]
      : kind === 'abroad' ? (unknown ? fill(t.abroadFail, { sense: names[unknown] }) : t.abroadOther)
      : last.event === 'ate' && own.circles ? t.cloverCheat : (points.clover ?? 0) < 0 && !points.bump && last.event === 'fell' ? t.cloverSwim
      : points.step > 0 && own.circles ? t.rewardDance : points.step < 0 ? t.rewardCrash : other ? t.raceOut : t.rewardOther);
  }

  /** Everything the player decides, as it is when the level is opened. */
  function choices() {
    neurons = { red: 1, blue: 1 }; bush = 'red'; flags = []; routes = []; latestStage = level;
    told = new Map(); turned = false; signs = POOL.map((s, i) => (WRONG_SIGNS.includes(i) ? !s.tasty : s.tasty));
    points = { carrot: 0, bump: 0, step: 0, ...setup()?.start };
  }

  return {
    open(next: Level) {
      level = next; kind = next.lab!; isOpen = true; el.hidden = false;
      tests = tries = 0; shownRows = next.rows.join();
      choices();
      build(); panel.refit(); reset();
    },
    close() { token++; isOpen = false; fitting = null; el.hidden = true; phase = 'idle'; world.think(null); world.hearts(null); },
    /** Really everything afresh: what was learned and what the player chose. */
    reset() { choices(); showStage(level); reset(); },
    toggle() {
      if (phase === 'testing' || !canTrain(kind)) return;
      if (phase === 'training') { stop(); say({ text: t.trainingPaused }); return; }
      if (kind === 'abroad' && routes.length < PICK_ROUTES) { say({ text: t.routesFirst }); return; }
      if ((kind === 'fox' || kind === 'key') && noPoints()) { say({ text: t.pointsFirst }); return; }
      if (steps >= limit()) reset();
      if (setup() && steps === 0) { rand = seeded(1 + (tries++ % 20)); rivalRand = seeded(RIVAL_SEED); }
      const mine = ++token;
      world.reset();
      due = 1;
      setPhase('training');
      say({ text: setup() ? t.rewardTraining : t.hiddenTraining });
      if (setup()) void playAttempts(mine);
    },
    /** What the player should press now that everything is decided. Never says whether the choice was good. */
    next(): 'train' | 'test' | null {
      if (phase !== 'idle' || tested) return null;
      if (canTrain(kind)) {
        if (!early()) return 'test';
        return (kind === 'abroad' ? routes.length === PICK_ROUTES : kind === 'school' ? flags.length > 0 : !noPoints()) ? 'train' : null;
      }
      const ready = kind === 'dials' ? dialStep === DIAL_STEPS.length - 1 && dialList().filter(isRight).length >= needed('dials') : kind === 'show' ? told.size === SHOW_COUNT && asked === null : turned;
      return ready ? 'test' : null;
    },
    async test() {
      if (phase === 'testing') return;
      if (kind === 'race' && steps && early()) { say({ text: fill(t.raceEarly, { all: limit() }) }); return; }
      if (phase === 'training') stop();
      if (kind === 'dials' && dialStep < DIAL_STEPS.length - 1) { say({ text: t.dialsFirst }); return; }
      if (kind === 'show' && told.size < SHOW_COUNT) { say({ text: t.showFirst }); return; }
      if (canTrain(kind) && !steps) { say({ text: t.untrained }); return; }
      tested = true;
      await (setup() ? testPath() : testShrooms());
    },
  };
}
