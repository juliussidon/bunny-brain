// Plays the sounds. Browsers allow that only after the first click or key, so everything starts there.
// worker.ts calculates them once, beside the game; the picture never waits for a sound.
import { RATE, VOLUME, type Sound } from './synth';

const KEY = 'bunny-brain-sound';
export interface Place { evening: boolean; river: boolean }
export type Speaker = ReturnType<typeof createSound>;

export function createSound() {
  let on = true, place: Place | null = null, context: AudioContext | null = null, master: GainNode | null = null;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* storage blocked: sound is on */ }
  const known = new Map<string, AudioBuffer>(), last = new Map<string, number>();
  const loops = new Map<string, { source: AudioBufferSourceNode; gain: GainNode }>();
  let timer = 0;

  let asked = false, late: { name: string; at: number } | null = null; // `late` = wanted before it was ready
  function prepare() {
    if (asked || !on || typeof Worker === 'undefined' || typeof AudioBuffer === 'undefined') return;
    asked = true;
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { name, l, r } }: MessageEvent<{ name: string; l: Float32Array<ArrayBuffer>; r: Float32Array<ArrayBuffer> }>) => {
      const b = new AudioBuffer({ length: l.length, numberOfChannels: 2, sampleRate: RATE });
      b.copyToChannel(l, 0); b.copyToChannel(r, 1); known.set(name, b);
      if (name === 'stream' || name === 'crickets') background();
      if (late?.name === name) { if (running() && performance.now() - late.at < 250) emit(b); late = null; }
    };
  }
  function emit(b: AudioBuffer, pan = 0) {
    const source = context!.createBufferSource(), side = context!.createStereoPanner();
    source.buffer = b; side.pan.value = pan; source.connect(side).connect(master!); source.start();
  }
  const running = () => on && !!context && !document.hidden;
  /** By day only the water, in the evening crickets; beside a stream just one now and then, or it would be too much. */
  function background() {
    clearTimeout(timer);
    if (!context) return;
    const here = running() ? place : null, wanted = { stream: !!here?.river, crickets: !!here?.evening && !here.river };
    for (const name of ['stream', 'crickets'] as const) {
      const now = context.currentTime, old = loops.get(name);
      if (wanted[name] && !old) {
        const b = known.get(name);
        if (!b) continue; // starts as soon as it is ready
        const source = context.createBufferSource(), gain = context.createGain();
        source.buffer = b; source.loop = true;
        gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(1, now + 2);
        source.connect(gain).connect(master!); source.start(); loops.set(name, { source, gain });
      } else if (!wanted[name] && old) { loops.delete(name); old.gain.gain.cancelScheduledValues(now); old.gain.gain.setTargetAtTime(0, now, 0.15); old.source.stop(now + 1); }
    }
    if (here?.evening && here.river) single();
  }
  function single() {
    timer = window.setTimeout(() => {
      const n = Math.floor(Math.random() * 2), b = known.get(`cricket${n}`);
      if (b && running()) emit(b, n * 1.1 - 0.55);
      single();
    }, 5000 + Math.random() * 6000);
  }
  function refresh() {
    if (context) void (on && !document.hidden ? context.resume() : context.suspend()).catch(() => {});
    background();
  }
  function wake() {
    if (!on || context || typeof AudioContext === 'undefined') return;
    prepare();
    try { context = new AudioContext(); } catch { return; }
    master = context.createGain(); master.gain.value = VOLUME; master.connect(context.destination);
    refresh();
  }
  for (const kind of ['pointerup', 'keydown', 'click'] as const) document.addEventListener(kind, wake, true);
  document.addEventListener('visibilitychange', refresh);
  setTimeout(prepare, 600); // when the title screen stands

  return {
    get on() { return on; },
    play(name: Sound) {
      if (!running()) return;
      const now = performance.now();
      if (now - (last.get(name) ?? -1e9) < 90) return; // the same thing twice at once is only louder
      last.set(name, now);
      const b = known.get(name);
      if (b) emit(b); else late = { name, at: now };
    },
    /** What one hears in the background of this level. */
    setPlace(next: Place) { place = next; refresh(); },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* lasts until the page is closed */ }
      if (on) wake();
      refresh();
    },
  };
}
