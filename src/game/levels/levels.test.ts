import { describe, expect, test } from 'vitest';
import { LEVELS as ALL } from '.';
import { runLevel } from '../sim/run';
import type { Level, Network, Wire } from '../sim/types';

import solutions from '../../../scripts/solutions.json';

const LEVELS = ALL.filter((l) => !l.lab); // training has its own tests in train/

const ends = (level: Level): Omit<Wire, 'weight'>[] => {
  const hidden = level.hidden ?? [];
  return [...level.senses.flatMap((from) => [...hidden, ...level.actions].map((to) => ({ from, to }))), ...hidden.flatMap((from) => level.actions.map((to) => ({ from, to })))];
};
/** All networks with at most `max` wires, using only the given weights. */
function* networks(all: Omit<Wire, 'weight'>[], weights: number[], max: number, start = 0, wires: Wire[] = []): Generator<Network> {
  yield { wires };
  if (wires.length === max) return;
  for (let i = start; i < all.length; i++) for (const weight of weights) yield* networks(all, weights, max, i + 1, [...wires, { ...all[i], weight }]);
}
const wins = (level: Level, net: Network) => runLevel(level, net).won;
/** One solution per level as text: 'a>b', 'a>b:-2', 'h1=2'. The browser check plays the same ones. */
function solution(id: number): Network {
  const net: Network = { wires: [], thresholds: {} };
  for (const part of (solutions as Record<string, string>)[id].split(' ')) {
    const [h, value] = part.split('=');
    if (value) { net.thresholds![h as 'h1'] = Number(value); continue; }
    const [link, weight = '1'] = part.split(':'), [from, to] = link.split('>');
    net.wires.push({ from, to, weight: Number(weight) } as Wire);
  }
  return net;
}
/** Everything one change away from a network, within what the level allows. */
function* neighbours(level: Level, net: Network): Generator<{ net: Network; extra: boolean }> {
  const f = level.features ?? [], weights = [1, ...(f.includes('strength') ? [2, 3] : [])].flatMap((w) => (f.includes('blocking') ? [w, -w] : [w]));
  for (const w of net.wires) for (const weight of weights) if (weight !== w.weight) yield { net: { ...net, wires: net.wires.map((o) => (o === w ? { ...w, weight } : o)) }, extra: false };
  if (f.includes('threshold')) for (const h of level.hidden ?? []) for (const v of [0, 1, 2]) if (v !== (net.thresholds?.[h] ?? 1)) yield { net: { ...net, thresholds: { ...net.thresholds, [h]: v } }, extra: false };
  if (!level.fixed) for (const w of net.wires) for (const e of ends(level)) if (!net.wires.some((o) => o.from === e.from && o.to === e.to)) yield { net: { ...net, wires: net.wires.map((o) => (o === w ? { ...e, weight: w.weight } : o)) }, extra: false };
  if (!level.fixed) for (const e of ends(level)) if (!net.wires.some((o) => o.from === e.from && o.to === e.to)) for (const weight of weights) yield { net: { ...net, wires: [...net.wires, { ...e, weight }] }, extra: true };
}
const byId = (id: number) => LEVELS.find((l) => l.id === id)!;

describe.each(LEVELS)('level $id', (level) => {
  test('the given solution wins', () => {
    expect(wins(level, solution(level.id))).toBe(true);
  });
  test('at least two more wirings win', () => {
    expect([...neighbours(level, solution(level.id))].filter((n) => wins(level, n.net)).length).toBeGreaterThanOrEqual(2);
  });
  test('an empty network loses', () => {
    expect(wins(level, { wires: [] })).toBe(false);
  });
  test.runIf(!level.fixed)('a winning wiring can contain an unnecessary connection', () => {
    expect([...neighbours(level, solution(level.id))].some((n) => n.extra && wins(level, n.net))).toBe(true);
  });
  test('the start wiring alone does not win', () => {
    if (level.start) expect(wins(level, level.start)).toBe(false);
  });
  test.runIf(level.id > 1)('a single wire is not enough', () => {
    for (const net of networks(ends(level), [-3, -2, -1, 1, 2, 3], 1)) expect(wins(level, net)).toBe(false);
  });
});
test('level numbers are 1, 2, 3 …', () => {
  expect(ALL.map((l) => l.id)).toEqual(ALL.map((_, i) => i + 1));
});
test.each(ALL)('level $id has a card and three tips in both languages', (level) => {
  expect(level.tips).toHaveLength(3);
  for (const text of [level.title, level.goal, level.idea, level.learned, ...level.tips, ...(level.coach ?? []).map((c) => c.text)]) { expect(text.de).toBeTruthy(); expect(text.en).toBeTruthy(); }
});
test.each(ALL)('level $id: all lanes are equally long and end at the goal', ({ rows }) => {
  for (const row of rows) { expect(row).toHaveLength(rows[0].length); expect(row.slice(0, -1)).not.toContain('G'); }
  expect(rows[Math.floor(rows.length / 2)].at(-1)).toBe('G');
});

/** Ways through the world that differ in what the rabbit does, not just in spare wires. */
const routes = (level: Level) => new Set([...networks(ends(level), [1], 3)].map((net) => runLevel(level, net)).filter((r) => r.won).map((r) => r.steps.map((s) => s.action).join()));
test.each([2, 3, 7])('level %i has several really different routes', (id) => {
  expect(routes(byId(id)).size).toBeGreaterThanOrEqual(3);
});
test('level 2: jumping, left and right all work', () => {
  for (const to of ['jump', 'left', 'right'] as const) expect(wins(byId(2), { wires: [{ from: 'pathClear', to: 'walk', weight: 1 }, { from: 'rockAhead', to, weight: 1 }] })).toBe(true);
});
test.each([5, 6, 9, 11, 12])('level %i needs a blocking wire', (id) => {
  for (const net of networks(ends(byId(id)), [1, 2], 3)) expect(wins(byId(id), net)).toBe(false);
});
// More plain wires can do it: two signals into one action add up like a stronger wire.
test('level 8 cannot be won with up to three plain wires', () => {
  for (const net of networks(ends(byId(8)), [1], 3)) expect(wins(byId(8), net)).toBe(false);
});
test('level 9: the given wiring has several winning settings, but most fail', () => {
  const all = byId(9).start!.wires;
  let won = 0, tried = 0;
  const go = (i: number, wires: Wire[]) => { if (i === all.length) { tried++; if (wins(byId(9), { wires })) won++; return; } for (const weight of [-3, -2, -1, 1, 2, 3]) go(i + 1, [...wires, { ...all[i], weight }]); };
  go(0, []);
  expect(won).toBeGreaterThanOrEqual(3);
  expect(won / tried).toBeLessThan(0.2);
});
test('level 12: equal votes are not enough', () => {
  for (const always of [-3, -2, -1, 1]) for (const v of [1, 2, 3]) expect(wins(byId(12), { wires: [...(['lampLeft', 'lampMid', 'lampRight'] as const).map((from) => ({ from, to: 'walk' as const, weight: v })), { from: 'always', to: 'walk', weight: always }] })).toBe(false);
});
// Two actions that do the same can share the work, so every direct wiring counts, not only the ones to "walk".
test.each([13, 14, 15, 16, 17, 19, 20, 21, 22, 23])('level %i cannot be won without a neuron in between', (id) => {
  const direct = ends(byId(id)).filter((e) => !/^h\d/.test(e.from) && !/^h\d/.test(e.to));
  for (const net of networks(direct, [-3, -2, -1, 1, 2, 3], 4)) expect(wins(byId(id), net), JSON.stringify(net.wires)).toBe(false);
});
test('level 13 only needs one more connection', () => {
  const { start } = byId(13);
  expect(wins(byId(13), { ...start, wires: [...start!.wires, { from: 'h1', to: 'walk', weight: 1 }] })).toBe(true);
});
test('level 14 needs a changed threshold', () => {
  for (const net of networks(ends(byId(14)), [1, 2, 3, -1], 4)) expect(wins(byId(14), net)).toBe(false);
});
test('level 22: letting the neurons hold back the smaller answers works too', () => {
  const to = (from: string, target: string, weight = 1) => ({ from, to: target, weight }) as Wire, stamps = ['stampRed', 'stampBlue', 'stampGold'];
  expect(wins(byId(22), { thresholds: { h1: 1, h2: 2 }, wires: [...stamps.flatMap((s) => [to(s, 'near'), to(s, 'h1'), to(s, 'h2')]), to('h1', 'near', -3), to('h1', 'mid'), to('h2', 'mid', -1), to('h2', 'far')] })).toBe(true);
});
test('level 21: every visitor comes once, and a neuron for "nose and something else" works too', () => {
  const seen = byId(21).stations!.list.map((s) => s.seen.join());
  expect(new Set(seen).size).toBe(4); expect(seen).toHaveLength(4);
  const to = (from: string, target: string, weight = 1) => ({ from, to: target, weight }) as Wire;
  expect(wins(byId(21), { thresholds: { h1: 2 }, wires: [to('snout', 'h1', 2), to('tail', 'h1'), to('stripes', 'h1'), to('h1', 'hide', 3), to('snout', 'wave'), to('tail', 'wave'), to('stripes', 'wave')] })).toBe(true);
});
test('everyday levels: every combination of signals has one right answer', () => {
  for (const { stations, rows, actions } of LEVELS) if (stations) {
    expect(rows).toEqual([`${'.'.repeat(stations.list.length + 1)}G`]);
    const rule = new Map<string, unknown>();
    for (const { seen, right } of stations.list) { const key = [...seen].sort().join(); if (rule.has(key)) expect(rule.get(key)).toBe(right); rule.set(key, right); if (right) expect(actions).toContain(right); }
  }
});
test('bubbles point at things that exist', () => {
  for (const level of ALL) for (const { at } of level.coach ?? []) {
    const [kind, what] = at.split(':');
    if (kind === 'neuron') expect([...level.senses, ...(level.hidden ?? []), ...level.actions]).toContain(what);
    else if (kind === 'wire') expect(level.start?.wires.some((w) => `${w.from}>${w.to}` === what)).toBe(true);
    else if (kind === 'threshold') expect(level.hidden).toContain(what);
    else expect(level.lab).toBeTruthy();
  }
});
