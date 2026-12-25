import { decide } from './network';
import type { ActionId, FailReason, Kind, Level, Network, Run, SenseId, Senses, Step } from './types';

const MAX_STEPS = 40;
const PATIENCE = 7; // steps in a row the rabbit waits for a gate or a mushroom

export const gateClosed = (level: Level, tile: number, t: number) => {
  const plan = level.gates?.[tile];
  return !!plan && plan[t % plan.length] === 'C';
};
/** Which of the mushrooms at a lily pad glow at time t, from left to right: '10' = only the left one. */
export const glowAt = (level: Level, tile: number, t: number): string => {
  const plan = level.lamps?.[tile];
  return plan?.[t % plan.length] ?? '';
};
export const lampsAt = (level: Level, tile: number, t: number): boolean[] => [...glowAt(level, tile, t)].map((c) => c === '1');
export const groundAt = (level: Level, tile: number) => (tile >= (level.ledgeFrom ?? Infinity) ? 2 : 0);
export const goalOf = (level: Level) => level.rows[0].length - 1;
/** The rabbit starts in the middle lane. */
export const startLane = (level: Level) => Math.floor(level.rows.length / 2);
export const cratesOf = (level: Level) => level.rows.flatMap((row, lane) => [...row].flatMap((c, x) => (c === 'C' ? [{ lane, x }] : [])));

interface Spot { lane: number; x: number }
export const keyOf = (level: Level): Spot | undefined => level.rows.flatMap((row, lane) => (row.includes('Y') ? [{ lane, x: row.indexOf('Y') }] : []))[0];
export interface World extends Spot { y: number; t: number; crates: Spot[]; stones: Spot[]; /** Fox: distance from the path, -2 to 2. */ fox?: number; /** Is the rabbit carrying the key? */ hasKey?: boolean; /** Where the key lies. */ key?: Spot }
export type Outcome = Pick<Step, 'toX' | 'toY' | 'toLane' | 'event' | 'hit' | 'crate' | 'key'>;
const TILES: Record<string, Kind> = { R: 'rock', P: 'puddle', H: 'hedge', S: 'stream', L: 'lock' };
/** Nothing to bump into: whoever goes there falls. */
const isDrop = (kind: Kind) => kind === 'puddle' || kind === 'stream' || kind === 'cliff';
const has = (list: Spot[], lane: number, x: number) => list.some((s) => s.lane === lane && s.x === x);

/** What is on a tile, seen by a rabbit at its current height. */
function kindOf(level: Level, w: World, tile: number, lane = w.lane): Kind {
  const row = level.rows[lane];
  if (row === undefined) return level.edges?.[lane < 0 ? 'left' : 'right'] ?? 'edge';
  if (has(w.crates, lane, tile) && w.y < 1) return 'crate';
  if (groundAt(level, tile) > w.y) return 'wall';
  if (tile !== w.x && gateClosed(level, tile, w.t)) return 'gate'; // gates stand in front of a tile
  const kind = TILES[row[tile]] ?? 'clear';
  return (kind === 'stream' && has(w.stones, lane, tile)) || (kind === 'lock' && w.hasKey) ? 'clear' : kind;
}
const hasRoom = (level: Level, w: World) => {
  const behind = kindOf(level, w, w.x + 2);
  return behind === 'clear' || behind === 'stream';
};
const sideFree = (level: Level, w: World, lane: number) => kindOf(level, w, w.x, lane) === 'clear' && kindOf(level, w, w.x + 1, lane) === 'clear';

export function look(level: Level, w: World): Senses {
  const ahead = kindOf(level, w, w.x + 1);
  const lamps = lampsAt(level, w.x + 1, w.t);
  const all: Partial<Record<SenseId, boolean>> = {
    always: true,
    pathClear: ahead === 'clear' && !(level.foxAt === w.x + 1 && w.fox === 0),
    obstacle: ahead !== 'clear',
    rockAhead: ahead === 'rock',
    puddleAhead: ahead === 'puddle',
    streamAhead: ahead === 'stream',
    gateClosed: ahead === 'gate',
    crateAhead: ahead === 'crate',
    crateRoom: ahead === 'crate' && hasRoom(level, w),
    wallAhead: ahead === 'wall',
    leftFree: sideFree(level, w, w.lane - 1),
    rightFree: sideFree(level, w, w.lane + 1),
    foxAhead: level.foxAt === w.x + 1 && w.fox === 0,
    foxFar: level.foxAt === w.x + 1 && Math.abs(w.fox ?? 0) === 2,
    foxNear: level.foxAt === w.x + 1 && Math.abs(w.fox ?? 9) === 1,
    cloverHere: level.rows[w.lane][w.x] === 'K',
    keySide: w.key?.x === w.x && Math.abs(w.key.lane - w.lane) === 1,
    keyHere: w.key?.x === w.x && w.key.lane === w.lane,
    hasKey: w.hasKey,
    lockAhead: ahead === 'lock',
    gapLeft: ahead === 'hedge' && sideFree(level, w, w.lane - 1),
    gapRight: ahead === 'hedge' && sideFree(level, w, w.lane + 1),
    lampLeft: lamps[0],
    lampMid: lamps.length === 3 && lamps[1],
    lampRight: lamps[lamps.length - 1],
  };
  return Object.fromEntries(level.senses.map((s) => [s, all[s] ? 1 : 0]));
}

/** Arriving on a tile: safe ground, water, or a lily pad that may sink. */
function land(level: Level, w: World, tile: number, event: 'moved' | 'jumped', lane = w.lane): Outcome {
  const kind = kindOf(level, w, tile, lane);
  const at = { toX: tile, toLane: lane, toY: groundAt(level, tile) };
  if (isDrop(kind)) return { ...at, event: 'fell', hit: kind };
  if (level.lamps?.[tile] && !level.holds?.includes(glowAt(level, tile, w.t))) return { ...at, event: 'fell', hit: 'lily' };
  return { ...at, event };
}

export function act(level: Level, w: World, action: ActionId | null): Outcome {
  const stay = { toX: w.x, toLane: w.lane, toY: w.y };
  if (!action || action === 'wait') return { ...stay, event: 'waiting' };
  if (action === 'grab') return w.hasKey ? { ...stay, event: 'grabbed', key: 'down' } : w.key && has([w.key], w.lane, w.x) ? { ...stay, event: 'grabbed', key: 'up' } : { ...stay, event: 'waiting' };
  if (action === 'eat') return { ...stay, event: level.rows[w.lane][w.x] === 'K' ? 'ate' : 'waiting' };
  const next = w.x + 1;
  const ahead = kindOf(level, w, next);
  const bump = (hit: Kind): Outcome => ({ ...stay, event: 'bumped', hit });

  if (action === 'left' || action === 'right') {
    const lane = w.lane + (action === 'left' ? -1 : 1);
    const side = kindOf(level, w, w.x, lane);
    return side === 'clear' || isDrop(side) ? land(level, w, w.x, 'moved', lane) : bump(side);
  }

  if (action === 'walk') return ahead === 'clear' || isDrop(ahead) ? land(level, w, next, 'moved') : bump(ahead);

  if (action === 'push') {
    if (ahead !== 'crate' || !hasRoom(level, w)) return { ...stay, event: 'strained' };
    return { toX: next, toLane: w.lane, toY: 0, event: 'pushed', crate: { from: next, to: next + 1, sinks: kindOf(level, w, next + 1) === 'stream' } };
  }

  // Jump: one tile if the path is clear, otherwise across the obstacle
  if (ahead === 'clear') return land(level, w, next, 'jumped');
  if (ahead === 'gate' || ahead === 'hedge' || ahead === 'lock') return bump(ahead);
  if (ahead === 'wall') return groundAt(level, next) - w.y === 1 ? { ...stay, toX: next, toY: groundAt(level, next), event: 'jumped' } : bump('wall');
  const beyond = kindOf(level, w, next + 1);
  if (beyond === 'clear' || isDrop(beyond)) return land(level, w, next + 1, 'jumped');
  return ahead === 'crate' ? { ...stay, toX: next, toY: 1, event: 'jumped' } : bump(beyond);
}

export const startWorld = (level: Level): World => ({ x: 0, lane: startLane(level), y: 0, t: 0, crates: cratesOf(level), stones: [], fox: level.foxAt === undefined ? undefined : 2, key: keyOf(level) });
/** Carries over what a step changed. */
export function advance(w: World, step: Outcome) {
  if (step.crate) {
    const { from, to, sinks } = step.crate;
    w.crates = w.crates.filter((c) => c.x !== from || c.lane !== w.lane);
    (sinks ? w.stones : w.crates).push({ lane: w.lane, x: to });
  }
  w.x = step.toX; w.lane = step.toLane; w.y = step.toY; w.t++;
  if (step.key) { w.hasKey = step.key === 'up'; w.key = w.hasKey ? undefined : { lane: w.lane, x: w.x }; }
}

/** One station after the other; the first wrong decision ends the run. */
function runStations(level: Level, net: Network): Run {
  const steps: Step[] = [], flat = { lane: 0, toLane: 0, y: 0, toY: 0 };
  for (const [i, { seen, right }] of level.stations!.list.entries()) {
    const senses: Senses = Object.fromEntries(level.senses.map((s) => [s, s === 'always' || seen.includes(s) ? 1 : 0]));
    const decision = decide(net, senses, level.actions, level.hidden), ok = decision.action === right;
    steps.push({ ...flat, t: i, x: i, toX: ok ? i + 1 : i, senses, ...decision, event: !ok ? 'mistake' : right ? 'worked' : 'passed' });
    if (!ok) return { steps, won: false, reason: decision.action ? 'mistake' : 'missed' };
  }
  const x = steps.length;
  steps.push({ ...flat, t: x, x, toX: x + 1, senses: {}, hidden: {}, totals: {}, action: null, event: 'won' });
  return { steps, won: true };
}

/** Plays the whole level at once. The interface only replays the returned steps. */
export function runLevel(level: Level, net: Network): Run {
  if (level.stations) return runStations(level, net);
  const goal = goalOf(level);
  const timed = !!(level.gates || level.lamps); // does the world change by itself?
  const alive = timed && net.wires.some((w) => w.weight > 0); // is waiting worthwhile at all?
  const steps: Step[] = [];
  const w = startWorld(level);
  const seen = new Set<string>();
  let waited = 0;

  while (steps.length < MAX_STEPS) {
    const now = JSON.stringify([w.x, w.lane, w.y, w.crates, w.stones]);
    if (!timed && seen.has(now)) return { steps, won: false, reason: 'circles' };
    seen.add(now);

    const senses = look(level, w);
    const { hidden, totals, action } = decide(net, senses, level.actions, level.hidden);
    const outcome = act(level, w, action);
    const step: Step = { t: w.t, x: w.x, lane: w.lane, y: w.y, senses, hidden, totals, action, ...outcome };
    steps.push(step);

    if (step.event === 'waiting') {
      waited++;
      if (!alive || waited >= PATIENCE) {
        step.event = 'gaveUp';
        return { steps, won: false, reason: alive ? 'waiting' : 'noSignal' };
      }
    } else waited = 0;
    if (step.event === 'bumped' || step.event === 'strained' || step.event === 'fell') return { steps, won: false, reason: step.event satisfies FailReason };
    if (step.toX >= goal) { step.event = 'won'; return { steps, won: true }; }

    advance(w, step);
  }
  return { steps, won: false, reason: 'timeout' };
}
