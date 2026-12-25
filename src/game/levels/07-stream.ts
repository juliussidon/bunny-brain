import type { Level } from '../sim/types';

export const stream: Level = {
  id: 7,
  title: { de: 'Über den Bach', en: 'Across the stream' },
  goal: {
    de: 'Der Bach ist zwei Felder breit, zu weit für einen Sprung. Komm trotzdem hinüber.',
    en: 'The stream is two tiles wide, too far to jump. Get across anyway.',
  },
  idea: {
    de: 'Du gibst Mochi keinen Plan, nur Reaktionen. Aus einfachen Reaktionen entsteht kluges Verhalten.',
    en: 'You give Mochi no plan, only reactions. Simple reactions add up to clever behaviour.',
  },
  coach: [
    {
      at: 'neuron:crateAhead',
      text: { de: 'Neu: Mochi kann Kisten schieben. Was passiert wohl, wenn eine im Bach landet?', en: 'New: Mochi can push crates. What might happen when one lands in the stream?' },
    },
  ],
  learned: {
    de: 'Niemand hat Mochi gesagt, er soll eine Brücke bauen. Das Verhalten entsteht aus den Verbindungen.',
    en: 'Nobody told Mochi to build a bridge. The behaviour emerges from the connections.',
  },
  tips: [
    { de: 'Mochi braucht etwas im Wasser, auf dem er landen kann.', en: 'Mochi needs something in the water to land on.' },
    { de: 'Eine Kiste im Bach wird zum Trittstein. Oder du weichst ihr nach links aus.', en: 'A crate in the stream becomes a stepping stone. Or you can dodge it to the left.' },
    { de: '„Weg frei“ zu „Gehen“, „Kiste voraus“ zu „Schieben“ oder „Links“, „Bach voraus“ zu „Springen“.', en: '“Path clear” to “Walk”, “Crate ahead” to “Push” or “Left”, “Stream ahead” to “Jump”.' },
  ],
  rows: [
    '.....oS..G',
    '..C..SS..G',
  ],
  senses: ['pathClear', 'crateAhead', 'streamAhead'],
  actions: ['jump', 'push', 'walk', 'left'],
  features: ['blocking'],
};
