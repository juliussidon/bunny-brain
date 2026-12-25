// Learning by reward: the rabbit tries things out, and what led to points becomes more likely (policy gradient, REINFORCE).
import { act, advance, look, startWorld } from '../sim/run';
import type { ActionId, Level, Network, SenseId, Step } from '../sim/types';

/** Points the player hands out. What a level doesn't offer counts as 0. */
export interface Points { carrot: number; bump: number; step: number; clover?: number; fox?: number; flag?: number; key?: number; lock?: number }
export type Policy = Record<string, number>; // 'sense>action' → weight
export interface Choice { senses: Step['senses']; action: number; points: number }
export interface Episode { steps: Step[]; reward: number; won: boolean; circles: boolean; choices: Choice[] }
export interface Options {
  /** Tiles with an intermediate goal, each counts once per attempt. */
  flags?: number[];
  /** Always takes the best action instead of trying things out; stops when it goes round in circles. */
  greedy?: boolean;
  maxSteps?: number;
}
const LOOK_AHEAD = 0.9;

export const newPolicy = (level: Level): Policy => Object.fromEntries(level.senses.flatMap((s) => level.actions.map((a) => [`${s}>${a}`, 0])));

function chances(level: Level, policy: Policy, senses: Partial<Record<SenseId, number>>): number[] {
  const totals = level.actions.map((a) => level.senses.reduce((sum, s) => sum + (senses[s] ?? 0) * policy[`${s}>${a}`], 0));
  const top = Math.max(...totals), e = totals.map((v) => Math.exp(v - top)), all = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / all);
}

/** What the rabbit does with these senses once it no longer tries things out. */
export function choice(level: Level, policy: Policy, senses: Partial<Record<SenseId, number>>): ActionId {
  const p = chances(level, policy, senses);
  return level.actions[p.indexOf(Math.max(...p))];
}

/** Where the fox goes next. Next to the path it steps on it more often than it turns away. */
export function foxStep(at: number, luck: number): number {
  if (at === 0) return luck < 0.5 ? -1 : 1;
  const side = Math.sign(at);
  return Math.abs(at) === 2 ? (luck < 0.6 ? side : at) : luck < 0.6 ? 0 : 2 * side;
}

/** One attempt. The rabbit chooses by chance, better actions more often. */
export function attempt(level: Level, policy: Policy, points: Points, rand: () => number, { flags = [], greedy = false, maxSteps = 20 }: Options = {}): Episode {
  const w = startWorld(level), steps: Step[] = [], choices: Choice[] = [], left = new Set(flags), seen = new Set<string>();
  let circles = false, won = false, waits = 0;
  const waitedAt = new Set<string>(); // what it saw while waiting in a row
  while (steps.length < maxSteps) {
    const at = `${w.x},${w.lane},${w.hasKey}`;
    if (greedy && w.fox === undefined && seen.has(at)) { circles = true; break; }
    seen.add(at);
    const senses = look(level, w), p = chances(level, policy, senses);
    let action = 0;
    if (greedy) action = p.indexOf(Math.max(...p));
    else for (let r = rand(); action < p.length - 1 && r >= p[action];) r -= p[action++];
    const id: ActionId = level.actions[action];
    const step: Step = { t: w.t, x: w.x, lane: w.lane, y: w.y, senses, hidden: {}, totals: {}, action: id, ...act(level, w, id) };
    const tile = level.rows[step.toLane]?.[step.toX];
    let caught = false;
    if (w.fox !== undefined) {
      const from = w.fox, to = foxStep(from, rand());
      caught = step.toX === level.foxAt && step.x !== step.toX && (from === 0 || to === 0);
      step.fox = { from, to }; w.fox = to;
    }
    if (caught) { step.event = 'bumped'; step.hit = 'fox'; }
    const crashed = !caught && ['bumped', 'strained', 'fell'].includes(step.event);
    won = !crashed && !caught && tile === 'G';
    if (won) step.event = 'won';
    steps.push(step);
    const flag = !crashed && left.delete(step.toX);
    choices.push({ senses, action, points: points.step + (crashed ? points.bump : 0) + (caught ? points.fox ?? 0 : 0) + (won ? points.carrot : 0)
      + (step.event === 'ate' ? points.clover ?? 0 : 0) + (step.key === 'up' ? points.key ?? 0 : 0) + (!crashed && tile === 'L' && step.toX > step.x ? points.lock ?? 0 : 0) + (flag ? points.flag ?? 0 : 0) });
    if (crashed || caught || won) break;
    advance(w, step);
    if (step.event === 'waiting') { waits++; waitedAt.add(JSON.stringify(senses)); } else { waits = 0; waitedAt.clear(); }
    // It will not dare any more: next to the fox only certain once it has stayed for far, near and ahead alike
    if (greedy && waits >= 10 && waitedAt.size === (w.x + 1 === level.foxAt ? 3 : 1)) { circles = true; break; }
  }
  return { steps, choices, circles, won, reward: choices.reduce((sum, c) => sum + c.points, 0) };
}

export interface Learner { policy: Policy; usual: number; spread: number }
export const newLearner = (level: Level): Learner => ({ policy: newPolicy(level), usual: 0, spread: 1 });

/** Learns from one attempt: more points than usual make its actions more likely, fewer make them less likely. */
export function learnFrom(level: Level, learner: Learner, episode: Episode, rate = 0.35): Learner {
  const policy = { ...learner.policy };
  let { usual, spread } = learner, future = 0;
  const returns = episode.choices.map(() => 0);
  for (let i = returns.length - 1; i >= 0; i--) returns[i] = future = episode.choices[i].points + LOOK_AHEAD * future;
  episode.choices.forEach(({ senses, action }, i) => {
    const better = Math.max(-2, Math.min(2, (returns[i] - usual) / Math.sqrt(spread + 0.01)));
    usual += 0.03 * (returns[i] - usual);
    spread += 0.03 * ((returns[i] - usual) ** 2 - spread);
    const p = chances(level, learner.policy, senses);
    level.actions.forEach((a, k) => { for (const s of level.senses) policy[`${s}>${a}`] += rate * better * (senses[s] ?? 0) * ((k === action ? 1 : 0) - p[k]); });
  });
  return { policy, usual, spread };
}

/** The learned weights as a normal network. Shifted per sense so that the best action is above 0, which changes no decision. */
export function asNetwork(level: Level, policy: Policy): Network {
  return { wires: level.senses.flatMap((from) => {
    const mean = level.actions.reduce((sum, a) => sum + policy[`${from}>${a}`], 0) / level.actions.length;
    return level.actions.map((to) => ({ from, to, weight: policy[`${from}>${to}`] - mean }));
  }) };
}
