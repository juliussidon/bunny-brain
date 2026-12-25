// The paths of level 34.

/** A path is a row of features. R rock, P puddle; l and r = a hedge that is only open in the left or right lane, m = only in the middle. */
export const pathOf = (features: string): string[] => [0, 1, 2].map((lane) => [...features].map((c) => {
  const open = ({ l: 0, m: 1, r: 2 } as Record<string, number>)[c];
  return open === undefined ? c : open === lane ? '.' : 'H';
}).join(''));
/** The player picks PICK_ROUTES of these to practise on … */
export const ROUTES = ['..R..R..G', '..P..l..G', '..l..R..G', '..r..P..G', '..R..r..G', '..P..P..G'];
export const PICK_ROUTES = 3;
/** … and one of these, never seen before, is the test. Each contains everything: rock, puddle, gap on the left and on the right (after a side lane, m is on the other side). */
export const FOREIGN = ['..R..l..P..m.G', '..P..r..R..m.G', '..r..R..m..P.G'];
