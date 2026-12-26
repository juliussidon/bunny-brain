import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../levels';
import { SCENERY } from './scenery';

const TREES = ['blossom', 'deep', 'fresh'];
describe('every level is composed', () => {
  for (const level of LEVELS) test(`level ${level.id}`, () => {
    const plan = SCENERY[level.id], length = level.rows[0].length, trees = plan.items.filter(([what]) => TREES.includes(what));
    expect(plan.length, 'made for another path: the plants would be scattered').toBe(length);
    // One tree stands out, at most one is in bloom
    const [first, second] = trees.map((t) => t[3]).sort((a, b) => b - a);
    expect(first).toBeGreaterThanOrEqual(1.3); expect(first - (second ?? 0)).toBeGreaterThan(0.09);
    expect(trees.filter(([what]) => what === 'blossom').length).toBeLessThanOrEqual(1);
    for (const [what, x, z] of plan.items) {
      expect(x).toBeGreaterThan(0.5); expect(x).toBeLessThan(length - 0.8);
      expect(z).toBeGreaterThan(-2.1); expect(z).toBeLessThan(1.7); expect(Math.abs(z), 'on the path').toBeGreaterThan(1);
      if (TREES.includes(what)) {
        expect(z, 'a tree in front would hide the path').toBeLessThan(0);
        const goal = length - 1; expect(x > goal - 1.05 && x < goal - 0.15, 'right behind the carrot').toBe(false);
      }
      if (['red', 'orange'].includes(what)) expect(level.senses.includes('size'), 'mushrooms mean something in this level').toBe(false);
      if (level.edges?.right === 'cliff') expect(z, 'no land in front').toBeLessThan(0);
      if (level.foxAt !== undefined) expect(Math.abs(x - level.foxAt), 'on the path of the fox').toBeGreaterThan(0.9);
    }
  });
});
