import type { Level } from '../sim/types';

export const onlyWeights: Level = {
  id: 9,
  title: { de: 'Nur die Gewichte', en: 'Only the weights' },
  goal: {
    de: 'Alle Verbindungen sind schon da, nur ihre Einstellungen stimmen nicht. Bring Mochi ans Ziel, ohne eine Verbindung zu ziehen.',
    en: 'All connections are already there, but their settings are wrong. Get Mochi to the carrot without drawing a connection.',
  },
  idea: {
    de: 'Genau das ist die Lage in echten Netzen: Die Verdrahtung steht fest, nur die Gewichte ändern sich.',
    en: 'This is exactly the situation in real networks: the wiring is fixed, only the weights change.',
  },
  coach: [
    {
      at: 'wire:crateAhead>push',
      text: { de: 'Diese Verbindungen sind fest. Tippe eine an, um sie blockieren zu lassen oder ihre Stärke zu ändern.', en: 'These connections are fixed. Tap one to make it block or to change its strength.' },
      demo: { kind: 'wire' },
    },
  ],
  learned: {
    de: 'Du hast das Netz nur über seine Gewichte umgebaut. Wenn eine KI lernt, passiert genau das, bloß automatisch.',
    en: 'You rebuilt the network through its weights alone. When an AI learns, exactly this happens, just automatically.',
  },
  tips: [
    { de: 'Starte einfach und schau, wo Mochi scheitert. Die Zahlen an den Aktionen zeigen, warum.', en: 'Just run it and see where Mochi fails. The numbers at the actions show why.' },
    { de: 'Am Gatter soll gar nichts passieren: Beide Verbindungen von „Gatter zu“ müssen bremsen.', en: 'At the gate, nothing should happen: both connections from “Gate shut” have to hold back.' },
    { de: 'Lass beide Verbindungen von „Gatter zu“ blockieren und gib „Kiste voraus“ Stärke 2.', en: 'Make both connections from “Gate shut” block and give “Crate ahead” strength 2.' },
  ],
  rows: ['..R....C.SS..G'],
  gates: { 5: 'OOOCC' },
  senses: ['obstacle', 'crateAhead', 'gateClosed', 'always'],
  actions: ['jump', 'push', 'walk'],
  features: ['blocking', 'strength', 'sums'],
  fixed: true,
  start: {
    wires: [
      { from: 'obstacle', to: 'jump', weight: 1 }, { from: 'crateAhead', to: 'push', weight: 1 }, { from: 'gateClosed', to: 'jump', weight: 1 },
      { from: 'gateClosed', to: 'walk', weight: 1 }, { from: 'always', to: 'walk', weight: 1 },
    ],
  },
};
