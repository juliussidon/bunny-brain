import type { Level } from '../sim/types';

export const labels: Level = {
  id: 26,
  title: { de: 'Falsche Schilder', en: 'Wrong signs' },
  goal: {
    de: 'Jemand hat drei Schilder falsch herum aufgehängt, und Mochi lernt Unsinn. Finde sie und dreh sie um. Die Regel bleibt: Groß und blass ist genießbar.',
    en: 'Someone turned three signs the wrong way round, and Mochi learns nonsense. Find them and turn them around. The rule stays the same: big and pale is edible.',
  },
  idea: {
    de: 'Ein Netz glaubt, was man ihm sagt. Gute Daten sind oft wichtiger als ein schlaues Netz.',
    en: 'A network believes what it is told. Good data often matters more than a clever network.',
  },
  coach: [
    {
      at: 'lab:tray',
      text: { de: 'Neu: Unter jedem Pilz hängt sein Schild. Tippe einen Pilz an, um das Schild umzudrehen. Mochi lernt sofort neu.', en: 'New: every mushroom has its sign below it. Tap a mushroom to turn its sign around. Mochi learns again straight away.' },
    },
    {
      at: 'lab:map',
      text: { de: 'Hier siehst du, wie sich seine Meinung verschiebt, sobald ein Schild stimmt.', en: 'Here you can see his opinion shift as soon as a sign is right.' },
    },
  ],
  learned: {
    de: 'Daten aufräumen ist ein großer Teil der Arbeit an echter KI. Ein paar falsche Beispiele können viel verderben.',
    en: 'Cleaning data is a large part of the work on real AI. A few wrong examples can spoil a lot.',
  },
  tips: [
    { de: 'Geh die Pilze einzeln durch: Passt das Schild zu Größe und Farbe?', en: 'Go through the mushrooms one by one: does the sign match size and colour?' },
    { de: 'Ein Pilz steht zu Unrecht als ungenießbar da, zwei zu Unrecht als genießbar.', en: 'One mushroom is wrongly marked inedible, two are wrongly marked edible.' },
    { de: 'Falsch sind ein großer, sehr blasser Pilz und zwei kleine: ein blasser und ein roter.', en: 'The wrong ones are a large, very pale mushroom and two small ones: a pale one and a red one.' },
  ],
  lab: 'signs',
  rows: ['.........G'],
  senses: ['size', 'red', 'always'],
  actions: ['eat'],
};
