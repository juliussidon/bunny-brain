import type { Level } from '../sim/types';
import { pathOf, ROUTES } from '../train/routes';

export const abroad: Level = {
  id: 34,
  title: { de: 'Der fremde Weg', en: 'The unknown path' },
  goal: {
    de: 'Wähl 3 Übungswege für Mochi. Getestet wird er auf einem Weg, den er noch nie gesehen hat. Dort kommt alles vor: Stein, Pfütze, Lücke links und Lücke rechts.',
    en: 'Choose 3 practice paths for Mochi. He is tested on a path he has never seen. Everything appears there: rock, puddle, gap on the left and gap on the right.',
  },
  idea: {
    de: 'Wer auswendig lernt, scheitert an Neuem. Wer verstanden hat, was bei einem Stein zu tun ist, kann es überall.',
    en: 'If you learn by heart, you fail at anything new. If you understand what to do at a rock, you can do it anywhere.',
  },
  coach: [
    {
      at: 'lab:routes',
      text: { de: 'Neu: Das sind Übungswege. Die Zeichen zeigen, was auf ihnen vorkommt. Tippe 3 davon an.', en: 'New: these are practice paths. The signs show what appears on them. Tap 3 of them.' },
    },
  ],
  learned: {
    de: 'Das heißt Verallgemeinern, und darum geht es beim Lernen. Signale, Gewichte, Bias, verborgene Neuronen, Beispiele und Belohnung: Du kennst jetzt die Grundlagen neuronaler Netze.',
    en: 'This is called generalising, and it is what learning is about. Signals, weights, bias, hidden neurons, examples and reward: you now know the basics of neural networks.',
  },
  tips: [
    { de: 'Kann Mochi über eine Pfütze springen, wenn er nie eine gesehen hat?', en: 'Can Mochi jump over a puddle if he has never seen one?' },
    { de: 'Vier Dinge muss er üben, und jeder Weg zeigt höchstens zwei. Nimm keine Wege, die zweimal dasselbe zeigen, wenn dir etwas fehlt.', en: 'He has to practise four things, and each path shows two at most. Do not take paths that show the same thing twice if something is missing.' },
    { de: 'Nimm Weg 2, 4 und 5: Pfütze und Lücke links, Lücke rechts und Pfütze, Stein und Lücke rechts.', en: 'Take paths 2, 4 and 5: puddle and gap on the left, gap on the right and puddle, rock and gap on the right.' },
  ],
  lab: 'abroad',
  rows: pathOf(ROUTES[0]),
  senses: ['pathClear', 'rockAhead', 'puddleAhead', 'gapLeft', 'gapRight'],
  actions: ['walk', 'jump', 'left', 'right'],
};
