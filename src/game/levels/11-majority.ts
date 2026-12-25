import type { Level } from '../sim/types';

export const majority: Level = {
  id: 11,
  title: { de: 'Die Mehrheit', en: 'The majority' },
  goal: {
    de: 'Ein Seerosenblatt trägt, wenn mindestens zwei seiner drei Pilze leuchten. Sonst soll Mochi warten.',
    en: 'A lily pad holds when at least two of its three mushrooms glow. Otherwise Mochi should wait.',
  },
  idea: {
    de: 'Ein einziges Neuron kann abstimmen lassen: Jedes Signal ist eine Stimme, und der Bias legt fest, wie viele nötig sind.',
    en: 'A single neuron can hold a vote: each signal is one vote, and the bias sets how many are needed.',
  },
  coach: [
    {
      at: 'wire:always>walk',
      text: { de: 'Diesmal bremst „Immer an“. „Gehen“ startet also bei −1, und eine Stimme allein reicht nicht.', en: 'This time “Always on” holds back. So “Walk” starts at −1, and one vote alone is not enough.' },
    },
  ],
  learned: {
    de: 'Ein negativer Bias macht ein Neuron vorsichtig: Es braucht mehr Hinweise, bevor es reagiert.',
    en: 'A negative bias makes a neuron cautious: it needs more evidence before it reacts.',
  },
  tips: [
    { de: 'Jeder Pilz soll gleich viel zählen.', en: 'Every mushroom should count the same.' },
    { de: 'Bei einem Licht: 1 − 1 = 0, warten. Bei zwei Lichtern: 1 + 1 − 1 = 1, gehen.', en: 'With one light: 1 − 1 = 0, wait. With two lights: 1 + 1 − 1 = 1, walk.' },
    { de: 'Verbinde alle drei Pilze mit „Gehen“ und lass die rote Verbindung, wie sie ist.', en: 'Connect all three mushrooms to “Walk” and leave the red connection as it is.' },
  ],
  rows: ['.......G'],
  lamps: { 1: ['100', '110', '010'], 2: ['000', '011', '001'], 3: ['101', '010', '100'], 4: ['111', '001', '000'], 5: ['010', '100', '110'], 6: ['001', '000', '011'], 7: ['100', '101', '010'] },
  holds: ['110', '101', '011', '111'],
  senses: ['lampLeft', 'lampMid', 'lampRight', 'always'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'sums'],
  start: { wires: [{ from: 'always', to: 'walk', weight: -1 }] },
};
