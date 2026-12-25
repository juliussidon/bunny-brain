// Progress and wirings, kept in the browser only. If storage is blocked, the game simply starts fresh.
import type { Level, Network } from '../sim/types';

const KEY = 'bunny-brain';
const VERSION = 4;
/** Level numbers of older saves → the version after them. 0 = no longer exists or changed completely. */
const MOVES: Record<number, (id: number) => number> = {
  1: (id) => ({ 18: 0, 19: 0, 20: 0, 21: 0, 22: 0, 23: 27, 24: 28, 25: 18 } as Record<number, number>)[id] ?? id,
  2: (id) => (id >= 24 ? id + 6 : id), // six more neuron levels before the training
  3: (id) => (id >= 30 ? id - 6 : id >= 24 ? 0 : id), // … and out again
};
export interface Saved { last: number; solved: number[]; nets: Record<string, Network> }

const whole = (v: unknown, from: number, to: number): v is number => Number.isInteger(v) && (v as number) >= from && (v as number) <= to;

/** Only accepts wirings that are possible in the level, so an old or broken save can never break the game. */
export function validNetwork(level: Level, net: unknown): net is Network {
  const { wires, thresholds = {} } = (net ?? {}) as Network;
  const hidden: string[] = level.hidden ?? [], from: string[] = [...level.senses, ...hidden], to: string[] = [...hidden, ...level.actions];
  const can = (f: 'blocking' | 'strength' | 'threshold') => !!level.features?.includes(f);
  if (!Array.isArray(wires) || new Set(wires.map((w) => `${w?.from}>${w?.to}`)).size !== wires.length) return false;
  const start = (w: Network['wires'][number]) => level.start?.wires.some((s) => s.from === w.from && s.to === w.to && s.weight === w.weight);
  if (!wires.every((w) => w && from.includes(w.from) && to.includes(w.to) && !(hidden.includes(w.from) && hidden.includes(w.to)) && whole(w.weight, -3, 3) && w.weight !== 0
    && (start(w) || ((w.weight > 0 || can('blocking')) && (Math.abs(w.weight) === 1 || can('strength')))))) return false;
  if (level.fixed && !(wires.length === level.start!.wires.length && level.start!.wires.every((s) => wires.some((w) => w.from === s.from && w.to === s.to)))) return false;
  return typeof thresholds === 'object' && thresholds !== null && Object.entries(thresholds).every(([id, v]) => hidden.includes(id) && whole(v, 0, 2) && (v === 1 || can('threshold')));
}

export function load(levels: Level[]): Saved {
  const empty: Saved = { last: 1, solved: [], nets: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return empty;
    for (let v = raw.v ?? 1; v < VERSION; v++) {
      const moved = MOVES[v];
      // Whoever was in a level that no longer exists goes on where the training begins
      raw.last = v === 1 && raw.last >= 18 && raw.last <= 22 ? 18 : v === 3 && raw.last >= 24 && raw.last < 30 ? 24 : moved(raw.last);
      if (Array.isArray(raw.solved)) raw.solved = raw.solved.map(moved);
      raw.nets = Object.fromEntries(Object.entries(raw.nets ?? {}).map(([id, net]) => [moved(Number(id)), net]));
    }
    const ids = levels.map((l) => l.id);
    return {
      last: ids.includes(raw.last) ? raw.last : 1,
      solved: Array.isArray(raw.solved) ? ids.filter((id) => raw.solved.includes(id)) : [],
      nets: Object.fromEntries(levels.filter((l) => !l.lab && validNetwork(l, raw.nets?.[l.id])).map((l) => [l.id, raw.nets[l.id]])),
    };
  } catch { return empty; }
}
export function store(data: Saved) { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...data })); } catch { /* private mode: play on without saving */ } }
export function forget() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
