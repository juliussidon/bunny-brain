import type { Level } from '../sim/types';

export const both: Level = {
  id: 13,
  title: { de: 'Beide leuchten', en: 'Both glow' },
  goal: {
    de: 'Ein Seerosenblatt trägt nur, wenn beide Pilze daneben leuchten. Sonst soll Mochi warten.',
    en: 'A lily pad only holds when both mushrooms next to it glow. Otherwise Mochi should wait.',
  },
  idea: {
    de: 'Ein Neuron dazwischen erkennt eine Kombination. Dieses leuchtet erst, wenn mehr als 1 ankommt, also bei beiden Pilzen.',
    en: 'A neuron in between recognises a combination. This one only lights up when more than 1 arrives, so when both mushrooms glow.',
  },
  coach: [
    {
      at: 'neuron:h1',
      text: { de: 'Neu: ein Neuron dazwischen. Es ist schon mit beiden Pilzen verbunden und leuchtet erst, wenn mehr als 1 ankommt.', en: 'New: a neuron in between. It is already connected to both mushrooms and only lights up when more than 1 arrives.' },
      demo: { kind: 'connect', from: 'h1', to: 'walk' },
    },
  ],
  learned: {
    de: 'Neuronen zwischen Eingabe und Ausgabe bilden eine verborgene Schicht. Sie erkennen Muster, die kein einzelnes Signal verrät.',
    en: 'Neurons between input and output form a hidden layer. They recognise patterns that no single signal reveals.',
  },
  tips: [
    { de: 'Verbindest du einen Pilz direkt mit „Gehen“, läuft Mochi schon bei einem Licht los. Platsch.', en: 'If you connect a mushroom straight to “Walk”, Mochi sets off at a single light. Splash.' },
    { de: 'Neuron A weiß schon, wann beide leuchten. Es muss es nur weitersagen.', en: 'Neuron A already knows when both glow. It just has to pass it on.' },
    { de: 'Verbinde „Neuron A“ mit „Gehen“.', en: 'Connect “Neuron A” to “Walk”.' },
  ],
  rows: ['.......G'],
  lamps: { 1: ['10', '11', '01'], 2: ['11', '10', '01'], 3: ['01', '10', '11'], 4: ['00', '11', '01'], 5: ['11', '01', '10'], 6: ['00', '01', '11'], 7: ['10', '11', '01'] },
  holds: ['11'],
  senses: ['lampLeft', 'lampRight'],
  hidden: ['h1'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'sums'],
  start: { wires: [{ from: 'lampLeft', to: 'h1', weight: 1 }, { from: 'lampRight', to: 'h1', weight: 1 }] },
};
