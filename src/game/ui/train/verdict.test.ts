import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../levels';
import { look, startWorld } from '../../sim/run';
import { REWARDS } from '../../train/labs';
import { seeded } from '../../train/learn';
import { attempt, learnFrom, newLearner, type Points } from '../../train/reward';
import { foxVerdict, keyVerdict } from './verdict';

/** Trains 20 rabbits like the game does and collects what it says after `runs` tests each. */
function said(lab: 'fox' | 'key', points: Partial<Points>, runs = 1) {
  const level = LEVELS.find((l) => l.lab === lab)!, { start, attempts, rate, maxSteps } = REWARDS[lab], all = { ...start, ...points };
  return Array.from({ length: 20 }, (_, i) => {
    const rand = seeded(i + 1), dice = seeded(900);
    let l = newLearner(level);
    for (let n = 0; n < attempts; n++) l = learnFrom(level, l, attempt(level, l.policy, all, rand, { maxSteps }), rate);
    return Array.from({ length: runs }, () => { const e = attempt(level, l.policy, all, dice, { greedy: true, maxSteps: 40 }); return (lab === 'fox' ? foxVerdict : keyVerdict)(level, l.policy, all, e); });
  }).flat();
}

describe('30: what the game says fits what happened', () => {
  test('a patient rabbit is neither called scared nor brave', () => { const s = said('fox', { carrot: 5, fox: -5 }, 20), odd = s.filter((v) => v === 'foxScared' || v === 'foxBrave').length; expect(odd / s.length).toBeLessThan(0.03); });
  test('a brave one is called brave', () => expect(new Set(said('fox', { carrot: 10, step: -1 }, 10))).toEqual(new Set(['foxBrave', 'foxLost'])));
  test('points for steps: it says that waiting pays', () => expect(new Set(said('fox', { step: 1 }, 5))).toEqual(new Set(['foxDawdle'])));
  test('an expensive fox and no carrot: it is scared', () => expect(new Set(said('fox', { fox: -10 }, 5))).toEqual(new Set(['foxScared'])));
  test('the path is not clear while the fox is on it', () => {
    const level = LEVELS.find((l) => l.lab === 'fox')!, at = (fox: number) => look(level, { ...startWorld(level), x: level.foxAt! - 1, fox });
    expect(at(0)).toMatchObject({ pathClear: 0, foxAhead: 1 }); expect(at(1)).toMatchObject({ pathClear: 1, foxNear: 1 });
  });
});
describe('33: what the game says fits what happened', () => {
  test('only the carrot: never "without points"', () => { const s = said('key', { carrot: 5 }); expect(s).toContain('keyNone'); expect(s).not.toContain('rewardNone'); }, 60000);
  test('whoever rewards the gate is not told to reward it', () => { for (const p of [{ lock: 5 }, { lock: 10 }, { lock: 5, carrot: 10 }]) for (const v of said('key', p)) expect(['keyWon', 'keyAfter', 'keyAgain']).toContain(v); }, 60000);
  test('no points at all', () => expect(new Set(said('key', {}))).toEqual(new Set(['rewardNone'])));
});
