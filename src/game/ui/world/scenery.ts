// Where trees, bushes, mushrooms and flowers stand: every level is composed like a poster, not scattered.
// The recipe: one big tree that catches the eye (never in the middle), smaller ones leaning on it, a family of mushrooms
// in front as a counterweight, and calm meadow around the rabbit and the carrot. Wide empty corners get one thing from decor.ts
// that suits the level (a school, a harvest, post); never one that could be taken for a part of the task.
import type { Decor } from './decor';

export type Plant = 'blossom' | 'deep' | 'fresh' | 'bush' | 'shrub' | 'rose' | 'red' | 'orange' | 'white' | 'pink' | 'lilac' | 'yellow';
/** z < 0: behind the path, z > 0: in front of it. Size: 1 is normal; for flowers it is their number. */
export type Item = readonly [what: Plant | Decor, x: number, z: number, size: number];
/** `length` = of the path it was made for; on any other path the plants are scattered as before. */
interface Scene { length: number; items: readonly Item[] }
const scene = (length: number, ...items: Item[]): Scene => ({ length, items });

export const SCENERY: Record<number, Scene> = {
  1: scene(7, ['blossom', 3.5, -1.85, 1.7], ['fresh', 4.75, -1.5, 0.95], ['rose', 2.5, -1.35, 0.75], ['red', 1.6, 1.3, 1.45], ['white', 2.5, 1.45, 9], ['pink', 4.1, -1.05, 5], ['stump', 4.9, 1.3, 0.95]),
  2: scene(10, ['deep', 6.1, -1.85, 1.7], ['fresh', 7.35, -1.6, 1.1], ['blossom', 4.9, -1.5, 0.95], ['shrub', 3.4, -1.5, 0.75], ['red', 2.6, 1.35, 1.45], ['white', 3.6, 1.45, 9], ['yellow', 7.4, 1.3, 6]),
  3: scene(9, ['fresh', 3.5, -1.85, 1.65], ['blossom', 4.8, -1.65, 1.05], ['bush', 5.8, -1.45, 0.7], ['orange', 5.6, 1.35, 1.45], ['pink', 4.6, 1.45, 9], ['white', 1.5, 1.2, 5]),
  4: scene(11, ['blossom', 4.4, -1.85, 1.75], ['deep', 3.1, -1.5, 1.05], ['fresh', 5.7, -1.5, 0.95], ['shrub', 7, -1.6, 0.75], ['red', 7.4, 1.35, 1.45], ['lilac', 6.4, 1.45, 9]),
  5: scene(9, ['deep', 4.5, -1.85, 1.7], ['blossom', 5.75, -1.5, 1], ['bush', 3.4, -1.45, 0.8], ['orange', 1.8, 1.35, 1.45], ['white', 2.8, 1.45, 9], ['log', 6.3, 1.4, 1]),
  6: scene(11, ['blossom', 6, -1.9, 1.7], ['deep', 7.25, -1.55, 1.1], ['shrub', 4.9, -1.45, 0.85], ['red', 4.1, 1.35, 1.45], ['yellow', 5.1, 1.45, 9], ['pink', 2.6, -1.2, 5], ['stump', 8.2, 1.35, 1.05]),
  7: scene(10, ['blossom', 2.9, -1.85, 1.55], ['shrub', 3.85, -1.4, 0.7], ['fresh', 9, -1.7, 1.25], ['red', 1.4, 1.35, 1.45], ['white', 2.4, 1.45, 9], ['lilac', 8, 1.35, 6]),
  8: scene(11, ['deep', 3.4, -1.9, 1.65], ['fresh', 4.7, -1.55, 1.05], ['blossom', 10, -1.7, 1.2], ['orange', 4.6, 1.35, 1.45], ['white', 3.6, 1.45, 9]),
  9: scene(14, ['blossom', 5.7, -1.9, 1.75], ['deep', 7, -1.55, 1.05], ['shrub', 4.5, -1.45, 0.85], ['fresh', 12.9, -1.65, 1.25], ['red', 3, 1.35, 1.5], ['white', 4.1, 1.45, 10], ['pink', 12, 1.35, 6], ['log', 6.7, 1.4, 1.1]),
  10: scene(9, ['deep', 8, -1.7, 1.45], ['bush', 6.8, -1.9, 0.75], ['blossom', 3.5, -1.8, 1.35], ['shrub', 4.5, -1.5, 0.65], ['red', 1.8, 1.35, 1.45], ['white', 2.8, 1.45, 9], ['lilac', 6.4, 1.4, 6]),
  11: scene(8, ['blossom', 4.4, -2, 1.6], ['deep', 5.6, -1.85, 1], ['bush', 3.2, -1.9, 0.75], ['red', 1.4, 1.4, 1.45], ['white', 2.4, 1.55, 9]),
  12: scene(9, ['deep', 3.7, -1.95, 1.65], ['fresh', 2.5, -1.9, 1], ['rose', 4.9, -1.9, 0.8], ['orange', 5.4, 1.4, 1.45], ['yellow', 4.4, 1.55, 9]),
  13: scene(8, ['fresh', 2.9, -1.95, 1.5], ['blossom', 4.1, -1.9, 1.05], ['bush', 5.2, -1.95, 0.75], ['red', 4.8, 1.4, 1.45], ['white', 3.8, 1.55, 9]),
  14: scene(7, ['blossom', 5.9, -1.65, 1.5], ['deep', 2.5, -1.95, 1.05], ['shrub', 3.5, -1.95, 0.7], ['orange', 1.3, 1.4, 1.45], ['lilac', 2.3, 1.55, 9]),
  15: scene(8, ['deep', 4.2, -1.95, 1.7], ['blossom', 2.9, -1.9, 0.95], ['shrub', 5.5, -1.9, 0.75], ['red', 2.4, 1.4, 1.45], ['white', 3.4, 1.55, 9]),
  16: scene(9, ['blossom', 5, -1.95, 1.65], ['fresh', 3.7, -1.9, 1.05], ['bush', 6.2, -1.9, 0.7], ['orange', 6.2, 1.4, 1.45], ['yellow', 5.2, 1.55, 9]),
  17: scene(9, ['fresh', 4.1, -1.95, 1.6], ['deep', 5.4, -1.9, 1.1], ['rose', 3, -1.9, 0.7], ['red', 1.5, 1.4, 1.45], ['pink', 2.5, 1.55, 9]),
  18: scene(17, ['blossom', 4, -1.9, 1.9], ['deep', 5.3, -1.55, 1.15], ['shrub', 2.8, -1.45, 0.85], ['fresh', 10.2, -1.9, 1.6], ['bush', 11.4, -1.75, 0.85], ['red', 2.6, 1.35, 1.6], ['white', 3.8, 1.45, 10], ['orange', 10.4, 1.4, 1.4], ['yellow', 11.4, 1.5, 8], ['well', 14, -1.95, 1.1]),
  19: scene(9, ['fresh', 3.2, -2, 1.5], ['deep', 2.1, -1.95, 0.95], ['blossom', 8, -1.7, 1.3], ['orange', 5.6, 1.4, 1.45], ['white', 4.6, 1.5, 9], ['barrow', 1.8, 1.45, 1.05], ['basket', 2.95, 1.5, 0.95]),
  20: scene(9, ['deep', 8, -1.7, 1.35], ['rose', 4.3, -2, 0.85], ['shrub', 5.2, -2, 0.65], ['red', 2.2, 1.35, 1.6], ['yellow', 3.3, 1.45, 10], ['can', 6.5, 1.4, 1.05]),
  21: scene(6, ['blossom', 3.5, -1.95, 1.5], ['deep', 5.05, -1.7, 0.95], ['red', 4.5, 1.3, 1.3], ['white', 3.9, 1.65, 6]),
  22: scene(9, ['deep', 5.4, -2, 1.55], ['blossom', 4.2, -1.95, 1], ['bush', 6.6, -1.95, 0.7], ['orange', 1.7, 1.35, 1.45], ['lilac', 2.7, 1.45, 9], ['mailbox', 6.3, 1.4, 1.1]),
  23: scene(10, ['blossom', 9, -1.7, 1.35], ['deep', 4.4, -2, 1.55], ['bush', 5.6, -2, 0.8], ['red', 6.6, 1.35, 1.45], ['white', 5.6, 1.45, 9]),
  24: scene(10, ['deep', 5.3, -1.85, 1.7], ['blossom', 6.55, -1.5, 1], ['rose', 4.2, -1.45, 0.8], ['white', 2.6, 1.55, 9], ['yellow', 6.8, 1.55, 6], ['stump', 8, 1.4, 1.05]),
  25: scene(10, ['blossom', 3.7, -1.9, 1.75], ['fresh', 5, -1.55, 1.05], ['bush', 6.1, -1.45, 0.7], ['lilac', 6.4, 1.55, 10], ['board', 7.5, -1.7, 1.1], ['books', 2.9, 1.45, 1.4]),
  26: scene(10, ['fresh', 5.9, -1.9, 1.7], ['deep', 4.6, -1.55, 1.1], ['shrub', 7, -1.5, 0.7], ['blossom', 2.7, -1.75, 0.95], ['pink', 2.4, 1.55, 10], ['log', 6.6, 1.45, 1.1]),
  27: scene(10, ['blossom', 4.1, -1.95, 1.7], ['deep', 8.9, -1.7, 1.3], ['white', 5, 1.55, 10], ['yellow', 1.5, 1.45, 5], ['hive', 7.3, 1.4, 1.05]),
  28: scene(9, ['blossom', 4.5, -1.85, 1.75], ['deep', 5.8, -1.65, 1.15], ['fresh', 3.3, -1.65, 1.05], ['orange', 5.6, 1.35, 1.45], ['white', 4.6, 1.45, 9], ['pumpkins', 2.75, 1.25, 1.05]),
  29: scene(8, ['fresh', 3.5, -1.85, 1.6], ['blossom', 4.8, -1.65, 1.1], ['bush', 2.6, -1.45, 0.65], ['red', 4.4, 1.35, 1.45], ['yellow', 3.4, 1.45, 9], ['hive', 6.2, -1.65, 1.05]),
  30: scene(8, ['deep', 2.9, -1.85, 1.6], ['shrub', 3.9, -1.5, 0.65], ['blossom', 7, -1.7, 1.25], ['red', 1.8, 1.4, 1.45], ['white', 2.8, 1.5, 9], ['log', 6.3, 1.45, 0.85]),
  31: scene(14, ['deep', 5.2, -1.9, 1.75], ['blossom', 6.5, -1.55, 1.1], ['fresh', 3.9, -1.55, 1], ['bush', 2.7, -1.45, 0.7], ['fresh', 12.9, -1.65, 1.25], ['orange', 2.4, 1.35, 1.5], ['white', 3.5, 1.45, 10], ['pink', 12, 1.35, 6], ['board', 7.75, -1.7, 1.2], ['books', 6.2, 1.45, 1.5]),
  32: scene(11, ['blossom', 5.4, -1.8, 1.7], ['deep', 6.7, -1.6, 1.15], ['fresh', 4.2, -1.55, 1], ['shrub', 8.2, -1.6, 0.75], ['white', 2.8, -1.3, 8], ['picnic', 9.3, -1.5, 1.05]),
  33: scene(12, ['deep', 6.2, -1.85, 1.8], ['blossom', 7.5, -1.6, 1.15], ['fresh', 4.9, -1.55, 1.05], ['orange', 6.4, 1.35, 1.5], ['lilac', 5.3, 1.45, 10], ['white', 8.8, 1.4, 6], ['pumpkins', 2.8, 1.25, 1.05]),
  34: scene(9, ['blossom', 4.7, -1.85, 1.7], ['deep', 3.4, -1.55, 1.05], ['shrub', 5.9, -1.5, 0.7], ['red', 2.4, 1.35, 1.45], ['white', 3.4, 1.45, 9], ['lilac', 6.6, 1.4, 6]),
};
