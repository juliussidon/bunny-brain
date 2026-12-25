import { describe, expect, test } from 'vitest';
import { LEVELS } from '../levels';
import { runLevel } from './run';
import type { Level, Network, Wire } from './types';

/** Short notation: 'pathClear>walk' or 'gateClosed>walk:-1' */
const net = (...wires: string[]): Network => ({ wires: wires.map((w) => {
  const [ends, weight = '1'] = w.split(':'); const [from, to] = ends.split('>');
  return { from, to, weight: Number(weight) } as Wire;
}) });
const text = { de: '-', en: '-' };
const world = (rows: string | string[], extra: Partial<Level> = {}): Level => ({
  id: 99, title: text, goal: text, idea: text, learned: text, tips: [], rows: [rows].flat(),
  senses: ['pathClear', 'rockAhead', 'puddleAhead', 'streamAhead', 'crateAhead', 'crateRoom', 'wallAhead', 'gateClosed', 'leftFree', 'rightFree', 'lampLeft', 'lampRight', 'always'],
  actions: ['jump', 'push', 'walk', 'left', 'right'], ...extra,
});
const last = (level: Level, n: Network) => runLevel(level, n).steps.at(-1);

describe('walking and jumping', () => {
  test('without a wire for the rock, the rabbit stops in front of it', () => {
    expect(runLevel(LEVELS[1], net('pathClear>walk'))).toMatchObject({ won: false, reason: 'noSignal' });
    expect(last(LEVELS[1], net('pathClear>walk'))).toMatchObject({ x: 2, toX: 2, event: 'gaveUp', action: null });
  });
  test('walking into a rock is a bump', () => {
    expect(last(world('.RG'), net('always>walk'))).toMatchObject({ toX: 0, event: 'bumped', hit: 'rock' });
  });
  test('jumping crosses a rock or puddle, or one tile on a clear path', () => {
    expect(runLevel(world('.R.G'), net('always>jump')).steps.map((s) => s.toX)).toEqual([2, 3]);
    expect(runLevel(world('.P.G'), net('always>jump')).won).toBe(true);
  });
  test('walking into a puddle ends the run in the water', () => {
    expect(last(world('.P.G'), net('always>walk'))).toMatchObject({ toX: 1, event: 'fell', hit: 'puddle' });
  });
  test('a stream of two tiles is too wide to jump', () => {
    expect(last(world('.SS.G'), net('always>jump'))).toMatchObject({ toX: 2, event: 'fell', hit: 'stream' });
  });
});
describe('gates', () => {
  const level = world('...G', { gates: { 1: 'CCO' } });
  test('waits at a closed gate and walks through once it is open', () => {
    expect(runLevel(level, net('always>walk', 'gateClosed>walk:-1')).steps.map((s) => s.event)).toEqual(['waiting', 'waiting', 'moved', 'moved', 'won']);
  });
  test('neither walking nor jumping gets through a closed gate', () => {
    expect(last(level, net('always>walk'))).toMatchObject({ event: 'bumped', hit: 'gate' });
    expect(last(level, net('always>jump'))).toMatchObject({ event: 'bumped', hit: 'gate' });
  });
  test('does not wait forever', () => {
    const run = runLevel(world('...G', { gates: { 1: 'C' } }), net('always>walk', 'gateClosed>walk:-1'));
    expect(run).toMatchObject({ won: false, reason: 'waiting' });
    expect(run.steps.length).toBeLessThanOrEqual(8);
  });
  test('an empty network gives up at once', () => {
    expect(runLevel(level, net()).steps).toHaveLength(1);
  });
});
describe('crates', () => {
  test('a pushed crate moves on, falls into the stream and becomes a stepping stone', () => {
    const run = runLevel(world('.C.SS.G'), net('pathClear>walk', 'crateAhead>push', 'streamAhead>jump'));
    expect(run.steps.slice(0, 2).map((s) => s.crate)).toEqual([{ from: 1, to: 2, sinks: false }, { from: 2, to: 3, sinks: true }]);
    expect(run.steps.map((s) => s.toX)).toEqual([1, 2, 3, 5, 6]);
    expect(run.won).toBe(true);
  });
  test('pushing against something solid or thin air does not help', () => {
    expect(last(world('.CRG'), net('always>push'))).toMatchObject({ toX: 0, event: 'strained' });
    expect(last(world('..G'), net('always>push'))).toMatchObject({ toX: 0, event: 'strained' });
  });
  test('jumping crosses a crate, or lands on it when there is no room behind', () => {
    expect(last(world('.C.G'), net('always>jump'))).toMatchObject({ event: 'won' });
    expect(runLevel(world('.C..G', { ledgeFrom: 2 }), net('always>jump')).steps.map((s) => [s.toX, s.toY])).toEqual([[1, 1], [2, 2], [3, 2], [4, 2]]);
  });
  test('the ledge is too high to reach from the ground', () => {
    expect(last(world('...G', { ledgeFrom: 1 }), net('always>jump'))).toMatchObject({ event: 'bumped', hit: 'wall' });
  });
});
test('a lily pad holds only with the right mushrooms glowing', () => {
  const go = (lamps: string, holds: string[]) => last(world('.G', { lamps: { 1: [lamps] }, holds }), net('always>walk'));
  expect(go('11', ['11'])?.event).toBe('won');
  expect(go('01', ['11'])).toMatchObject({ event: 'fell', hit: 'lily' });
  expect(go('110', ['110', '001'])?.event).toBe('won');
  expect(go('001', ['110', '001'])?.event).toBe('won');
  expect(go('010', ['110', '001'])?.event).toBe('fell');
  expect(go('00', ['00', '11'])?.event).toBe('won');
});
describe('lanes', () => {
  test('the rabbit starts in the middle and sidesteps one lane', () => {
    const run = runLevel(world(['....G', '.R..G', '....G']), net('pathClear>walk', 'rockAhead>left'));
    expect(run.steps.map((s) => [s.lane, s.toLane, s.toX])).toEqual([[1, 0, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3], [0, 0, 4]]);
    expect(run.won).toBe(true);
    expect(runLevel(world(['....G', '.R..G', '....G']), net('pathClear>walk', 'rockAhead>right')).steps[0]).toMatchObject({ toLane: 2, event: 'moved' });
  });
  test('sidestepping off the path, into a rock or into water fails', () => {
    expect(last(world('...G'), net('always>left'))).toMatchObject({ event: 'bumped', hit: 'edge' });
    expect(last(world(['R..G', '...G', 'P..G']), net('always>left'))).toMatchObject({ toLane: 1, event: 'bumped', hit: 'rock' });
    expect(last(world(['R..G', '...G', 'P..G']), net('always>right'))).toMatchObject({ toLane: 2, event: 'fell', hit: 'puddle' });
  });
  test('a hedge is too tall to jump', () => {
    expect(last(world('.H.G'), net('always>jump'))).toMatchObject({ toX: 0, event: 'bumped', hit: 'hedge' });
  });
  test('"left free" looks beside the rabbit and one tile ahead', () => {
    const senses = (rows: string[]) => runLevel(world(rows), net()).steps[0].senses;
    expect(senses(['...G', '.H.G', '.H.G'])).toMatchObject({ leftFree: 1, rightFree: 0 });
    expect(senses(['R..G', '.H.G', '...G'])).toMatchObject({ leftFree: 0, rightFree: 1 });
    expect(senses(['...G'])).toMatchObject({ leftFree: 0, rightFree: 0 });
  });
  test('running back and forth is noticed at once', () => {
    const run = runLevel(world(['.H.G', '.H.G']), net('leftFree>left', 'always>right', 'always>left'));
    expect(run.won).toBe(false);
    const circles = runLevel(world(['.H.G', '.H.G', '...G'], { actions: ['left', 'right', 'walk'] }), net('rightFree>right', 'pathClear>left'));
    expect(circles).toMatchObject({ reason: 'circles' });
    expect(circles.steps.length).toBeLessThan(5);
  });
  test('a stone in the stream carries', () => {
    expect(runLevel(world('.oS.G'), net('pathClear>walk', 'streamAhead>jump')).won).toBe(true);
  });
});
test('same wiring, same run', () => {
  for (const level of LEVELS) expect(runLevel(level, net('always>walk', 'pathClear>walk'))).toEqual(runLevel(level, net('always>walk', 'pathClear>walk')));
});

describe('everyday stations', () => {
  const level = world('...G', { senses: ['dry', 'rain'], actions: ['water'], stations: { kind: 'beds', list: [{ seen: ['dry'], right: 'water' }, { seen: ['dry', 'rain'], right: null }] } });
  test('does the right thing at each station and passes the others', () => {
    const run = runLevel(level, net('dry>water', 'rain>water:-1'));
    expect(run.won).toBe(true);
    expect(run.steps.map((s) => s.event)).toEqual(['worked', 'passed', 'won']);
    expect(run.steps.at(-1)!.toX).toBe(3);
  });
  test('the first wrong decision ends the run on the spot', () => {
    expect(runLevel(level, net('dry>water'))).toMatchObject({ won: false, reason: 'mistake' });
    expect(last(level, net('dry>water'))).toMatchObject({ x: 1, toX: 1, event: 'mistake', action: 'water' });
    expect(runLevel(level, net())).toMatchObject({ won: false, reason: 'missed' });
  });
});
