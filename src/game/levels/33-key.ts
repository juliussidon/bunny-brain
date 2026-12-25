import type { Level } from '../sim/types';

export const key: Level = {
  id: 33,
  title: { de: 'Schlüssel und Tor', en: 'Key and gate' },
  goal: {
    de: 'Erst den Schlüssel holen, dann durch das Tor, dann zur Möhre. Verteil die Punkte so, dass Mochi diese Reihenfolge lernt.',
    en: 'First get the key, then go through the gate, then to the carrot. Hand out points so that Mochi learns this order.',
  },
  idea: {
    de: 'Belohnt man nur das Ende, ist der Weg dorthin lang. Belohnt man eine Etappe, will er vielleicht nur noch die.',
    en: 'If you only reward the end, the way there is long. If you reward a stage, he may want nothing but that stage.',
  },
  coach: [
    {
      at: 'neuron:hasKey',
      text: { de: 'Neu: Mochi merkt, ob er den Schlüssel trägt. Vor dem Tor macht genau das den Unterschied.', en: 'New: Mochi notices whether he is carrying the key. At the gate, that makes all the difference.' },
    },
    {
      at: 'neuron:grab',
      text: { de: 'Neu: Mit „Greifen“ nimmt er den Schlüssel. Greift er noch einmal, legt er ihn wieder hin.', en: 'New: with “Grab” he takes the key. If he grabs again, he puts it back down.' },
    },
  ],
  learned: {
    de: 'Mochi trägt etwas bei sich, und das ändert, was richtig ist. Solche Zustände braucht jede KI, die mehrere Schritte plant.',
    en: 'Mochi carries something, and that changes what is right. Every AI that plans several steps needs states like this.',
  },
  tips: [
    { de: 'Probier zuerst nur die Möhre. Wie weit kommt er?', en: 'Try only the carrot first. How far does he get?' },
    { de: 'Punkte für den Schlüssel klingen gut. Aber wie oft kann er ihn aufheben? Welche Etappe geht nur einmal?', en: 'Points for the key sound good. But how often can he pick it up? Which stage only works once?' },
    { de: 'Schlüssel 0, Tor +5, Möhre +5.', en: 'Key 0, gate +5, carrot +5.' },
  ],
  lab: 'key',
  rows: [
    '.R..Y..L.R.G',
    '..R....L.R.G',
    '...R...L.R.G',
  ],
  edges: { left: 'hedge', right: 'stream' },
  senses: ['pathClear', 'rockAhead', 'keySide', 'keyHere', 'hasKey', 'lockAhead'],
  actions: ['walk', 'jump', 'left', 'right', 'grab'],
};
