import type { Level } from '../sim/types';

export const letters: Level = {
  id: 22,
  title: { de: 'Hasenpost', en: 'Rabbit mail' },
  goal: {
    de: 'Sortiere die Briefe nach der Zahl der Marken: eine Marke zum Nachbarn, zwei ins Dorf, drei in die Ferne. Die Farbe ist egal.',
    en: 'Sort the letters by the number of stamps: one stamp to the neighbour, two to the village, three far away. Colour does not matter.',
  },
  idea: {
    de: 'Mit verschiedenen Schwellen können Neuronen zählen: eins leuchtet ab zwei, eins erst bei drei.',
    en: 'With different thresholds, neurons can count: one lights up from two, one only at three.',
  },
  learned: {
    de: 'Dein Netz kann zählen. In den Neunzigern lasen neuronale Netze schon Postleitzahlen auf echten Briefen.',
    en: 'Your network can count. Back in the nineties, neural networks were already reading postcodes on real letters.',
  },
  tips: [
    { de: 'Jede Marke hilft schon dem Nachbarn. Ab zwei Marken muss das Dorf stärker sein, bei dreien die Ferne.', en: 'Every stamp already helps the neighbour. From two stamps on, the village has to be stronger; with three, far away.' },
    { de: 'Alle drei Marken zu beiden Neuronen. „Neuron A“ behält Schwelle 1, „Neuron B“ bekommt Schwelle 2.', en: 'All three stamps to both neurons. “Neuron A” keeps threshold 1, “Neuron B” gets threshold 2.' },
    { de: 'Dann „Neuron A“ zu „Dorf“ (3) und „Neuron B“ zu „Ferne“ (3). Bei Gleichstand gewinnt die obere Aktion.', en: 'Then “Neuron A” to “Village” (3) and “Neuron B” to “Far away” (3). In a tie, the upper action wins.' },
  ],
  rows: ['........G'],
  stations: {
    kind: 'letters',
    list: [
      { seen: ['stampRed'], right: 'near' },
      { seen: ['stampRed', 'stampBlue'], right: 'mid' },
      { seen: ['stampGold'], right: 'near' },
      { seen: ['stampRed', 'stampBlue', 'stampGold'], right: 'far' },
      { seen: ['stampBlue', 'stampGold'], right: 'mid' },
      { seen: ['stampBlue'], right: 'near' },
      { seen: ['stampRed', 'stampGold'], right: 'mid' },
    ],
  },
  senses: ['stampRed', 'stampBlue', 'stampGold'],
  hidden: ['h1', 'h2'],
  actions: ['far', 'mid', 'near'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
  start: {
    wires: [
      { from: 'stampRed', to: 'near', weight: 1 }, { from: 'stampBlue', to: 'near', weight: 1 }, { from: 'stampGold', to: 'near', weight: 1 },
    ],
  },
};
