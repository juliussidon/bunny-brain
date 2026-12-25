import type { Level } from '../sim/types';

export const teams: Level = {
  id: 16,
  title: { de: 'Zwei Wege zum Ja', en: 'Two ways to yes' },
  goal: {
    de: 'Das Blatt trägt, wenn der rechte Pilz leuchtet, oder wenn die beiden anderen zusammen leuchten.',
    en: 'The pad holds when the right mushroom glows, or when the other two glow together.',
  },
  idea: {
    de: 'Ein Neuron dazwischen darf neben direkten Verbindungen arbeiten. Es fügt einfach eine eigene Meinung hinzu.',
    en: 'A neuron in between can work alongside direct connections. It simply adds its own opinion.',
  },
  learned: {
    de: 'Das Netz hat jetzt zwei Wege zum Ja: einen direkten und einen über ein Muster. Große Netze haben Millionen davon.',
    en: 'The network now has two ways to yes: a direct one and one via a pattern. Large networks have millions of them.',
  },
  tips: [
    { de: 'Teile die Aufgabe: Was schafft eine direkte Verbindung, und wofür brauchst du ein Neuron dazwischen?', en: 'Split the task: what can a direct connection do, and what do you need a neuron in between for?' },
    { de: 'Der rechte Pilz darf direkt zu „Gehen“. Links und Mitte zählen nur gemeinsam.', en: 'The right mushroom may go straight to “Walk”. Left and middle only count together.' },
    { de: 'Rechts zu „Gehen“. Links und Mitte zu „Neuron A“, und „Neuron A“ zu „Gehen“.', en: 'Right to “Walk”. Left and middle to “Neuron A”, and “Neuron A” to “Walk”.' },
  ],
  rows: ['........G'],
  lamps: { 1: ['100', '110', '010'], 2: ['100', '001', '000'], 3: ['101', '000', '010'], 4: ['011', '100', '010'], 5: ['100', '000', '111'], 6: ['010', '000', '110'], 7: ['100', '001', '010'], 8: ['100', '101', '000'] },
  holds: ['001', '110', '101', '011', '111'],
  senses: ['lampLeft', 'lampMid', 'lampRight'],
  hidden: ['h1', 'h2'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
