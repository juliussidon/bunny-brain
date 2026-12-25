import { expect, test } from 'vitest';
import { LEVELS } from '../levels';
import { placeIslands, trailOf } from './map';

test.each([300, 340, 480, 620, 790, 1040])('at %i px no two islands overlap and none sticks out', (width) => {
  const { spots, height, cell } = placeIslands(width);
  expect(spots).toHaveLength(LEVELS.length);
  for (const [i, a] of spots.entries()) {
    expect(a.x - cell / 2).toBeGreaterThanOrEqual(-0.01); expect(a.x + cell / 2).toBeLessThanOrEqual(width + 0.01);
    expect(a.y).toBeLessThan(height - 40);
    for (const b of spots.slice(i + 1)) expect(Math.abs(a.x - b.x) > cell - 1 || Math.abs(a.y - b.y) > 100).toBe(true);
  }
});
test('neighbouring levels are neighbours on the map', () => {
  const { spots, cell, row } = placeIslands(1040);
  for (let i = 1; i < spots.length; i++) expect(Math.hypot(spots[i].x - spots[i - 1].x, spots[i].y - spots[i - 1].y)).toBeLessThan(Math.max(cell, row) + 20);
});
test('the path is one line without gaps', () => {
  const { spots, cell } = placeIslands(340), path = trailOf(spots, cell);
  expect(path.match(/M/g)).toHaveLength(1);
  expect(path).not.toMatch(/NaN|undefined/);
});
