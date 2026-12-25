import type { Level } from '../sim/types';

export const hedges: Level = {
  id: 4,
  title: { de: 'Im Heckengarten', en: 'The hedge garden' },
  goal: {
    de: 'Die Hecken sind zu hoch zum Springen. Finde den Weg außen herum.',
    en: 'The hedges are too tall to jump. Find the way around them.',
  },
  idea: {
    de: 'Oft sind mehrere Signale gleichzeitig aktiv. Dann gewinnt die Aktion, bei der am meisten ankommt. Bei Gleichstand gewinnt die obere.',
    en: 'Often several signals are active at once. Then the action that receives the most wins. On a tie, the upper one wins.',
  },
  coach: [
    {
      at: 'neuron:leftFree',
      text: { de: 'Neu: Das meldet, ob links neben Mochi und schräg vor ihm Platz ist.', en: 'New: this reports whether there is room to the left of Mochi and diagonally ahead.' },
    },
    {
      at: 'neuron:walk',
      text: { de: 'Bekommen zwei Aktionen gleich viel Signal, gewinnt die obere.', en: 'When two actions receive the same amount of signal, the upper one wins.' },
    },
  ],
  learned: {
    de: 'Alle Aktionen treten gegeneinander an, und die stärkste gewinnt. So entscheiden auch große Netze, zum Beispiel ob ein Bild Hund oder Katze zeigt.',
    en: 'All actions compete, and the strongest one wins. Large networks decide the same way, for example whether a picture shows a dog or a cat.',
  },
  tips: [
    { de: 'Mal geht es nur links weiter, mal nur rechts. Mochi muss beides können.', en: 'Sometimes the only way is left, sometimes right. Mochi must be able to do both.' },
    { de: '„Gehen“ steht über „Links“ und „Rechts“. Bei Gleichstand geht Mochi also weiter geradeaus.', en: '“Walk” is above “Left” and “Right”. So on a tie, Mochi keeps going straight.' },
    { de: '„Weg frei“ zu „Gehen“, „Links frei“ zu „Links“, „Rechts frei“ zu „Rechts“.', en: '“Path clear” to “Walk”, “Left free” to “Left”, “Right free” to “Right”.' },
  ],
  rows: [
    '......H...G',
    '..H.....H.G',
    '..H..H....G',
  ],
  senses: ['pathClear', 'leftFree', 'rightFree'],
  actions: ['jump', 'walk', 'left', 'right'],
};
