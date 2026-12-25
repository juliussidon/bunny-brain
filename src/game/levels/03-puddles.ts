import type { Level } from '../sim/types';

export const puddles: Level = {
  id: 3,
  title: { de: 'Steine und Pfützen', en: 'Rocks and puddles' },
  goal: {
    de: 'Jetzt gibt es auch Pfützen. Bring Mochi trocken ans Ziel.',
    en: 'Now there are puddles too. Get Mochi to the carrot dry.',
  },
  idea: {
    de: 'Ein Netz kann Ähnliches gleich behandeln oder genau unterscheiden. Das entscheiden die Verbindungen.',
    en: 'A network can treat similar things alike or tell them apart. The connections decide.',
  },
  coach: [
    {
      at: 'neuron:puddleAhead',
      text: { de: 'Neu: Pfützen haben ihre eigene Wahrnehmung. Sie darf zu einer anderen Aktion führen als Steine, oder zur selben.', en: 'New: puddles have their own sense. It may lead to a different action than rocks, or to the same one.' },
    },
  ],
  learned: {
    de: 'Zwei Signale dürfen zur selben Aktion führen. So fasst ein Netz zusammen, was für die Entscheidung gleich ist.',
    en: 'Two signals may lead to the same action. That is how a network groups what is the same for its decision.',
  },
  tips: [
    { de: 'Schau auf alle drei Spuren: Was liegt dort, wo Mochi nach dem Ausweichen landet?', en: 'Look at all three lanes: what is waiting where Mochi ends up after a sidestep?' },
    { de: 'Über Steine und Pfützen kann Mochi springen.', en: 'Mochi can jump over both rocks and puddles.' },
    { de: '„Weg frei“ zu „Gehen“, „Stein voraus“ und „Pfütze voraus“ beide zu „Springen“.', en: '“Path clear” to “Walk”, “Rock ahead” and “Puddle ahead” both to “Jump”.' },
  ],
  rows: [
    '....P...G',
    '..R..P..G',
    '.....R..G',
  ],
  senses: ['pathClear', 'rockAhead', 'puddleAhead'],
  actions: ['jump', 'walk', 'left', 'right'],
};
