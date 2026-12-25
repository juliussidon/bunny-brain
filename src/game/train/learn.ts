// Real learning in miniature: one neuron, trained with gradient descent.
// It is the same method large networks use, only with 3 numbers instead of billions.

/** A mushroom as the network sees it: two values between 0 and 1, plus the right answer. */
/** `blue`: a berry from the blue bush; `red` is then its ripeness. */
export interface Shroom { size: number; red: number; tasty: boolean; blue?: boolean }
export interface Weights { size: number; red: number; bias: number }

/** Repeatable random numbers from 0 to 1 (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Above 0 = tasty. The network never gets to see the rule, only examples. */
export type Rule = (size: number, red: number) => number;
export const RULES = {
  /** big and pale */
  bigPale: (size, red) => size - red + 0.1,
  /** pale, and big ones may be a little redder */
  pale: (size, red) => 0.42 - red + 0.35 * (size - 0.5),
  /** red berries: neither green nor brown, size does not matter */
  ripe: (_, red) => (0.2 - Math.abs(red - 0.5)) * 1.6,
  /** blue berries: neither green nor brown, and neither small nor large */
  ripeBlue: (size, red) => Math.min(0.2 - Math.abs(red - 0.5), 0.22 - Math.abs(size - 0.5)) * 1.6,
} satisfies Record<string, Rule>;

/** Borderline cases are left out. */
export function makeShrooms(count: number, rand: () => number, rule: Rule = RULES.bigPale, margin = 0.12): Shroom[] {
  const list: Shroom[] = [];
  while (list.length < count) {
    const size = rand(), red = rand(), score = rule(size, red);
    if (Math.abs(score) > margin) list.push({ size, red, tasty: score > 0 });
  }
  return list;
}
/** New mushrooms for a test: as many tasty as inedible ones, in mixed order. */
export function makeTest(rand: () => number, rule: Rule, count = 8): Shroom[] {
  const pool = makeShrooms(count * 12, rand, rule), take = (tasty: boolean) => pool.filter((s) => s.tasty === tasty).slice(0, count / 2);
  return [...take(true), ...take(false)].map((s) => ({ s, k: rand() })).sort((a, b) => a.k - b.k).map(({ s }) => s);
}

/** How sure the network is that the mushroom is tasty, 0 to 1 (sigmoid). */
export const predict = (w: Weights, s: Shroom) => 1 / (1 + Math.exp(-(w.size * s.size + w.red * s.red + w.bias)));
export const isRight = (w: Weights, s: Shroom) => predict(w, s) > 0.5 === s.tasty;
/** Distance between the guess and the right answer, 0 to 1. */
export const errorOf = (w: Weights, s: Shroom) => Math.abs((s.tasty ? 1 : 0) - predict(w, s));
export const accuracy = (w: Weights, list: Shroom[]) => list.filter((s) => isRight(w, s)).length / list.length;

/** One learning step: every weight shifts against its share of the mistake. */
export function learn(w: Weights, s: Shroom, rate: number): Weights {
  const push = rate * ((s.tasty ? 1 : 0) - predict(w, s));
  return { size: w.size + push * s.size, red: w.red + push * s.red, bias: w.bias + push };
}
