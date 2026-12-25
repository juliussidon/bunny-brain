// The training levels without graphics: examples, tests and learning. Everything here is really calculated;
// labs.test.ts checks that sensible choices pass and bad ones fail.
import type { Lab } from '../sim/types';
import { isRight, learn, RULES, seeded, type Shroom, type Weights } from './learn';
import { backprop, forward, makeMlp, type Mlp } from './mlp';
import type { Points } from './reward';

export const PASS = 7;                                               // of 8 test mushrooms
/** By hand: three hearts, two mistakes are survived. With wrong signs, or too few neurons for one bush, most are still right, so there all 8 count. */
export const needed = (lab: Lab) => (lab === 'dials' ? 6 : lab === 'signs' || lab === 'hidden' ? 8 : PASS);
export const HEARTS = 3;
export const BLANK: Weights = { size: 0, red: 0, bias: 0 };          // knows nothing: 50 % for every mushroom

export const passes = (right: (s: Shroom) => boolean, test: Shroom[]) => test.filter(right).length >= PASS;
export const judge = (w: Weights) => (s: Shroom) => isRight(w, s);
const shuffled = <T>(list: T[], rand: () => number) => list.map((v) => ({ v, k: rand() })).sort((a, b) => a.k - b.k).map(({ v }) => v);

// ---------- 24: turning the weights by hand. Edible = big and pale, as everywhere ----------
const DIAL_KINDS = { good: [1, 0], red: [1, 1], small: [0, 0] } as const; // size, redness
/** Clearly small or large, clearly pale or red: nobody has to guess what a mushroom counts as. */
function clear(kinds: (keyof typeof DIAL_KINDS)[], seed: number): Shroom[] {
  const r = seeded(seed), value = (high: number) => (high ? 0.8 : 0.05) + r() * 0.15;
  return kinds.map((k) => ({ size: value(DIAL_KINDS[k][0]), red: value(DIAL_KINDS[k][1]), tasty: k === 'good' }));
}
/** Red and size reach further than the mood, so even the highest mood can be outweighed. */
export const DIAL: Record<keyof Weights, number> & { step: number } = { bias: 6, red: 8, size: 8, step: 0.5 };
/** One slider after the other, each with the mushrooms that need it. */
export const DIAL_STEPS: { key: keyof Weights; list: Shroom[] }[] = [
  { key: 'bias', list: clear(['good', 'good', 'good', 'good'], 1) },
  { key: 'red', list: clear(['good', 'red', 'good', 'red', 'red', 'good', 'red', 'good'], 2) },
  // Every small one is exactly as pale as a big one, so without the size slider at most 5 are right
  { key: 'size', list: [[0.8, 0.2], [0.2, 0.05], [0.95, 0.8], [0.9, 0.1], [0.1, 0.2], [0.05, 0.1], [0.95, 0.05], [0.8, 0.95]].map(([size, red]) => ({ size, red, tasty: size > 0.5 && red < 0.5 })) },
];

// ---------- 25 and 26 ----------
/** Four shades of red, three sizes each. */
export const POOL: Shroom[] = (() => {
  const r = seeded(8);
  return [0.08, 0.28, 0.72, 0.92].flatMap((red) => [0.12, 0.72, 0.92].map((size) => ({ size: size + (r() - 0.5) * 0.08, red: red + (r() - 0.5) * 0.06, tasty: red < 0.5 && size > 0.5 })));
})();
/** Order on the screen, so that the rule is not given away by neat rows. */
export const TRAY = [7, 0, 9, 5, 2, 10, 3, 8, 1, 6, 4, 11];
export const SHOW_COUNT = 3;
export const WRONG_SIGNS = [1, 3, 6];
export const FIT = { rate: 1.5, steps: 800 };
/** Practises the same examples again and again, one at a time and in mixed order. */
export function practise(list: Shroom[], w: Weights, from: number, to: number): Weights {
  const stride = list.length === POOL.length ? 5 : 1;
  for (let i = from; list.length && i < to; i++) w = learn(w, list[(i * stride) % list.length], FIT.rate);
  return w;
}

/** Three different tests per level, used in turn. */
export const poolTest = (seed: number): Shroom[] => {
  const r = seeded(seed);
  return shuffled(([[1, 0], [1, 0], [1, 0], [1, 0], [0, 0], [0, 0], [1, 1], [1, 1]] as const).map(([big, red]) => ({ size: big * 0.7 + r() * 0.28, red: red * 0.7 + r() * 0.28, tasty: !!big && !red })), r);
};
/** Three edible, three small ones just as pale, two red. */
const dialTest = (seed: number): Shroom[] => {
  const r = seeded(seed), pale = [0.05, 0.1, 0.15].map((v) => v + r() * 0.05), big = () => 0.85 + r() * 0.1;
  return shuffled([...pale.map((red) => ({ size: big(), red, tasty: true })), ...pale.map((red) => ({ size: 0.05 + r() * 0.1, red, tasty: false })), ...[0, 0].map(() => ({ size: big(), red: big(), tasty: false }))], r);
};
/** First three red berries, then five blue ones: every way of being good or bad comes once. */
export const berryTest = (seed: number): Shroom[] => {
  const r = seeded(seed), near = (c: number, w: number) => c + (r() * 2 - 1) * w, berry = (size: number, red: number, tasty: boolean, blue: boolean) => ({ size, red, tasty, blue });
  return [
    ...shuffled([berry(near(0.5, 0.4), near(0.5, 0.08), true, false), berry(near(0.5, 0.4), near(0.12, 0.08), false, false), berry(near(0.5, 0.4), near(0.88, 0.08), false, false)], r),
    ...shuffled([berry(near(0.5, 0.08), near(0.5, 0.08), true, true), berry(near(0.1, 0.06), near(0.5, 0.08), false, true), berry(near(0.92, 0.06), near(0.5, 0.08), false, true), berry(near(0.5, 0.08), near(0.1, 0.06), false, true), berry(near(0.5, 0.08), near(0.9, 0.06), false, true)], r),
  ];
};
const plain = [700, 701, 702].map(poolTest);
/** Chosen so that a single wrong sign is noticed (checked in labs.test.ts). */
const strict = [701, 702, 703].map(poolTest);
export const TESTS = {
  dials: [4, 5, 6].map(dialTest),
  show: plain, signs: strict,
  hidden: [300, 301, 302].map(berryTest),
};

// ---------- 27: how many neurons for which bush ----------
export type Bush = 'red' | 'blue';
export const BUSHES: Bush[] = ['red', 'blue'];
export const bushOf = (s: Shroom): Bush => (s.blue ? 'blue' : 'red');
/** `budget`: neurons for both bushes together. */
export const HIDDEN = { rate: 0.3, steps: 12000, budget: 6, max: 4 };
/** Good and bad berries in a fixed ratio, without borderline cases. */
export function berries(bush: Bush, count: number, seed: number, good: number, margin = 0.06): Shroom[] {
  const r = seeded(seed), list: Shroom[] = [], left = { good: Math.round(count * good), bad: count - Math.round(count * good) };
  while (list.length < count) {
    const size = r(), red = r(), score = (bush === 'blue' ? RULES.ripeBlue : RULES.ripe)(size, red), kind = score > 0 ? 'good' : 'bad';
    if (Math.abs(score) < margin || !left[kind]) continue;
    left[kind]--;
    list.push({ size, red, tasty: score > 0, blue: bush === 'blue' });
  }
  return shuffled(list, r);
}
export const HIDDEN_EXAMPLES: Record<Bush, Shroom[]> = { red: berries('red', 72, 7, 0.45), blue: berries('blue', 72, 7, 0.4) };
export const hiddenStart = (neurons: number): Mlp => makeMlp(neurons, seeded(8));
export const hiddenStep = (bush: Bush, net: Mlp, i: number): Mlp => backprop(net, HIDDEN_EXAMPLES[bush][i % HIDDEN_EXAMPLES[bush].length], HIDDEN.rate);
export const judgeHidden = (nets: Record<Bush, Mlp>) => (s: Shroom) => forward(nets[bushOf(s)], s).p > 0.5 === s.tasty;

// ---------- 28 to 34: learning by reward ----------
export type RewardLab = Extract<Lab, 'reward' | 'clover' | 'fox' | 'school' | 'race' | 'key' | 'abroad'>;
export interface RewardSetup {
  /** What the player can give points for. */
  choices: Partial<Record<keyof Points, number[]>>;
  start: Points;
  attempts: number;
  rate: number;
  /** Longest attempt during training (20 if missing). */
  maxSteps?: number;
  /** Tiles where a flag can stand. */
  flags?: number[];
  /** Points of the other rabbit. */
  rival?: Points;
}
export const MAX_FLAGS = 3;
export const REWARDS: Record<RewardLab, RewardSetup> = {
  reward: { choices: { carrot: [-5, 0, 5], bump: [-5, 0, 5], step: [-1, 0, 1] }, start: { carrot: 0, bump: 0, step: 0 }, attempts: 400, rate: 0.35 },
  clover: { choices: { carrot: [-5, 0, 5], clover: [-5, 0, 5], bump: [-5, 0, 5] }, start: { carrot: 5, clover: 5, bump: -5, step: 0 }, attempts: 600, rate: 0.15 },
  fox: { choices: { carrot: [0, 5, 10], fox: [-10, -5, 0], step: [-1, 0, 1] }, start: { carrot: 0, fox: 0, step: 0, bump: -5 }, attempts: 1500, rate: 0.05 },
  school: { choices: {}, start: { carrot: 5, flag: 5, bump: 0, step: 0 }, attempts: 300, rate: 0.35, flags: [1, 2, 4, 6, 7, 8, 11, 12] },
  race: { choices: { carrot: [0, 5, 10], bump: [-5, 0, 5], step: [-1, 0, 1] }, start: { carrot: 0, bump: 0, step: 0 }, attempts: 500, rate: 0.2, rival: { carrot: 0, bump: -5, step: 1 } },
  key: { choices: { key: [0, 5, 10], lock: [0, 5, 10], carrot: [0, 5, 10] }, start: { carrot: 0, key: 0, lock: 0, bump: 0, step: 0 }, attempts: 1000, rate: 0.15, maxSteps: 26 },
  abroad: { choices: {}, start: { carrot: 5, bump: -5, step: 0 }, attempts: 600, rate: 0.2 },
};
export const FOX_TRIES = 3;
/** The grey rabbit always practises the same way, so it is the same opponent every time. */
export const RIVAL_SEED = 1;
