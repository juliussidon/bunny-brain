import type { Level } from '../sim/types';

export const fox: Level = {
  id: 30,
  title: { de: 'Paprika läuft umher', en: 'Paprika on the move' },
  goal: {
    de: 'Paprika, der Fuchs, läuft vor Mochi hin und her. Bring Mochi mit Punkten an ihm vorbei: mutig oder geduldig.',
    en: 'Paprika the fox walks to and fro in front of Mochi. Use points to get Mochi past: bravely or patiently.',
  },
  idea: {
    de: 'Wer wartet, bekommt seine Punkte später. Lohnt sich das? Das entscheidest du. Im Test hat Mochi drei Anläufe.',
    en: 'Whoever waits gets their points later. Is it worth it? You decide. In the test, Mochi has three tries.',
  },
  coach: [
    {
      at: 'neuron:foxFar',
      text: { de: 'Neu: Mochi sieht, wo Paprika gerade ist: weit weg, nah am Weg oder mitten darauf. Auf den Weg kommt er nur, wenn er vorher nah war.', en: 'New: Mochi sees where Paprika is right now: far away, close to the path or right on it. He only steps on the path after being close.' },
    },
    {
      at: 'neuron:wait',
      text: { de: 'Neu: Warten ist jetzt eine eigene Aktion. Auch das muss Mochi erst lernen.', en: 'New: waiting is now an action of its own. Mochi has to learn that too.' },
    },
  ],
  learned: {
    de: 'Mochi hat gelernt, wann er handelt, nicht nur was er tut. Bei selbstfahrenden Autos ist genau das eine der wichtigsten Fragen: jetzt fahren oder noch warten?',
    en: 'Mochi learned when to act, not just what to do. For self-driving cars, that is one of the most important questions: go now, or wait?',
  },
  tips: [
    { de: 'Kostet der Fuchs nichts, rennt Mochi eher los. Kostet er etwas, wartet Mochi eher. Und wenn der Fuchs nur kostet und die Möhre nichts bringt, traut er sich gar nicht.', en: 'If the fox costs nothing, Mochi is more likely to rush. If it costs something, he is more likely to wait. And if the fox costs points while the carrot earns none, he does not dare at all.' },
    { de: 'Bringt die Möhre nichts und kostet ein Schritt nichts, bleibt er lieber sitzen. Und Punkte für jeden Schritt machen auch das Warten schön.', en: 'If the carrot earns nothing and a step costs nothing, he would rather stay put. And points for every step make waiting nice too.' },
    { de: 'Geduldig: Möhre +5, Fuchs −5. Mutig: Möhre +10, jeder Schritt −1.', en: 'Patient: carrot +5, fox −5. Brave: carrot +10, every step −1.' },
  ],
  lab: 'fox',
  rows: ['..R....G'],
  foxAt: 5,
  senses: ['pathClear', 'rockAhead', 'foxFar', 'foxNear', 'foxAhead'],
  actions: ['walk', 'jump', 'wait'],
};
