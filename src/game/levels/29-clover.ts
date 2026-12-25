import type { Level } from '../sim/types';

export const clover: Level = {
  id: 29,
  title: { de: 'Der Schummler', en: 'The cheater' },
  goal: {
    de: 'Mochi soll über die Landbrücke zur Möhre. Unterwegs kann er Klee fressen, und der wächst sofort nach. Die Punkte sehen vernünftig aus. Trainiere ihn und schau, was passiert.',
    en: 'Mochi should cross the land bridge to the carrot. On the way he can eat clover, and it grows back at once. The points look sensible. Train him and see what happens.',
  },
  idea: {
    de: 'Mochi will nicht ans Ziel. Er will Punkte. Das ist nicht immer dasselbe.',
    en: 'Mochi does not want to arrive. He wants points. That is not always the same.',
  },
  learned: {
    de: 'Das nennt man Reward Hacking: Eine KI findet einen Weg zu Punkten, den niemand gemeint hat. Ein Boot im Computerspiel fuhr so endlos im Kreis, statt das Rennen zu beenden.',
    en: 'This is called reward hacking: an AI finds a way to points that nobody intended. A boat in a video game went round in circles forever instead of finishing the race.',
  },
  tips: [
    { de: 'Womit sammelt er mehr Punkte: einmal Möhre oder immer wieder Klee?', en: 'What earns him more points: one carrot, or clover again and again?' },
    { de: 'Klee mit Minus geht auch. Aber nur, wenn das Wasser ebenfalls Punkte kostet. Sonst hört er lieber früh auf.', en: 'A minus for clover works too. But only if the water costs points as well. Otherwise he would rather stop early.' },
    { de: 'Kein Punkt für Klee, Plus für die Möhre.', en: 'No points for clover, plus for the carrot.' },
  ],
  lab: 'clover',
  rows: [
    '..K....G',
    '..K....G',
    '..K....G',
  ],
  edges: { left: 'stream', right: 'stream' },
  senses: ['pathClear', 'cloverHere'],
  actions: ['left', 'right', 'eat', 'walk'],
};
