import type { Level } from '../sim/types';

export const ledge: Level = {
  id: 10,
  title: { de: 'Hoch hinaus', en: 'Up we go' },
  goal: {
    de: 'Der Absatz ist zu hoch. Schieb die Kiste davor und steig hinauf.',
    en: 'The ledge is too high. Push the crate up to it and climb.',
  },
  idea: {
    de: 'Jede Aktion rechnet: Signal mal Stärke, und alles zusammenzählen. Die höchste Summe gewinnt.',
    en: 'Every action does the maths: signal times strength, all added up. The highest sum wins.',
  },
  coach: [
    {
      at: 'neuron:crateRoom',
      text: { de: 'Neu: Das meldet, ob sich die Kiste noch weiter schieben lässt.', en: 'New: this reports whether the crate can be pushed any further.' },
    },
  ],
  learned: {
    de: 'Signal mal Gewicht, dann alles addieren: Das ist die gewichtete Summe. Jedes Neuron in jedem neuronalen Netz rechnet so.',
    en: 'Signal times weight, then add it all up: that is the weighted sum. Every neuron in every neural network calculates like this.',
  },
  tips: [
    { de: 'Mochi soll laufen, schieben, solange es geht, und dann springen.', en: 'Mochi should walk, push for as long as he can, and then jump.' },
    { de: 'Solange Platz ist, muss „Schieben“ mehr bekommen als „Springen“ und „Gehen“.', en: 'While there is room, “Push” must receive more than “Jump” and “Walk”.' },
    { de: '„Immer an“ zu „Gehen“, „Kiste voraus“ und „Wand voraus“ zu „Springen“, „Platz dahinter“ zu „Schieben“ mit Stärke 2.', en: '“Always on” to “Walk”, “Crate ahead” and “Wall ahead” to “Jump”, “Room behind” to “Push” with strength 2.' },
  ],
  rows: ['...C....G'],
  ledgeFrom: 6,
  senses: ['crateAhead', 'crateRoom', 'wallAhead', 'always'],
  actions: ['jump', 'push', 'walk'],
  features: ['blocking', 'strength', 'sums'],
};
