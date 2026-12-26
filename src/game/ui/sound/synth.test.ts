import { expect, test } from 'vitest';
import { loudness } from './loudness';
import { cricket, crickets, RATE, SOUNDS, stream, type Stereo } from './synth';

const peak = ([l, r]: Stereo, from = 0, to = 1) => { let top = 0; for (const c of [l, r]) for (let i = Math.floor(from * c.length); i < to * c.length; i++) top = Math.max(top, Math.abs(c[i])); return top; };
test('every sound is clean: audible, never too loud, starts and ends in silence', () => {
  for (const [name, make] of [...Object.entries(SOUNDS), ['cricket', () => cricket(0)]] as [string, () => Stereo][]) {
    const s = make();
    expect(s[0].every(Number.isFinite), name).toBe(true);
    expect(peak(s), name).toBeGreaterThan(0.02); expect(peak(s), name).toBeLessThan(0.7);
    expect(Math.abs(s[0][0]), name).toBeLessThan(0.01); expect(Math.abs(s[0][s[0].length - 1]), name).toBeLessThan(0.001);
  }
});
test('the crate comes to rest without a knock', () => {
  const s = SOUNDS.crate(), long = s[0].length / RATE;
  expect(peak(s, 0.45 / long, 1)).toBeLessThan(peak(s, 0, 0.4 / long) * 0.75);
});
test('background sounds repeat without a click', () => {
  for (const make of [stream, crickets]) {
    const [l] = make(); let step = 0;
    for (let i = 1; i < l.length; i++) step = Math.max(step, Math.abs(l[i] - l[i - 1]));
    expect(Math.abs(l[0] - l[l.length - 1])).toBeLessThanOrEqual(step);
  }
});
test('the sounds fit together: winning is loudest, everyday sounds are soft, the background stays far below', () => {
  const loud = Object.fromEntries(Object.entries(SOUNDS).map(([name, make]) => [name, loudness(make())])), { won, start, missed, button, gate, ...rest } = loud;
  for (const v of [start, missed, ...Object.values(rest)]) { expect(won).toBeGreaterThan(v + 2); expect(v).toBeGreaterThan(-24); }
  for (const v of [button, gate]) for (const w of [start, missed]) expect(w).toBeGreaterThan(v + 4);
  for (const make of [stream, crickets, () => cricket(0), () => cricket(1)]) { const v = loudness(make()); expect(v).toBeLessThan(gate - 4); expect(v).toBeGreaterThan(-42); }
});
