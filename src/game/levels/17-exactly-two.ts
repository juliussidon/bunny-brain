import type { Level } from '../sim/types';

export const exactlyTwo: Level = {
  id: 17,
  title: { de: 'Genau zwei', en: 'Exactly two' },
  goal: {
    de: 'Das Blatt trägt nur, wenn genau zwei der drei Pilze leuchten. Bei einem ist es zu wenig, bei dreien zu viel.',
    en: 'The pad only holds when exactly two of the three mushrooms glow. One is too few, three is too many.',
  },
  idea: {
    de: 'Zwei Neuronen mit gleichen Eingängen können Verschiedenes erkennen, wenn ihre Schwellen verschieden sind.',
    en: 'Two neurons with the same inputs can recognise different things if their thresholds differ.',
  },
  coach: [
    {
      at: 'threshold:h2',
      text: { de: 'Beide Neuronen hören schon auf alle drei Pilze. Im Moment sind sie gleich. Mach eins davon wählerischer.', en: 'Both neurons already listen to all three mushrooms. Right now they are identical. Make one of them pickier.' },
      demo: { kind: 'threshold', at: 'h2' },
    },
  ],
  learned: {
    de: '„Mindestens zwei“, aber nicht „alle drei“: Aus zwei einfachen Neuronen wird ein genaues Muster. So bauen Netze Stück für Stück Verständnis auf.',
    en: '“At least two”, but not “all three”: two simple neurons form a precise pattern. That is how networks build understanding piece by piece.',
  },
  tips: [
    { de: 'Neuron A leuchtet ab zwei Lichtern. Neuron B sollte nur bei allen dreien leuchten.', en: 'Neuron A lights up from two lights on. Neuron B should only light up for all three.' },
    { de: 'Dann heißt „genau zwei“: A leuchtet, aber B nicht.', en: 'Then “exactly two” means: A is lit, but B is not.' },
    { de: 'Stell die Schwelle von „Neuron B“ auf 2. Dann „Neuron A“ zu „Gehen“ und „Neuron B“ blockierend zu „Gehen“.', en: 'Set the threshold of “Neuron B” to 2. Then “Neuron A” to “Walk” and “Neuron B” blocking to “Walk”.' },
  ],
  rows: ['........G'],
  lamps: { 1: ['111', '110', '100'], 2: ['010', '101', '001'], 3: ['011', '100', '111'], 4: ['110', '001', '010'], 5: ['100', '111', '101'], 6: ['001', '010', '011'], 7: ['111', '110', '100'], 8: ['010', '101', '001'] },
  holds: ['110', '101', '011'],
  senses: ['lampLeft', 'lampMid', 'lampRight'],
  hidden: ['h1', 'h2'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
  start: {
    wires: [
      { from: 'lampLeft', to: 'h1', weight: 1 }, { from: 'lampMid', to: 'h1', weight: 1 }, { from: 'lampRight', to: 'h1', weight: 1 },
      { from: 'lampLeft', to: 'h2', weight: 1 }, { from: 'lampMid', to: 'h2', weight: 1 }, { from: 'lampRight', to: 'h2', weight: 1 },
    ],
  },
};
