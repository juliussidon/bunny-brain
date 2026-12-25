import type { Level } from '../sim/types';

export const wholeBrain: Level = {
  id: 18,
  title: { de: 'Das ganze Gehirn', en: 'The whole brain' },
  goal: {
    de: 'Steine, eine Kiste, ein Bach und ein Teich. Hier trägt ein Blatt, wenn beide Pilze gleich sind: beide an oder beide aus.',
    en: 'Rocks, a crate, a stream and a pond. Here a pad holds when both mushrooms are the same: both on or both off.',
  },
  idea: {
    de: 'Alles, was du gelernt hast, passt in ein einziges kleines Netz.',
    en: 'Everything you have learned fits into one small network.',
  },
  learned: {
    de: 'Signale, Gewichte, Bias, verborgene Neuronen: Daraus bestehen auch die größten neuronalen Netze, nur sehr viel öfter. Als Nächstes braucht Mochi solche Netze für seinen Alltag.',
    en: 'Signals, weights, bias, hidden neurons: that is what even the largest neural networks are made of, just very many times over. Next, Mochi needs networks like this for his everyday life.',
  },
  tips: [
    { de: 'Teile die Aufgabe. Bau erst alles für Steine, Kiste und Bach, das kennst du schon.', en: 'Split the task. First build everything for rocks, crate and stream; you know that already.' },
    { de: 'Im Teich: „Immer an“ treibt an, jeder einzelne Pilz bremst. Aber wenn beide leuchten, muss etwas die Bremse aufheben.', en: 'In the pond: “Always on” drives, each single mushroom holds back. But when both glow, something has to release the brake.' },
    { de: '„Immer an“ zu „Gehen“, „Hindernis“ zu „Springen“, „Kiste voraus“ zu „Schieben“ (2). Beide Pilze blockierend zu „Gehen“ und normal zu „Neuron A“, dieses zu „Gehen“ (2).', en: '“Always on” to “Walk”, “Obstacle” to “Jump”, “Crate ahead” to “Push” (2). Both mushrooms blocking to “Walk” and normally to “Neuron A”, which goes to “Walk” (2).' },
  ],
  rows: ['..R..C.SS.......G'],
  lamps: { 12: ['11', '01', '10'], 13: ['00', '10', '01'], 14: ['01', '10', '11'], 15: ['10', '01', '00'], 16: ['10', '11', '01'] },
  holds: ['00', '11'],
  senses: ['obstacle', 'crateAhead', 'lampLeft', 'lampRight', 'always'],
  hidden: ['h1'],
  actions: ['jump', 'push', 'walk'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
