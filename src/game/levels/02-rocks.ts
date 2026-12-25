import type { Level } from '../sim/types';

export const rocks: Level = {
  id: 2,
  title: { de: 'Steine im Weg', en: 'Rocks in the way' },
  goal: {
    de: 'Komm an den Steinen vorbei: drüber, links herum oder rechts herum.',
    en: 'Get past the rocks: over them, around the left or around the right.',
  },
  idea: {
    de: 'Verschiedene Signale lösen verschiedene Aktionen aus. Die Aktionen sind die Ausgabe des Netzes.',
    en: 'Different signals trigger different actions. The actions are the network’s output.',
  },
  coach: [
    {
      at: 'neuron:left',
      text: { de: 'Neu: Der Weg hat drei Spuren. „Links“ und „Rechts“ bringen Mochi eine Spur zur Seite.', en: 'New: the path has three lanes. “Left” and “Right” move Mochi one lane over.' },
    },
  ],
  learned: {
    de: 'Links gehen Signale hinein, rechts kommt eine Entscheidung heraus: Eingabe und Ausgabe. Meist gibt es mehr als eine gute Lösung.',
    en: 'Signals go in on the left, a decision comes out on the right: input and output. There is usually more than one good solution.',
  },
  tips: [
    { de: 'Mochi braucht zwei Reaktionen: eine für den freien Weg und eine für Steine.', en: 'Mochi needs two reactions: one for a clear path and one for rocks.' },
    { de: 'Bei freiem Weg soll er gehen. Bei einem Stein darfst du wählen.', en: 'On a clear path it should walk. For a rock, the choice is yours.' },
    { de: 'Verbinde „Weg frei“ mit „Gehen“ und „Stein voraus“ mit „Springen“, „Links“ oder „Rechts“.', en: 'Connect “Path clear” to “Walk”, and “Rock ahead” to “Jump”, “Left” or “Right”.' },
  ],
  rows: [
    '.R.......G',
    '...R..R..G',
    '.R.......G',
  ],
  senses: ['pathClear', 'rockAhead'],
  actions: ['jump', 'walk', 'left', 'right'],
};
