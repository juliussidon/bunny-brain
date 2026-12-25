import type { Level } from '../sim/types';

export const school: Level = {
  id: 31,
  title: { de: 'Hasenschule', en: 'Rabbit school' },
  goal: {
    de: 'Stein, Pfütze, Kiste, Bach: Alles auf einmal ist zu schwer. Stell bis zu 3 Fahnen auf den Weg. Jede bringt Punkte, wenn Mochi sie erreicht.',
    en: 'Rock, puddle, crate, stream: everything at once is too hard. Put up to 3 flags on the path. Each earns points when Mochi reaches it.',
  },
  idea: {
    de: 'Wer sein Ziel nie zufällig erreicht, bekommt nie Punkte und lernt nichts. Kleine Etappen helfen.',
    en: 'If you never reach your goal by chance, you never get points and learn nothing. Small stages help.',
  },
  coach: [
    {
      at: 'lab:flags',
      text: { de: 'Neu: Das ist der Weg von oben. Tippe ein Feld an, um dort eine Fahne aufzustellen oder wegzunehmen.', en: 'New: this is the path from above. Tap a tile to put up a flag there or take it away.' },
    },
  ],
  learned: {
    de: 'Schwere Aufgaben in Etappen zu zerlegen hilft auch echter KI. Roboter lernen so laufen: erst stehen, dann ein Schritt, dann viele.',
    en: 'Splitting hard tasks into stages helps real AI too. Robots learn to walk this way: first standing, then one step, then many.',
  },
  tips: [
    { de: 'Trainiere einmal ganz ohne Fahnen. Was lernt er dabei?', en: 'Train once without any flags. What does he learn?' },
    { de: 'Das Schwerste ist die Kiste: Sie muss in den Bach. Belohne den Moment, in dem er sie schiebt, also eine Fahne auf dem Feld der Kiste.', en: 'The hardest part is the crate: it has to go into the stream. Reward the moment he pushes it, with a flag on the tile where the crate stands.' },
    { de: 'Stell Fahnen auf Feld 4, auf Feld 7 bei der Kiste und auf Feld 11 hinter dem Bach.', en: 'Put flags on tile 4, on tile 7 at the crate and on tile 11 behind the stream.' },
  ],
  lab: 'school',
  rows: ['...R.P.C.SS..G'],
  senses: ['pathClear', 'rockAhead', 'puddleAhead', 'crateAhead', 'streamAhead'],
  actions: ['jump', 'walk', 'push', 'left', 'right'],
};
