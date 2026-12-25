import type { Level } from '../sim/types';

export const carrots: Level = {
  id: 19,
  title: { de: 'Reife Möhren', en: 'Ripe carrots' },
  goal: {
    de: 'Mochi geht am Beet entlang. Er soll eine Möhre nur ernten, wenn sie orange und groß ist und kein Wurm drinsteckt.',
    en: 'Mochi walks along the bed. He should only harvest a carrot if it is orange and big and has no worm in it.',
  },
  idea: {
    de: 'Dieselben Neuronen können viele verschiedene Aufgaben lösen. Es kommt nur darauf an, was hineingeht und was herauskommt.',
    en: 'The same neurons can solve many different tasks. All that matters is what goes in and what comes out.',
  },
  coach: [
    {
      at: 'neuron:pick',
      text: { de: 'Neu: Kommt hier genug Signal an, erntet Mochi. Sonst geht er einfach weiter. Gehen musst du also nicht verbinden.', en: 'New: if enough signal arrives here, Mochi harvests. Otherwise he simply walks on. So you do not need to connect walking.' },
    },
  ],
  learned: {
    de: '„Orange und groß, aber kein Wurm“: Ein Neuron prüft mehrere Merkmale auf einmal. So sortieren echte Netze Obst am Fließband.',
    en: '“Orange and big, but no worm”: one neuron checks several features at once. Real networks sort fruit on conveyor belts this way.',
  },
  tips: [
    { de: 'Orange allein reicht nicht, groß allein auch nicht. Das kennst du von „Beide leuchten“.', en: 'Orange alone is not enough, and neither is big. You know this from two signals that only count together.' },
    { de: '„Neuron A“ soll leuchten, wenn „Orange“ und „Groß“ beide an sind. Der Wurm muss etwas blockieren.', en: '“Neuron A” should light up when “Orange” and “Big” are both on. The worm has to block something.' },
    { de: '„Orange“ und „Groß“ zu „Neuron A“, „Neuron A“ zu „Ernten“, „Wurm“ blockierend zu „Ernten“.', en: '“Orange” and “Big” to “Neuron A”, “Neuron A” to “Harvest”, “Worm” blocking to “Harvest”.' },
  ],
  rows: ['........G'],
  stations: {
    kind: 'carrots',
    list: [
      { seen: ['orange', 'grown'], right: 'pick' },
      { seen: ['grown'], right: null },
      { seen: ['orange'], right: null },
      { seen: ['orange', 'grown', 'worm'], right: null },
      { seen: ['grown', 'worm'], right: null },
      { seen: ['orange', 'worm'], right: null },
      { seen: ['orange', 'grown'], right: 'pick' },
    ],
  },
  senses: ['orange', 'grown', 'worm'],
  hidden: ['h1'],
  actions: ['pick'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
