import { describe, expect, test } from 'vitest';
import { LEVELS } from '../levels';
import { FOREIGN, pathOf, PICK_ROUTES, ROUTES } from './routes';
import { REWARDS, type RewardLab } from './labs';
import { seeded } from './learn';
import { attempt, learnFrom, newLearner, type Points } from './reward';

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

describe('33 key and gate', () => {
  const wins = (points: Partial<Points>) => count(seeds(20).map((seed) => outcome('key', points, seed)), 'won');
  test.each([[5, 5], [10, 5], [5, 10], [10, 10]])('a reward for the gate works: carrot %i, gate %i', (carrot, lock) => expect(wins({ carrot, lock })).toBeGreaterThanOrEqual(18));
  test('only the gate mostly works too', () => expect(wins({ lock: 5 })).toBeGreaterThanOrEqual(15));
  test('only the carrot is mostly too far away', () => expect(wins({ carrot: 5 })).toBeLessThanOrEqual(10));
  test.each([[5, 0], [5, 5], [0, 0]])('points for the key: it picks it up and puts it down forever (carrot %i, gate %i)', (carrot, lock) => expect(count(seeds(20).map((seed) => outcome('key', { carrot, lock, key: 5 }, seed)), 'circles')).toBeGreaterThanOrEqual(18));
});
describe('34 the unknown path', () => {
  const level = LEVELS.find((l) => l.lab === 'abroad')!, { start, attempts, rate } = REWARDS.abroad, on = (path: string) => ({ ...level, rows: pathOf(path) });
  const picks = ROUTES.flatMap((_, a) => ROUTES.slice(a + 1).flatMap((_, i) => ROUTES.slice(a + i + 2).map((_, k) => [a, a + 1 + i, a + i + 2 + k])));
  const learned = (pick: number[], seed: number) => { const rand = seeded(seed); let l = newLearner(level); for (let i = 0; i < attempts; i++) { const s = on(ROUTES[pick[i % pick.length]]); l = learnFrom(s, l, attempt(s, l.policy, start, rand), rate); } return l.policy; };
  const passes = (policy: ReturnType<typeof learned>, path: string) => attempt(on(path), policy, start, seeded(1), { greedy: true, maxSteps: 40 }).won;
  test('no test path is a practice path, and each contains everything', () => { for (const f of FOREIGN) { expect(ROUTES).not.toContain(f); for (const c of 'RPm') expect(f).toContain(c); expect(f).toMatch(/[lr]/); } });
  test('it passes exactly when everything has been practised', () => {
    expect(PICK_ROUTES).toBe(3);
    let good = 0;
    for (const pick of picks) {
      const complete = [...'RPlr'].every((c) => pick.some((i) => ROUTES[i].includes(c)));
      if (complete) good++;
      for (const seed of [1, 2, 3, 4]) { const p = learned(pick, seed); for (const f of FOREIGN) expect(passes(p, f), `${pick} ${seed} ${f}`).toBe(complete); }
    }
    expect(good).toBeGreaterThanOrEqual(5); expect(good).toBeLessThan(picks.length);
  });
  test('whoever fails abroad still knows the practised paths', () => { const p = learned([0, 1, 2], 1); for (const i of [0, 1, 2]) expect(passes(p, ROUTES[i])).toBe(true); expect(passes(p, FOREIGN[0])).toBe(false); });
});
