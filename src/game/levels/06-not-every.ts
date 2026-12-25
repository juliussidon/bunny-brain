import type { Level } from '../sim/types';

export const notEvery: Level = {
  id: 6,
  title: { de: 'Nicht jedes Hindernis', en: 'Not every obstacle' },
  goal: {
    de: 'Spring über Steine und Pfützen. Aber vor einem Gatter soll Mochi warten.',
    en: 'Jump over rocks and puddles. But in front of a gate, Mochi should wait.',
  },
  idea: {
    de: 'Oft ist es einfacher, eine Regel aufzustellen und Ausnahmen zu bremsen, als alles einzeln zu verdrahten.',
    en: 'It is often easier to set up one rule and hold back the exceptions than to wire everything separately.',
  },
  coach: [
    {
      at: 'neuron:obstacle',
      text: { de: 'Neu: Das meldet alles, was im Weg ist, auch geschlossene Gatter.', en: 'New: this reports anything in the way, closed gates included.' },
    },
    {
      at: 'neuron:gateClosed',
      text: { de: 'Jetzt baust du die Bremse selbst: Verbinde „Gatter zu“, tippe die Verbindung an und stell sie auf „Blockiert“.', en: 'Now you build the brake yourself: connect “Gate shut”, tap the connection and set it to “Blocks”.' },
      demo: { kind: 'wire' },
    },
  ],
  learned: {
    de: 'Blockierende Verbindungen machen Ausnahmen möglich. Etwa die Hälfte aller Gewichte in echten Netzen ist negativ.',
    en: 'Blocking connections make exceptions possible. Roughly half of all weights in real networks are negative.',
  },
  tips: [
    { de: 'Am Gatter sind „Hindernis“ und „Gatter zu“ gleichzeitig aktiv.', en: 'At the gate, “Obstacle” and “Gate shut” are active at the same time.' },
    { de: '„Hindernis“ will springen. „Gatter zu“ muss genau das verhindern.', en: '“Obstacle” wants to jump. “Gate shut” has to prevent exactly that.' },
    { de: '„Weg frei“ zu „Gehen“, „Hindernis“ zu „Springen“, „Gatter zu“ blockierend zu „Springen“.', en: '“Path clear” to “Walk”, “Obstacle” to “Jump”, “Gate shut” blocking to “Jump”.' },
  ],
  rows: ['..R...P...G'],
  gates: { 4: 'OOCCO', 8: 'OOCCO' },
  senses: ['pathClear', 'obstacle', 'gateClosed'],
  actions: ['jump', 'walk'],
  features: ['blocking'],
};
