import type { Level } from '../sim/types';

export const teacher: Level = {
  id: 25,
  title: { de: 'Du bist der Lehrer', en: 'You are the teacher' },
  goal: {
    de: 'Zeige Mochi 3 Pilze und sag ihm, ob sie genießbar oder ungenießbar sind. Es gilt dieselbe Regel wie eben: Groß und blass ist genießbar.',
    en: 'Show Mochi 3 mushrooms and tell him whether they are edible or inedible. The same rule applies as before: big and pale is edible.',
  },
  idea: {
    de: 'Mochi bekommt die Regel nie zu hören. Er sieht nur deine Beispiele und stellt seine Gewichte selbst ein.',
    en: 'Mochi never hears the rule. He only sees your examples and sets his weights by himself.',
  },
  coach: [
    {
      at: 'lab:tray',
      text: { de: 'Tippe einen Pilz an, um ihn Mochi zu zeigen. Dann sagst du ihm, was er ist.', en: 'Tap a mushroom to show it to Mochi. Then you tell him what it is.' },
    },
    {
      at: 'lab:map',
      text: { de: 'Neu: So stellt sich Mochi alle Pilze vor. Rechts sind große, oben rote. Was in der hellen Fläche liegt, hält er für genießbar.', en: 'New: this is how Mochi pictures all mushrooms. Large ones on the right, red ones at the top. Whatever lies in the bright area, he thinks is edible.' },
    },
  ],
  learned: {
    de: 'Das heißt überwachtes Lernen: Beispiele mit richtiger Antwort. Zeigt man einer KI nur einen Teil der Welt, urteilt sie über den Rest falsch.',
    en: 'This is called supervised learning: examples with the right answer. If you show an AI only part of the world, it misjudges the rest.',
  },
  tips: [
    { de: 'Was lernt Mochi, wenn er nur genießbare Pilze sieht? Dass alles genießbar ist.', en: 'What does Mochi learn if he only sees edible mushrooms? That everything is edible.' },
    { de: 'Zeig ihm beide Sorten. Er muss sehen, dass klein schlecht ist, und auch, dass rot schlecht ist.', en: 'Show him both kinds. He has to see that small is bad, and also that red is bad.' },
    { de: 'Nimm einen großen blassen, einen kleinen blassen und einen großen roten Pilz.', en: 'Take one large pale, one small pale and one large red mushroom.' },
  ],
  lab: 'show',
  rows: ['.........G'],
  senses: ['size', 'red', 'always'],
  actions: ['eat'],
};
