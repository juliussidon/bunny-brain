import fs from 'node:fs';
import { expect, test } from 'vitest';
import { LEVELS } from '../../levels';
import { runLevel } from '../../sim/run';
import type { Level, Network, Step, Wire } from '../../sim/types';
import { spotsOf } from './spots';

const SOLUTIONS: Record<string, string> = JSON.parse(fs.readFileSync('scripts/solutions.json', 'utf8'));
const read = (text: string): Network => {
  const net: Network = { wires: [], thresholds: {} };
  for (const part of text.split(' ')) {
    const [h, v] = part.split('=');
    if (v) { net.thresholds![h as 'h1'] = Number(v); continue; }
    const [ends, w = '1'] = part.split(':'), [from, to] = ends.split('>');
    net.wires.push({ from, to, weight: Number(w) } as Wire);
  }
  return net;
};
const at = (level: Level, step: Partial<Step>) => spotsOf(level, { t: 0, x: 0, lane: Math.floor(level.rows.length / 2), y: 0, senses: {}, ...step } as Step);
const rocks = LEVELS[1], majority = LEVELS[10], carrots = LEVELS[18], fox = LEVELS[29];

test('a sense about the path marks the tile ahead, in the rabbit’s lane', () => {
  expect(at(rocks, { x: 2, senses: { rockAhead: 1 } })).toEqual([{ x: 3, y: 0, z: 0, size: 1 }]);
  expect(at(rocks, { x: 2, lane: 0, senses: { rockAhead: 1 } })[0].z).toBe(-1);
});
test('left is away from the camera', () => {
  expect(at(rocks, { senses: { leftFree: 1 } })[0]).toMatchObject({ x: 0, z: -1 });
  expect(at(rocks, { senses: { rightFree: 1 } })[0]).toMatchObject({ x: 0, z: 1 });
});
test('every glowing mushroom is marked on its own', () => {
  const xs = at(majority, { senses: { lampLeft: 1, lampRight: 1, lampMid: 0 } }).map((s) => s.x);
  expect(xs).toHaveLength(2);
  expect(xs[0]).toBeLessThan(1); expect(xs[1]).toBeGreaterThan(1);
});
test('several things seen at one station are one mark', () => {
  expect(at(carrots, { t: 3, x: 3, senses: { orange: 1, grown: 1 } })).toHaveLength(1);
});
test('the mark follows the fox', () => {
  expect(at(fox, { x: 3, senses: { foxNear: 1 }, fox: { from: 1, to: 0 } })[0].z).toBeCloseTo(0.86);
});
test('“always on” and senses that are off mark nothing', () => {
  expect(at(rocks, { senses: { always: 1, rockAhead: 0 } })).toEqual([]);
});
test.each(Object.keys(SOLUTIONS).map(Number))('level %i: every active sense has a place on the island', (id) => {
  const level = LEVELS[id - 1], length = level.rows[0].length;
  for (const step of runLevel(level, read(SOLUTIONS[id])).steps) {
    const spots = spotsOf(level, step), active = Object.entries(step.senses).some(([s, v]) => v && s !== 'always');
    expect(spots.length > 0).toBe(active);
    for (const s of spots) { expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThanOrEqual(length + 0.3); }
  }
});
