import { afterEach, expect, test, vi } from 'vitest';
import { LEVELS } from '../levels';
import { load, store, validNetwork } from './save';

const box = (value: string | null) => { let v = value; vi.stubGlobal('localStorage', { getItem: () => v, setItem: (_: string, n: string) => { v = n; }, removeItem: () => { v = null; } }); };
afterEach(() => vi.unstubAllGlobals());

test('what is stored comes back', () => {
  box(null);
  const data = { last: 5, solved: [1, 2], nets: { 5: { wires: [{ from: 'always' as const, to: 'walk' as const, weight: 1 }] } } };
  store(data);
  expect(load(LEVELS)).toEqual(data);
});
test.each(['null', '{', '[]', '7', '{"last":99,"solved":"x","nets":{"1":{"wires":[{"from":"nope","to":"walk","weight":1}]},"2":7}}', '{"nets":{"1":{"wires":[null]}}}'])('a broken save starts fresh: %s', (raw) => {
  box(raw);
  expect(load(LEVELS)).toEqual({ last: 1, solved: [], nets: {} });
});
test('blocked storage does not stop the game', () => {
  vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
  expect(load(LEVELS).last).toBe(1);
  expect(() => store({ last: 1, solved: [], nets: {} })).not.toThrow();
});
test('every start wiring is valid, forbidden settings are not', () => {
  for (const l of LEVELS) if (l.start) expect(validNetwork(l, l.start)).toBe(true);
  const wire = (weight: number) => ({ wires: [{ from: 'pathClear', to: 'walk', weight }] });
  expect(validNetwork(LEVELS[0], wire(1))).toBe(true);
  for (const w of [2, -1, 0, 1.5, 1e9]) expect(validNetwork(LEVELS[0], wire(w))).toBe(false);
  expect(validNetwork(LEVELS[8], { wires: [] })).toBe(false); // fixed wiring
});
test('progress from before the reordering moves along', () => {
  const net = { wires: [{ from: 'always', to: 'walk', weight: 1 }] };
  box(JSON.stringify({ last: 25, solved: [3, 17, 18, 20, 24, 25], nets: { 5: net, 25: net } }));
  expect(load(LEVELS)).toEqual({ last: 18, solved: [3, 17, 18, 28], nets: { 5: net, 18: net } });
  for (const [old, now] of [[17, 17], [18, 18], [22, 18], [23, 27]]) { box(JSON.stringify({ last: old, solved: [1, 17] })); expect(load(LEVELS)).toMatchObject({ last: now, solved: [1, 17] }); }
});
test('progress from the version with 34 levels moves along', () => {
  const net = { wires: [{ from: 'snout', to: 'hide', weight: 1 }] };
  box(JSON.stringify({ v: 2, last: 24, solved: [1, 23, 24, 27, 34], nets: { 21: net } }));
  expect(load(LEVELS)).toEqual({ last: 24, solved: [1, 23, 24, 27, 34], nets: { 21: net } });
});
test('progress from the version with 40 levels moves along, the six removed levels are forgotten', () => {
  const net = { wires: [{ from: 'snout', to: 'hide', weight: 1 }] };
  box(JSON.stringify({ v: 3, last: 33, solved: [1, 23, 24, 29, 30, 40], nets: { 21: net, 24: net, 28: net } }));
  expect(load(LEVELS)).toEqual({ last: 27, solved: [1, 23, 24, 34], nets: { 21: net } });
  for (const last of [24, 26, 29]) { box(JSON.stringify({ v: 3, last, solved: [1] })); expect(load(LEVELS).last).toBe(24); }
});
test('a save from a future version is not moved', () => {
  box(JSON.stringify({ v: 9, last: 24, solved: [24] }));
  expect(load(LEVELS)).toMatchObject({ last: 24, solved: [24] });
});
