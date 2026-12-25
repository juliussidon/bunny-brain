import { describe, expect, test } from 'vitest';
import { LEVELS } from '../levels';
import { addWire, decide, reachesAction, removeWire, sameNetwork, setThreshold, setWeight, startOf } from './network';
import type { ActionId, Network } from './types';

const actions: ActionId[] = ['jump', 'walk'];
const on = { pathClear: 1, rockAhead: 1 } as const;

test('no wires: no action', () => {
  expect(decide({ wires: [] }, on, actions).action).toBeNull();
});
test('an active sense triggers the action it is wired to', () => {
  const net: Network = { wires: [{ from: 'pathClear', to: 'walk', weight: 1 }] };
  expect(decide(net, { pathClear: 1 }, actions)).toEqual({ hidden: {}, totals: { jump: 0, walk: 1 }, action: 'walk' });
  expect(decide(net, { pathClear: 0 }, actions).action).toBeNull();
});
test('a tie goes to the action higher on screen', () => {
  const net: Network = { wires: [{ from: 'pathClear', to: 'walk', weight: 1 }, { from: 'rockAhead', to: 'jump', weight: 1 }] };
  expect(decide(net, on, actions).action).toBe('jump');
});
test('the stronger signal wins', () => {
  const net: Network = { wires: [{ from: 'pathClear', to: 'walk', weight: 2 }, { from: 'rockAhead', to: 'jump', weight: 1 }] };
  expect(decide(net, on, actions).action).toBe('walk');
});
test('a blocking signal cancels a helping one', () => {
  const net: Network = { wires: [{ from: 'pathClear', to: 'walk', weight: 1 }, { from: 'rockAhead', to: 'walk', weight: -1 }] };
  expect(decide(net, on, actions).action).toBeNull();
});
test('an in-between neuron lights up only when more than its threshold arrives', () => {
  const both = (threshold: number): Network => ({ thresholds: { h1: threshold }, wires: [
    { from: 'pathClear', to: 'h1', weight: 1 }, { from: 'rockAhead', to: 'h1', weight: 1 }, { from: 'h1', to: 'walk', weight: 1 }] });
  expect(decide(both(1), on, actions, ['h1'])).toMatchObject({ hidden: { h1: 1 }, action: 'walk' });
  expect(decide(both(1), { pathClear: 1 }, actions, ['h1'])).toMatchObject({ hidden: { h1: 0 }, action: null });
  expect(decide(both(0), { pathClear: 1 }, actions, ['h1'])).toMatchObject({ hidden: { h1: 1 }, action: 'walk' });
  expect(decide(both(2), on, actions, ['h1'])).toMatchObject({ hidden: { h1: 0 }, action: null });
});
test('the threshold is 1 unless changed, and never passes on more than 1', () => {
  const net: Network = { wires: [{ from: 'pathClear', to: 'h1', weight: 3 }, { from: 'h1', to: 'walk', weight: 1 }] };
  expect(decide(net, on, actions, ['h1'])).toMatchObject({ hidden: { h1: 1 }, totals: { walk: 1 } });
  expect(decide(setThreshold(net, 'h1', 2), on, actions, ['h1']).hidden).toEqual({ h1: 1 });
});
test('connecting the same two neurons twice keeps one wire and does not change the input', () => {
  const empty: Network = { wires: [] };
  const twice = addWire(addWire(empty, 'pathClear', 'walk'), 'pathClear', 'walk');
  expect(twice.wires).toEqual([{ from: 'pathClear', to: 'walk', weight: 1 }]);
  expect(empty.wires).toHaveLength(0);
});
test('changing or removing a wire touches only that wire', () => {
  const net = addWire(addWire({ wires: [] }, 'pathClear', 'walk'), 'rockAhead', 'jump');
  expect(setWeight(net, 'pathClear', 'walk', -2).wires).toEqual([{ from: 'pathClear', to: 'walk', weight: -2 }, { from: 'rockAhead', to: 'jump', weight: 1 }]);
  expect(removeWire(net, 'pathClear', 'walk').wires).toEqual([{ from: 'rockAhead', to: 'jump', weight: 1 }]);
  expect(net.wires[0].weight).toBe(1);
});

describe('resetting the connections', () => {
  const level = (id: number) => LEVELS.find((l) => l.id === id)!;
  test('starts with nothing, or with what the level gives', () => {
    expect(startOf(level(1))).toEqual({ wires: [] });
    expect(startOf(level(9))).toBe(level(9).start);
  });
  test('an untouched network has nothing to reset, whatever the order of its connections', () => {
    const { wires } = startOf(level(9));
    expect(sameNetwork(startOf(level(9)), { wires: [...wires].reverse(), thresholds: { h1: 1 } })).toBe(true);
  });
  test('every change counts: a connection, its weight, a threshold', () => {
    const a: Network = { wires: [{ from: 'dry', to: 'water', weight: 1 }] };
    expect(sameNetwork({ wires: [] }, a)).toBe(false);
    expect(sameNetwork(a, { wires: [{ from: 'dry', to: 'water', weight: -1 }] })).toBe(false);
    expect(sameNetwork(a, { wires: [{ from: 'dry', to: 'cover', weight: 1 }] })).toBe(false);
    expect(sameNetwork(a, { ...a, thresholds: { h1: 2 } })).toBe(false);
  });
});

describe('reachesAction', () => {
  const wire = (from: string, to: string, weight = 1) => ({ from, to, weight }) as never;
  test('a run is worth it only when a helping signal can arrive', () => {
    const can = (...wires: never[]) => reachesAction({ wires }, ['walk', 'jump']);
    expect(can()).toBe(false);
    expect(can(wire('pathClear', 'walk'))).toBe(true);
    expect(can(wire('gateClosed', 'walk', -1))).toBe(false);
    expect(can(wire('lampLeft', 'h1'))).toBe(false);
    expect(can(wire('h1', 'walk'))).toBe(false);
    expect(can(wire('lampLeft', 'h1'), wire('h1', 'walk'))).toBe(true);
  });
});
