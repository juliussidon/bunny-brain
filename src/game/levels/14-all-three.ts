import type { Level } from '../sim/types';

export const allThree: Level = {
  id: 14,
  title: { de: 'Alle drei', en: 'All three' },
  goal: {
    de: 'Jetzt müssen alle drei Pilze leuchten, damit das Blatt trägt.',
    en: 'Now all three mushrooms must glow for the pad to hold.',
  },
  idea: {
    de: 'Ein Neuron leuchtet erst, wenn mehr als seine Schwelle ankommt. Je höher die Schwelle, desto wählerischer ist es.',
    en: 'A neuron only lights up when more than its threshold arrives. The higher the threshold, the pickier it is.',
  },
  coach: [
    {
      at: 'threshold:h1',
      text: { de: 'Neu: Die Schwelle lässt sich ändern. Nur was darüber liegt, bringt das Neuron zum Leuchten.', en: 'New: you can change the threshold. Only what exceeds it makes the neuron light up.' },
      demo: { kind: 'threshold', at: 'h1' },
    },
  ],
  learned: {
    de: 'Die Schwelle macht ein Neuron wählerisch. In echten Netzen ist sie einfach ein negativer Bias: Sie wird von der Summe abgezogen.',
    en: 'The threshold makes a neuron picky. In real networks it is simply a negative bias: it is subtracted from the sum.',
  },
  tips: [
    { de: 'Der mittlere Pilz ist noch mit nichts verbunden.', en: 'The middle mushroom is not connected to anything yet.' },
    { de: 'Leuchten zwei Pilze, kommt 2 an. Bei Schwelle 1 ist das schon genug. Es sollte aber noch nicht reichen.', en: 'When two mushrooms glow, 2 arrives. With threshold 1 that is already enough. But it should not be yet.' },
    { de: 'Verbinde den mittleren Pilz mit Neuron A und stell die Schwelle auf 2.', en: 'Connect the middle mushroom to neuron A and set the threshold to 2.' },
  ],
  rows: ['......G'],
  lamps: { 1: ['110', '101', '111', '011'], 2: ['111', '100', '110', '011'], 3: ['001', '101', '110', '111'], 4: ['011', '111', '010', '110'], 5: ['111', '000', '110', '101'], 6: ['100', '000', '111', '011'] },
  holds: ['111'],
  senses: ['lampLeft', 'lampMid', 'lampRight'],
  hidden: ['h1'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
  start: { wires: [{ from: 'lampLeft', to: 'h1', weight: 1 }, { from: 'lampRight', to: 'h1', weight: 1 }, { from: 'h1', to: 'walk', weight: 1 }] },
};
