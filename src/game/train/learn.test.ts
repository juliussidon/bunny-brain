import { describe, expect, test } from 'vitest';
import { accuracy, errorOf, learn, makeShrooms, predict, seeded, type Weights } from './learn';

const FIRST_WEIGHTS: Weights = { size: -1.5, red: 1.5, bias: 0.2 }; // starts with a wrong opinion
const crossEntropy = (w: Weights, s: Parameters<typeof predict>[1]) => -Math.log(s.tasty ? predict(w, s) : 1 - predict(w, s));

describe('one learning step', () => {
  const [example] = makeShrooms(1, seeded(3));
  test('makes the error on that example smaller', () => {
    expect(errorOf(learn(FIRST_WEIGHTS, example, 0.5), example)).toBeLessThan(errorOf(FIRST_WEIGHTS, example));
  });
  test('is real gradient descent: every weight moves against the slope of the error', () => {
    const h = 1e-5, rate = 0.1, next = learn(FIRST_WEIGHTS, example, rate);
    for (const k of ['size', 'red', 'bias'] as const) {
      const slope = (crossEntropy({ ...FIRST_WEIGHTS, [k]: FIRST_WEIGHTS[k] + h }, example) - crossEntropy({ ...FIRST_WEIGHTS, [k]: FIRST_WEIGHTS[k] - h }, example)) / (2 * h);
      expect(next[k] - FIRST_WEIGHTS[k]).toBeCloseTo(-rate * slope, 6);
    }
  });
});
test('the examples contain both kinds and are clearly one or the other', () => {
  const all = makeShrooms(200, seeded(1)), tasty = all.filter((s) => s.tasty).length;
  expect(tasty).toBeGreaterThan(60); expect(tasty).toBeLessThan(140);
  for (const s of all) { expect(s.size).toBeGreaterThanOrEqual(0); expect(s.size).toBeLessThanOrEqual(1); expect(s.red).toBeGreaterThanOrEqual(0); expect(s.red).toBeLessThanOrEqual(1); }
});
test('the untrained rabbit is mostly wrong', () => {
  expect(accuracy(FIRST_WEIGHTS, makeShrooms(500, seeded(2)))).toBeLessThan(0.4);
});
test.each(Object.entries({ low: 0.3, medium: 1, high: 3 }))('learning rate "%s": judges new mushrooms well after training', (_, rate) => {
  for (let seed = 1; seed <= 20; seed++) {
    const examples = makeShrooms(40, seeded(seed));
    let w = FIRST_WEIGHTS;
    for (let i = 0; i < 400; i++) w = learn(w, examples[i % examples.length], rate);
    expect(accuracy(w, makeShrooms(500, seeded(seed + 1000)))).toBeGreaterThan(0.93);
  }
});
