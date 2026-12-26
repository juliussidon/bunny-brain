import { CHAPTERS, LEVELS } from '../levels';
import { reachesAction, sameNetwork, startOf } from '../sim/network';
import { runLevel } from '../sim/run';
import type { Lang, Network, Run } from '../sim/types';
import { createCoach } from './coach';
import { createCue } from './cue';
import { createMap } from './map';
import { createNetworkPanel } from './network/panel';
import { forget, load, store } from './save';
import { KIND_TEXT, NEURON_TEXT, UI_TEXT } from './texts';
import { canTrain, createTrainer } from './train/trainer';
import { createSound } from './sound/sound';
import { createVeil } from './veil';
import { createWorld } from './world/scene';

type State = 'editing' | 'running' | 'paused' | 'finished';
const STEP_MS = 960;
const SPEEDS = [1, 2, 4];
const BIN = 'M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500', UNDO = 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9';
const PLAY = 'M8 5.5v13l10.5-6.5z', PAUSE = 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.500z';

export function mountGame(root: HTMLElement, lang: Lang): void {
  const t = UI_TEXT[lang];
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const runButton = $<HTMLButtonElement>('[data-run]'), stepButton = $<HTMLButtonElement>('[data-step]');
  const speedButton = $('[data-speed]'), messageBox = $('[data-message]');

  const saved = load(LEVELS);
  const networks = new Map<number, Network>(LEVELS.map((l) => [l.id, saved.nets[l.id] ?? startOf(l)]));
  const solved = new Set<number>(saved.solved);
  let level = LEVELS[0];
  const save = () => store({ last: level.id, solved: [...solved], nets: Object.fromEntries(LEVELS.filter((l) => !l.lab && networks.get(l.id) !== l.start && networks.get(l.id)!.wires.length).map((l) => [l.id, networks.get(l.id)!])) });
  /** Not `disabled`: that would throw keyboard users off the button they just pressed. */
  const block = (b: HTMLElement, blocked: boolean) => b.setAttribute('aria-disabled', String(blocked));
  let state: State = 'editing';
  let run: Run | null = null;
  let index = 0;       // next step to play
  let token = 0;       // changes on every reset, so an old run can't continue
  let speed = 0;
  let tip = 0;         // tips already shown in this level

  let before: Network | null = null; // the connections just reset, so that it can be undone

  const card = $<HTMLDialogElement>('[data-card]'), tipButton = $('[data-tip]'), taskButton = $('[data-task]'), nextButton = $('[data-next]'), skipButtons = root.querySelectorAll<HTMLElement>('[data-skip]'); // one in the bar, one for small screens

  const sound = createSound();
  // While it trains, dozens of attempts rush by: those stay silent
  const world = createWorld($('[data-world]'), lang, { play: (name) => { if (root.dataset.phase !== 'training') sound.play(name); }, setPlace: sound.setPlace });
  const panel = createNetworkPanel($('[data-network]'), {
    lang,
    onChange(net) { networks.set(level.id, net); save(); before = null; showClear(); if (state !== 'editing') reset(); guide(); },
    onDid(kind) { coach.did(kind); },
  });

  const coach = createCoach(root, panel, lang);

  // ---------- the button that matters next glows ----------
  const testButton = $('[data-test]');
  let ran: Network | null = null; // the wiring of the last run: only something new is worth running
  const cue = createCue(() => !card.open && !coach.busy() && !root.inert && !$('#level-list').matches(':popover-open'));
  /** Glows once the player has something to run and pauses for a moment; in level 1 straight away. */
  function guide(delay = level.lab ? 1500 : level.id === 1 ? 0 : 2500) {
    cue.plan(delay, () => {
      if (level.lab) { const next = trainer.next(); return next === 'train' ? runButton : next === 'test' ? testButton : null; }
      const net = networks.get(level.id)!;
      return state === 'editing' && !solved.has(level.id) && net !== ran && !sameNetwork(net, startOf(level)) && reachesAction(net, level.actions) ? runButton : null;
    });
  }
  for (const kind of ['click', 'change']) $('[data-lab]').addEventListener(kind, () => { if (state === 'editing') guide(); });

  const trainer = createTrainer($('[data-lab]'), {
    lang, panel, world, say,
    onPhase(phase) {
      if (!level.lab) return;
      if (phase !== 'idle' && state === 'editing') sound.play('start');
      state = phase === 'idle' ? 'editing' : 'running';
      root.dataset.state = state;
      root.dataset.phase = phase;
      block(runButton, phase === 'testing'); block(testButton, phase === 'testing');
      if (phase === 'idle') guide(trainer.next() === 'test' ? 0 : undefined); else cue.clear();
      if (phase !== 'idle') coach.stop();
      $('[data-run-label]').textContent = phase === 'training' ? t.pauseTraining : t.train;
      runButton.querySelector('path')!.setAttribute('d', phase === 'training' ? PAUSE : PLAY);
      helpers(phase !== 'testing');
    },
    onWin(note) { setState('finished'); win(note); },
    onEdit() { showGoal(); },
    onLearned() { sound.play('learned'); },
  });
  const map = createMap($('#level-list'));
  const training = () => !!level.lab;
  function helpers(visible: boolean) {
    // A solved level always offers the next one, in place of the tips
    const next = solved.has(level.id) && level.id < LEVELS.length;
    taskButton.hidden = !visible;
    tipButton.hidden = !visible || next;
    nextButton.hidden = !visible || !next;
    for (const b of skipButtons) b.hidden = !visible || next || level.id === LEVELS.length;
  }

  // ---------- resetting the connections ----------
  const clearButton = $('[data-clear]');
  function showClear() {
    const text = before ? t.undo : t.clear;
    clearButton.querySelector('span')!.textContent = clearButton.title = text;
    clearButton.setAttribute('aria-label', text);
    clearButton.querySelector('path')!.setAttribute('d', before ? UNDO : BIN);
    block(clearButton, !before && sameNetwork(networks.get(level.id)!, startOf(level)));
  }
  function clearWires() {
    const now = networks.get(level.id)!, back = before;
    if (!back && sameNetwork(now, startOf(level))) return;
    coach.stop();
    panel.setNetwork(back ?? startOf(level)); // calls onChange, which also ends a run
    if (back) { showGoal(); return; }
    before = now;
    showClear();
    say({ text: t.cleared });
  }

  function setState(next: State) {
    cue.clear();
    state = next;
    root.dataset.state = next;
    panel.setLocked(next === 'running'); // while paused, changing a wire starts over
    block(runButton, next === 'running'); block(stepButton, next === 'running');
    $('[data-run-label]').textContent = training() ? t.train : next === 'paused' ? t.resume : t.run;
    helpers(next !== 'running');
  }

  /** Text only (never HTML), one paragraph per line. */
  function say(...lines: { text: string; bold?: string; kind?: 'win' | 'fail' | 'fine' }[]) {
    if (lines.some((l) => l.kind === 'fail')) sound.play('missed');
    messageBox.replaceChildren(...lines.map(({ text, bold, kind }) => {
      const p = document.createElement('p');
      if (bold) { const b = document.createElement('strong'); b.textContent = `${bold} `; if (kind) b.className = kind; p.append(b); }
      else if (kind) p.className = kind;
      p.append(text);
      return p;
    }));
  }

  const showGoal = () => say({ bold: level.title[lang].replace(/(?<![?!])$/, '.'), text: level.goal[lang] });

  function reset() {
    if (training()) { trainer.reset(); showGoal(); return; }
    token++;
    run = null; index = 0;
    world.reset();
    panel.showStep(null, 0);
    setState('editing');
    showGoal();
  }

  let explain = false; // bubbles after the card: on the first visit, or when the player asks for the task again
  function showCard(again: boolean) {
    coach.stop();
    explain = again || !solved.has(level.id);
    $('[data-card-level]').textContent = `${t.level} ${level.id}`;
    $('#card-title').textContent = level.title[lang];
    $('[data-card-goal]').textContent = level.goal[lang];
    $('[data-card-idea]').textContent = level.idea[lang];
    if (!card.open) card.showModal();
  }
  function showTip() {
    say({ bold: t.tipOf.replace('{n}', String(tip + 1)), kind: 'fine', text: level.tips[tip][lang] });
    tip = (tip + 1) % level.tips.length;
  }

  const veil = createVeil(root);
  /** The clouds hide the time it takes to build the island. */
  function openLevel(id: number, also?: () => void) {
    void veil.travel(() => { loadLevel(id); also?.(); }, () => showCard(false));
  }
  function loadLevel(id: number) {
    trainer.close();
    token++;
    coach.stop();
    ran = null;
    level = LEVELS.find((l) => l.id === id) ?? LEVELS[0];
    $('[data-level-number]').textContent = `${t.level} ${level.id}`;
    for (const b of root.querySelectorAll<HTMLElement>('[data-level]')) {
      if (Number(b.dataset.level) === level.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
    tip = 0;
    save();
    root.dataset.mode = level.lab ? 'lab' : 'wire';
    $('[data-test]').hidden = !training();
    speedButton.hidden = training();
    runButton.hidden = !!level.lab && !canTrain(level.lab);
    stepButton.hidden = clearButton.hidden = training(); // in training, "reset" already starts everything afresh
    $('[data-reset-label]').textContent = $('[data-reset]').title = training() ? t.reset : t.toStart;
    before = null; showClear();
    panel.setLevel(level, networks.get(level.id)!);
    world.setLevel(level);
    if (training()) { setState('editing'); trainer.open(level); showGoal(); } else reset();
    guide();
  }

  function finish(result: Run) {
    setState('finished');
    if (!result.won) {
      const last = result.steps[result.steps.length - 1];
      const active = level.senses.filter((s) => last.senses[s]).map((s) => (lang === 'de' ? `„${NEURON_TEXT.de[s]}“` : `“${NEURON_TEXT.en[s]}”`)).join(' + ');
      const text = result.reason === 'noSignal' && !active ? t.noSense : t[result.reason ?? 'timeout'];
      const right = level.stations?.list[last.t]?.right;
      say({ bold: t.failed, kind: 'fail', text: text.replace('{right}', right ? NEURON_TEXT[lang][right] : t.doNothing).replace('{sense}', active || t.nothing).replace('{what}', (last.hit && KIND_TEXT[lang][last.hit]) ?? '') });
      return;
    }
    const n = networks.get(level.id)!.wires.length;
    win(n === 1 ? t.wiresOne : t.wires.replace('{n}', String(n)));
  }

  function markSolved() {
    for (const l of LEVELS) {
      const entry = root.querySelector<HTMLElement>(`[data-level="${l.id}"]`)!, done = solved.has(l.id);
      entry.classList.toggle('solved', done);
      entry.setAttribute('aria-label', `${t.level} ${l.id}: ${l.title[lang]}${done ? `, ${t.solved}` : ''}`);
    }
    map.update(solved);
    $('[data-carrots]').textContent = t.carrots.replace('{n}', String(solved.size)).replace('{all}', String(LEVELS.length));
    root.querySelectorAll('[data-chapter]').forEach((el, i) => {
      const ids = LEVELS.map((l) => l.id).filter((id) => id >= CHAPTERS[i].from && id < (CHAPTERS[i + 1]?.from ?? Infinity));
      el.textContent = t.solvedOf.replace('{n}', String(ids.filter((id) => solved.has(id)).length)).replace('{all}', String(ids.length));
    });
  }

  function win(note: string) {
    solved.add(level.id);
    save();
    markSolved();
    const next = LEVELS.find((l) => l.id === level.id + 1);
    say(
      { bold: t.won, kind: 'win', text: level.learned[lang] },
      { kind: 'fine', text: `${note}${solved.size === LEVELS.length ? ` ${t.allSolved}` : next ? '' : ` ${t.allDone}`}` },
    );
    helpers(true);
    world.celebrate(); panel.celebrate(); sound.play('won');
    if (next) cue.plan(0, () => nextButton);
  }

  async function play(single: boolean) {
    if (state === 'running') return;
    coach.stop();
    if (state === 'finished') reset();
    if (!run) sound.play('start');
    run ??= runLevel(level, networks.get(level.id)!);
    ran = networks.get(level.id)!;
    const mine = token, current = run;
    setState('running');
    say({ kind: 'fine', text: t.running });
    do {
      const step = current.steps[index++];
      const duration = (STEP_MS * (level.stations ? 1.6 : 1)) / SPEEDS[speed]; // stations: do something, then walk on
      panel.showStep(step, duration); world.notice(step);
      await world.playStep(step, duration);
      if (mine !== token) return;
    } while (!single && index < current.steps.length);
    if (index >= current.steps.length) finish(current);
    else { setState('paused'); say({ text: t.paused }); }
  }

  runButton.addEventListener('click', () => (training() ? trainer.toggle() : void play(false)));
  stepButton.addEventListener('click', () => void play(true));
  $('[data-test]').addEventListener('click', () => void trainer.test());
  for (const b of [nextButton, ...skipButtons]) b.addEventListener('click', () => openLevel(level.id + 1));
  taskButton.addEventListener('click', () => showCard(true));
  tipButton.addEventListener('click', showTip);
  $('[data-card-close]').addEventListener('click', () => card.close());
  card.addEventListener('close', () => {
    if (explain && level.coach && state !== 'running') coach.start(level.coach);
    if (document.activeElement === document.body) (runButton.hidden ? $('[data-test]') : runButton).focus({ preventScroll: true });
  });
  $('[data-reset]').addEventListener('click', reset);
  clearButton.addEventListener('click', clearWires);
  speedButton.addEventListener('click', () => { speed = (speed + 1) % SPEEDS.length; speedButton.textContent = `${SPEEDS[speed]}×`; });
  for (const b of root.querySelectorAll<HTMLElement>('[data-level]')) b.addEventListener('click', () => { $('#level-list').hidePopover(); openLevel(Number(b.dataset.level)); });

  // ---------- sound ----------
  const soundButton = $('[data-sound]');
  const showSound = () => { const text = sound.on ? t.soundOff : t.soundOn; soundButton.title = text; soundButton.setAttribute('aria-label', text); soundButton.dataset.sound = sound.on ? 'on' : 'off'; };
  soundButton.addEventListener('click', () => { sound.toggle(); showSound(); });
  showSound();
  /** Those that make a sound of their own, or stand for something that stays silent on purpose (the network). */
  const OWN = '[data-run], [data-step], [data-test], [data-speech-next], [data-who], [data-play], [data-network] *';
  root.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b && !b.matches(OWN) && b.getAttribute('aria-disabled') !== 'true') sound.play('button'); });

  // Delete progress: asks once more on the same button
  const forgetButton = $('[data-forget]');
  let sure = false;
  const calm = () => { sure = false; forgetButton.textContent = t.forget; };
  forgetButton.addEventListener('click', () => {
    if (!sure) { sure = true; forgetButton.textContent = t.forgetSure; return; }
    calm();
    $('#level-list').hidePopover();
    solved.clear();
    for (const l of LEVELS) networks.set(l.id, startOf(l));
    markSolved();
    forget();
    openLevel(LEVELS[0].id, forget); // once more, because opening a level saves
  });
  $('#level-list').addEventListener('toggle', () => { calm(); map.update(solved); root.querySelector('[data-level][aria-current]')?.scrollIntoView({ block: 'nearest' }); });

  // ---------- title screen ----------
  const welcome = $('[data-welcome]'), speech = $('[data-speech]'), speechNext = $('[data-speech-next]'), playButton = $('[data-play]');
  const known = solved.size > 0 || Object.keys(saved.nets).length > 0 || saved.last > 1; // has played before
  let page = 0;
  function startGame() { void veil.travel(() => { root.dataset.screen = 'game'; loadLevel(saved.last); }, () => showCard(false)); }
  /** Mochi introduces himself, one bubble after the other. */
  function talk() {
    if (page >= t.intro.length) { startGame(); return; }
    welcome.hidden = true; speech.hidden = false;
    speech.querySelector('p')!.textContent = t.intro[page++]; sound.play('mochi');
    speechNext.textContent = page < t.intro.length ? t.more : t.start;
    speechNext.focus({ preventScroll: true });
  }
  playButton.addEventListener('click', () => (known ? startGame() : talk()));
  $('[data-who]').addEventListener('click', talk);
  speechNext.addEventListener('click', talk);

  markSolved();
  $('[data-play-label]').textContent = known ? t.goOn : t.play;
  $('[data-who]').hidden = !known;
  world.showTitle();
  void veil.open();
}
