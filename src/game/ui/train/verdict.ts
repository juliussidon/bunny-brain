// Which message fits a finished test. Pure, so that tests can compare it with what really happened.
import type { Level } from '../../sim/types';
import { choice, type Episode, type Points, type Policy } from '../../train/reward';

export type FoxVerdict = 'foxBrave' | 'foxCareful' | 'foxFree' | 'foxLost' | 'foxDawdle' | 'foxScared';
export function foxVerdict(level: Level, policy: Policy, points: Points, run: Episode): FoxVerdict {
  if (run.won) {
    if (run.steps.some((s) => s.action === 'wait')) return 'foxCareful';
    // Not waiting is only brave if he would have gone with the fox close by, too
    return choice(level, policy, { pathClear: 1, foxNear: 1 }) === 'wait' ? 'foxFree' : 'foxBrave';
  }
  if (run.steps.at(-1)!.hit === 'fox') return 'foxLost';
  return points.step > 0 ? 'foxDawdle' : 'foxScared';
}

export type KeyVerdict = 'keyWon' | 'rewardNone' | 'keyNone' | 'keyCheat' | 'keyForgot' | 'keyAfter' | 'keyAgain' | 'keyLost';
export function keyVerdict(level: Level, policy: Policy, points: Points, run: Episode): KeyVerdict {
  if (Object.values(policy).every((v) => !v)) return points.carrot || points.key || points.lock ? 'keyNone' : 'rewardNone';
  if (run.won) return 'keyWon';
  const last = run.steps.at(-1)!, gate = level.rows.find((r) => r.includes('L'))!.indexOf('L');
  if (run.circles && last.event === 'grabbed' && points.key) return 'keyCheat';
  if (last.x >= gate && !points.carrot) return 'keyAfter';
  if (points.lock) return 'keyAgain';
  return last.hit === 'lock' ? 'keyForgot' : 'keyLost';
}
