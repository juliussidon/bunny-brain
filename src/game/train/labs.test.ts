import { describe, expect, test } from 'vitest';
import {
  BLANK, berries, BUSHES, DIAL, DIAL_STEPS, FIT, HIDDEN, HIDDEN_EXAMPLES, hiddenStart, hiddenStep, judge, judgeHidden, needed, passes, POOL, practise, SHOW_COUNT, TESTS, TRAY, WRONG_SIGNS, type Bush,
} from './labs';
import { seeded, type Shroom, type Weights } from './learn';
import { backprop, forward, makeMlp, type Mlp } from './mlp';

const all = (tests: Shroom[][], right: (s: Shroom) => boolean) => tests.every((t) => passes(right, t));
const none = (tests: Shroom[][], right: (s: Shroom) => boolean) => tests.every((t) => !passes(right, t));

test('24 to 26 share one rule: big and pale', () => {
  for (const s of [...POOL, ...DIAL_STEPS[2].list, ...TESTS.dials.flat(), ...TESTS.show.flat(), ...TESTS.signs.flat()]) expect(s.tasty).toBe(s.size > 0.5 && s.red < 0.5);
});
test('every test has 8 mushrooms or berries, and leaving everything or eating everything never passes', () => {
  for (const [lab, tests] of Object.entries(TESTS)) for (const t of tests) { expect(t).toHaveLength(8); const good = t.filter((s) => s.tasty).length; expect(Math.max(good, 8 - good)).toBeLessThan(needed(lab as 'dials')); }
});
describe('24 dials, one after the other', () => {
  const [mood, red, size] = DIAL_STEPS, range = (max: number) => Array.from({ length: (2 * max) / DIAL.step + 1 }, (_, i) => i * DIAL.step - max), moods = range(DIAL.bias), steps = range(DIAL.red), count = (list: Shroom[], right: (s: Shroom) => boolean) => list.filter(right).length;
  test('no step is solved before its slider is used', () => {
    expect(mood.list.some(judge(BLANK))).toBe(false);
    for (const bias of moods) expect(red.list.every(judge({ ...BLANK, bias }))).toBe(false);
  });
  test('every step can be solved, whatever was set before', () => {
    for (const bias of moods.filter((v) => v > 0)) expect(steps.some((r) => red.list.every(judge({ size: 0, red: r, bias })))).toBe(true);
    let ready = 0, tried = 0, passed = 0;
    for (const bias of moods) for (const r of steps) for (const s of steps) { const right = judge({ size: s, red: r, bias }); tried++; if (count(size.list, right) >= 6) { ready++; passed += TESTS.dials.filter((t) => count(t, right) >= 6).length / 3; } }
    expect(ready / tried).toBeGreaterThan(0.08);     // no needle in a haystack
    expect(passed / ready).toBeGreaterThan(0.9);     // "ready" may be trusted
  });
  test('neither the third step nor the test can be passed without the last slider', () => {
    for (const bias of moods) for (const r of steps) for (const t of [size.list, ...TESTS.dials]) expect(count(t, judge({ size: 0, red: r, bias }))).toBeLessThan(needed('dials'));
  });
  test('the values from the last tip work', () => expect(size.list.every(judge({ size: 6, red: -6, bias: -2 }))).toBe(true));
});
describe('25 showing three mushrooms', () => {
  const result = (list: Shroom[]) => judge(practise(list, BLANK, 0, FIT.steps));
  const combos = POOL.flatMap((a, i) => POOL.slice(i + 1).flatMap((b, j) => POOL.slice(i + j + 2).map((c) => [a, b, c])));
  test('one kind only never works; some mixed choices do, but not all', () => {
    expect(SHOW_COUNT).toBe(3);
    const mixed = combos.filter((c) => new Set(c.map((s) => s.tasty)).size === 2);
    for (const c of combos) if (!mixed.includes(c)) expect(none(TESTS.show, result(c))).toBe(true);
    const share = mixed.filter((c) => all(TESTS.show, result(c))).length / mixed.length;
    expect(share).toBeGreaterThan(0.25); expect(share).toBeLessThan(0.5);
  });
  test('one edible, one small pale and one big red mushroom: that idea works whichever ones are picked', () => {
    const good = POOL.filter((s) => s.tasty), small = POOL.filter((s) => s.size < 0.5 && s.red < 0.5), red = POOL.filter((s) => s.size > 0.5 && s.red > 0.5);
    const lists = good.flatMap((a) => small.flatMap((b) => red.map((c) => [a, b, c]))), fine = lists.filter((l) => all(TESTS.show, result(l))).length;
    expect(`${fine} of ${lists.length}`).toBe('32 of 32');
  });
  test('looking only at the size or only at the colour is not enough', () => {
    for (const t of TESTS.show) for (const w of [{ size: 9, red: 0, bias: -4.5 }, { size: 0, red: -9, bias: 4.5 }]) expect(t.filter(judge(w)).length).toBe(6);
  });
  test('the choice from the last tip works, with wrong answers it does not', () => {
    const tip = [POOL[0], POOL[1], POOL[7]];
    expect(all(TESTS.show, result(tip))).toBe(true);
    expect(none(TESTS.show, result(tip.map((s) => ({ ...s, tasty: !s.tasty }))))).toBe(true);
  });
  test('the tray shows every mushroom once', () => expect([...TRAY].sort((a, b) => a - b)).toEqual(POOL.map((_, i) => i)));
});
describe('26 wrong signs', () => {
  const flipped = (wrong: number[]) => judge(practise(POOL.map((s, i) => (wrong.includes(i) ? { ...s, tasty: !s.tasty } : s)), BLANK, 0, FIT.steps));
  test('fails with the wrong signs and passes once all are turned', () => {
    expect(none(TESTS.signs, flipped(WRONG_SIGNS))).toBe(true);
    expect(all(TESTS.signs, flipped([]))).toBe(true);
  });
  test('it takes all three: every sign left wrong is noticed in every test', () => {
    const [a, b, c] = WRONG_SIGNS, right = (wrong: number[]) => TESTS.signs.map((t) => t.filter(flipped(wrong)).length);
    for (const wrong of [[a], [b], [c], [a, b], [a, c], [b, c]]) for (const n of right(wrong)) expect(n).toBeLessThan(needed('signs'));
    expect(right([])).toEqual([8, 8, 8]);
  });
  test('turning correct signs instead does not help', () => { for (const i of [0, 5, 7]) expect(none(TESTS.signs, flipped([...WRONG_SIGNS, i]))).toBe(true); });
});
describe('27 neurons for two bushes', () => {
  const trained = (bush: Bush, n: number) => { let net = hiddenStart(n); for (let i = 0; i < HIDDEN.steps; i++) net = hiddenStep(bush, net, i); return net; };
  const nets = Object.fromEntries(BUSHES.map((b) => [b, [1, 2, 3, 4].map((n) => trained(b, n))])) as Record<Bush, Mlp[]>;
  test('backpropagation follows the slope of the error', () => {
    const net = makeMlp(3, seeded(9)), s = HIDDEN_EXAMPLES.blue[2], h = 1e-5, rate = 0.1;
    const loss = (n: typeof net) => { const { p } = forward(n, s); return -Math.log(s.tasty ? p : 1 - p); };
    const next = backprop(net, s, rate);
    const slope = (change: (n: typeof net, d: number) => void) => { const a = structuredClone(net), b = structuredClone(net); change(a, h); change(b, -h); return (loss(a) - loss(b)) / (2 * h); };
    net.out.forEach((_, i) => expect(next.out[i] - net.out[i]).toBeCloseTo(-rate * slope((n, d) => { n.out[i] += d; }), 6));
    net.hidden.forEach((w, i) => w.forEach((_, k) => expect(next.hidden[i][k] - w[k]).toBeCloseTo(-rate * slope((n, d) => { n.hidden[i][k] += d; }), 6)));
  });
  test('within the budget exactly three splits pass: 2+3, 2+4 and 3+3', () => {
    const wins: string[] = [];
    for (const r of [1, 2, 3, 4]) for (const b of [1, 2, 3, 4]) {
      if (r + b > HIDDEN.budget) continue;
      const right = judgeHidden({ red: nets.red[r - 1], blue: nets.blue[b - 1] }), passed = TESTS.hidden.filter((t) => t.filter(right).length >= needed('hidden')).length;
      expect([0, 3]).toContain(passed); // never a matter of luck
      if (passed) wins.push(`${r}+${b}`);
    }
    expect(wins).toEqual(['2+3', '2+4', '3+3']);
  });
  test('enough neurons really learn the rule, not just the test', () => {
    for (const [bush, n] of [['red', 2], ['red', 3], ['blue', 3], ['blue', 4]] as const) { const list = berries(bush, 200, 77, 0.4, 0.1); expect(list.filter((s) => forward(nets[bush][n - 1], s).p > 0.5 === s.tasty).length / 200).toBeGreaterThan(0.93); }
  });
});
