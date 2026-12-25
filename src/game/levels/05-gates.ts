import type { Level } from '../sim/types';

export const gates: Level = {
  id: 5,
  title: { de: 'Auf und zu', en: 'Open and shut' },
  goal: {
    de: 'Die Gatter gehen auf und zu. Lass Mochi warten, solange eins geschlossen ist.',
    en: 'The gates open and shut. Make Mochi wait while one is closed.',
  },
  idea: {
    de: 'Signale können auch bremsen. Ein blockierendes Signal wird abgezogen. Bleibt nichts übrig, passiert nichts.',
    en: 'Signals can also hold back. A blocking signal is subtracted. If nothing is left, nothing happens.',
  },
  coach: [
    {
      at: 'wire:gateClosed>walk',
      text: { de: 'Neu: Rote Verbindungen blockieren. Ihr Signal wird abgezogen. Diese hier hält Mochi am geschlossenen Gatter auf.', en: 'New: red connections block. Their signal is subtracted. This one stops Mochi at a closed gate.' },
    },
    {
      at: 'neuron:always',
      text: { de: 'Neu: Das ist keine Wahrnehmung. Es sendet immer, egal was passiert.', en: 'New: this is not a sense. It always sends, whatever happens.' },
    },
  ],
  learned: {
    de: '„Immer an“ heißt in echten Netzen Bias, eine Grundneigung. Blockierende Verbindungen haben ein negatives Gewicht.',
    en: 'In real networks, “Always on” is called the bias, a basic tendency. Blocking connections have a negative weight.',
  },
  tips: [
    { de: 'Mochi soll von sich aus laufen. Nur ein geschlossenes Gatter soll ihn aufhalten.', en: 'Mochi should keep going by default. Only a closed gate should stop him.' },
    { de: 'Die Bremse ist schon da. Es fehlt etwas, das ihn antreibt.', en: 'The brake is already there. What is missing is something that drives it.' },
    { de: 'Verbinde „Immer an“ mit „Gehen“. Am Gatter rechnet Mochi dann 1 − 1 = 0 und wartet.', en: 'Connect “Always on” to “Walk”. At a gate, Mochi then gets 1 − 1 = 0 and waits.' },
  ],
  rows: ['........G'],
  gates: { 3: 'OOCCC', 6: 'COOCC' },
  senses: ['gateClosed', 'always'],
  actions: ['jump', 'walk'],
  features: ['blocking'],
  start: { wires: [{ from: 'gateClosed', to: 'walk', weight: -1 }] },
};
