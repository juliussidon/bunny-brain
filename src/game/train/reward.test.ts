import { describe, expect, test } from 'vitest';
import { LEVELS } from '../levels';
import { runLevel } from '../sim/run';
import { FOX_TRIES, REWARDS, RIVAL_SEED, type RewardLab } from './labs';
import { seeded } from './learn';
import { asNetwork, attempt, choice, learnFrom, newLearner, type Points } from './reward';

/** What the rabbit does after training: 'won in 8', 'circles', 'bumped' … */
function outcome(lab: RewardLab, points: Partial<Points>, seed: number, flags: number[] = []): string {
  const level = LEVELS.find((l) => l.lab === lab)!, { start, attempts, rate, maxSteps } = REWARDS[lab], all = { ...start, ...points }, rand = seeded(seed);
  let l = newLearner(level);
  for (let i = 0; i < attempts; i++) l = learnFrom(level, l, attempt(level, l.policy, all, rand, { flags, maxSteps }), rate);
  const e = attempt(level, l.policy, all, rand, { flags, greedy: true, maxSteps: 40 });
  return e.won ? `won in ${e.steps.length}` : e.circles ? 'circles' : e.steps.at(-1)!.event;
}
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1); // the game uses seeds 1 to 20 in turn
const count = (list: string[], what: string | RegExp) => list.filter((o) => o.match(what)).length;

describe('28 reward', () => {
  const level = LEVELS.find((l) => l.lab === 'reward')!, { attempts, rate } = REWARDS.reward;
  const run = (points: Points, seed: number) => { const r = seeded(seed); let l = newLearner(level); for (let i = 0; i < attempts; i++) l = learnFrom(level, l, attempt(level, l.policy, points, r), rate); return runLevel(level, asNetwork(level, l.policy)); };
  test.each([[5, -5, 0], [5, 0, 0], [0, -5, 0]])('sensible points work: carrot %i, bump %i, step %i', (carrot, bump, step) => {
    for (const seed of seeds(20)) expect(run({ carrot, bump, step }, seed).won).toBe(true);
  });
  test('no points: nothing is learned', () => expect(run({ carrot: 0, bump: 0, step: 0 }, 1)).toMatchObject({ won: false, reason: 'noSignal' }));
  test('points for every step only: the rabbit dances in circles', () => { for (const seed of seeds(10)) expect(run({ carrot: 0, bump: 0, step: 1 }, seed).reason).toBe('circles'); });
  test('minus for every step only: it crashes early to get it over with', () => { for (const seed of seeds(10)) expect(run({ carrot: 0, bump: 0, step: -1 }, seed).reason).toMatch(/bumped|fell/); });
});
describe('29 the cheater', () => {
  test('the points given at the start make it eat clover forever', () => { for (const seed of seeds(20)) expect(outcome('clover', {}, seed)).toBe('circles'); });
  test.each([[5, 0, -5], [5, 0, 0], [5, -5, -5]])('it arrives with carrot %i, clover %i, water %i', (carrot, clover, bump) => expect(count(seeds(20).map((seed) => outcome('clover', { carrot, clover, bump }, seed)), 'won')).toBeGreaterThanOrEqual(19));
  test('walking over clover earns nothing, only eating does', () => {
    const level = LEVELS.find((l) => l.lab === 'clover')!, only = (sense: string, action: string) => ({ ...newLearner(level).policy, [`${sense}>${action}`]: 9 });
    expect(attempt(level, only('pathClear', 'walk'), { carrot: 0, bump: 0, step: 0, clover: 5 }, seeded(1), { greedy: true }).reward).toBe(0);
    expect(attempt(level, { ...only('pathClear', 'walk'), 'cloverHere>eat': 20 }, { carrot: 0, bump: 0, step: 0, clover: 5 }, seeded(1), { greedy: true }).reward).toBe(5);
  });
});
describe('30 the fox walks about', () => {
  const level = LEVELS.find((l) => l.lab === 'fox')!, { start, attempts, rate } = REWARDS.fox;
  /** For each of the 20 learners: how many of 100 attempts get past, and in how many it waits. */
  const play = (points: Partial<Points>) => seeds(20).map((seed) => {
    const all = { ...start, ...points }, rand = seeded(seed), dice = seeded(77 + seed);
    let l = newLearner(level);
    for (let i = 0; i < attempts; i++) l = learnFrom(level, l, attempt(level, l.policy, all, rand), rate);
    const runs = Array.from({ length: 100 }, () => attempt(level, l.policy, all, dice, { greedy: true, maxSteps: 40 }));
    return { won: runs.filter((r) => r.won).length, near: choice(level, l.policy, { pathClear: 1, foxNear: 1 }) };
  });
  /** Chance to pass the level: one win in FOX_TRIES tries is enough. */
  const passes = (list: { won: number }[]) => list.reduce((sum, { won }) => sum + 1 - (1 - won / 100) ** FOX_TRIES, 0) / list.length;
  test('brave works: it goes even with the fox close by, gets past about every other time', () => { const r = play({ carrot: 10, step: -1 }); expect(r.every((l) => l.near !== 'wait' && l.won > 35 && l.won < 70)).toBe(true); expect(passes(r)).toBeGreaterThan(0.8); });
  test('patient works better: most learn to wait for the right moment', () => { const r = play({ carrot: 5, fox: -5 }); expect(r.filter((l) => l.won > 95 && l.near === 'wait').length).toBeGreaterThanOrEqual(19); expect(passes(r)).toBeGreaterThan(0.97); });
  test('without points for the carrot it does not dare', () => expect(passes(play({ fox: -10 }))).toBeLessThan(0.05));
  test('nothing but points for steps: it stays and waits', () => expect(passes(play({ fox: -10, step: 1 }))).toBeLessThan(0.05));
});
describe('31 rabbit school', () => {
  const wins = (flags: number[]) => count(seeds(20).map((seed) => outcome('school', {}, seed, flags)), 'won');
  test('without flags no point is ever earned, so nothing at all is learned', () => {
    const level = LEVELS.find((l) => l.lab === 'school')!, { start, attempts, rate } = REWARDS.school;
    for (const seed of seeds(20)) { const rand = seeded(seed); let l = newLearner(level); for (let i = 0; i < attempts; i++) l = learnFrom(level, l, attempt(level, l.policy, start, rand), rate); expect(Object.values(l.policy).every((v) => v === 0)).toBe(true); }
  });
  test.each([[[4, 7, 11]], [[4, 7]], [[2, 6, 7]], [[1, 6, 7]]])('well placed flags work: %j', (flags) => expect(wins(flags)).toBeGreaterThanOrEqual(19));
  test.each([[[1, 2, 4]], [[8, 11, 12]]])('badly placed flags do not: %j', (flags) => expect(wins(flags)).toBeLessThanOrEqual(2));
});
describe('32 two rabbits', () => {
  test('the grey rabbit dawdles', () => { expect(outcome('race', REWARDS.race.rival!, RIVAL_SEED)).toBe('won in 10'); expect(count(seeds(20).map((seed) => outcome('race', REWARDS.race.rival!, seed)), 'won in 10')).toBeGreaterThanOrEqual(17); });
  test.each([[10, -5, 0], [10, 0, 0], [10, -5, 1]])('sensible points are faster: carrot %i, bump %i, step %i', (carrot, bump, step) => { for (const seed of seeds(20)) expect(outcome('race', { carrot, bump, step }, seed)).toBe('won in 8'); });
});
