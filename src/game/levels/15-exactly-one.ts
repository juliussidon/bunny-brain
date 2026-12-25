import type { Level } from '../sim/types';

export const exactlyOne: Level = {
  id: 15,
  title: { de: 'Genau einer', en: 'Exactly one' },
  goal: {
    de: 'Jetzt trägt ein Blatt nur, wenn genau ein Pilz leuchtet. Bei zwei Lichtern geht es unter.',
    en: 'Now a pad only holds when exactly one mushroom glows. With two lights it sinks.',
  },
  idea: {
    de: 'Manche Aufgaben schafft kein Netz ohne Neuronen dazwischen. Diese hier ist die berühmteste.',
    en: 'Some problems cannot be solved without neurons in between. This is the most famous one.',
  },
  coach: [
    {
      at: 'neuron:h1',
      text: { de: 'Das kennst du: Dieses Neuron leuchtet, wenn beide Pilze leuchten. Hier ist das aber die Gefahr.', en: 'You know this one: it lights up when both mushrooms glow. But here, that is the danger.' },
    },
  ],
  learned: {
    de: 'Dieses Rätsel heißt XOR. Netze ohne verborgene Schicht können es nicht lösen. Deshalb haben fast alle heutigen Netze welche.',
    en: 'This puzzle is called XOR. Networks without a hidden layer cannot solve it. That is why almost all networks today have them.',
  },
  tips: [
    { de: 'Fang einfach an: Jeder einzelne Pilz soll Mochi loslaufen lassen.', en: 'Start simple: each single mushroom should make Mochi walk.' },
    { de: 'Neuron A leuchtet nur bei beiden. Genau dann soll Mochi stehen bleiben. Neuron B brauchst du nicht unbedingt.', en: 'Neuron A only lights up for both. That is exactly when Mochi should stop. You do not necessarily need neuron B.' },
    { de: 'Verbinde beide Pilze auch mit „Gehen“. Dann „Neuron A“ zu „Gehen“, blockierend mit Stärke 2, denn 1 + 1 − 2 = 0.', en: 'Connect both mushrooms to “Walk” as well. Then “Neuron A” to “Walk”, blocking with strength 2, because 1 + 1 − 2 = 0.' },
  ],
  rows: ['.......G'],
  lamps: { 1: ['10', '11', '01'], 2: ['00', '11', '01'], 3: ['11', '10', '00'], 4: ['01', '00', '11'], 5: ['10', '01', '11'], 6: ['10', '00', '11'], 7: ['01', '11', '00'] },
  holds: ['10', '01'],
  senses: ['lampLeft', 'lampRight'],
  hidden: ['h1', 'h2'],
  actions: ['walk'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
  start: { wires: [{ from: 'lampLeft', to: 'h1', weight: 1 }, { from: 'lampRight', to: 'h1', weight: 1 }] },
};
