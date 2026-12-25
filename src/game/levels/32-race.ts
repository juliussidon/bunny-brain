import type { Level } from '../sim/types';

export const race: Level = {
  id: 32,
  title: { de: 'Zwei Hasen', en: 'Two rabbits' },
  goal: {
    de: 'Mochi und der graue Hase Krümel lernen gleichzeitig, auf einem Pfad mit Schlucht auf beiden Seiten. Gib Mochi bessere Punkte, sodass er schneller an der Möhre ist.',
    en: 'Mochi and Crumbs, the grey rabbit, learn at the same time, on a path with a ravine on both sides. Give Mochi better points so that he reaches the carrot faster.',
  },
  idea: {
    de: 'Beide haben das gleiche Gehirn und üben gleich oft. Nur die Punkte sind verschieden.',
    en: 'Both have the same brain and practise equally often. Only the points differ.',
  },
  learned: {
    de: 'Gleiches Netz, gleiches Training, anderes Ziel, anderes Verhalten. Was eine KI tut, liegt oft weniger am Gehirn als daran, wofür sie belohnt wurde.',
    en: 'Same network, same training, different goal, different behaviour. What an AI does often depends less on its brain than on what it was rewarded for.',
  },
  tips: [
    { de: 'Krümel bekommt für jeden Schritt einen Punkt. Hat er es dann eilig?', en: 'Crumbs gets a point for every step. Is he in a hurry then?' },
    { de: 'Mochi soll ankommen wollen, nicht unterwegs sein wollen.', en: 'Mochi should want to arrive, not to be on the way.' },
    { de: 'Möhre +10, Anstoßen oder Fallen −5, Schritte 0.', en: 'Carrot +10, bumping or falling −5, steps 0.' },
  ],
  lab: 'race',
  rows: [
    '...R......G',
    '..P..R....G',
    '......P...G',
  ],
  edges: { left: 'cliff', right: 'cliff' },
  senses: ['pathClear', 'rockAhead', 'puddleAhead'],
  actions: ['left', 'right', 'walk', 'jump'],
};
