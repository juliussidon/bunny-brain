import type { Level } from '../sim/types';

export const visitors: Level = {
  id: 21,
  title: { de: 'Vier Besucher', en: 'Four visitors' },
  goal: {
    de: 'Versteck Mochi vor Paprika, dem Fuchs, und Grummel, dem Dachs. Piks, dem Igel, und Nusi, dem Streifenhörnchen, soll er winken.',
    en: 'Hide Mochi from Paprika the fox and Grumble the badger. He should wave to Piks the hedgehog and Nusi the chipmunk.',
  },
  idea: {
    de: 'Mochi sieht nur drei Merkmale, und keines davon verrät allein, wer da kommt. Erst die Mischung macht das Tier.',
    en: 'Mochi only sees three features, and none of them alone gives away who is coming. Only the mix makes the animal.',
  },
  coach: [
    {
      at: 'neuron:stripes',
      text: { de: 'Neu: Streifen. Grummel und Nusi haben welche. Paprika hat Nase und Schwanz, Grummel Nase und Streifen, Nusi Schwanz und Streifen, Piks nur die Nase.', en: 'New: stripes. Grumble and Nusi have some. Paprika has nose and tail, Grumble nose and stripes, Nusi tail and stripes, Piks only the nose.' },
    },
  ],
  learned: {
    de: 'Dein Netz hat vier Tiere an nur drei Merkmalen unterschieden. Bilderkennung macht das genauso, nur mit sehr vielen Merkmalen.',
    en: 'Your network told four animals apart by just three features. Image recognition does the same, only with very many features.',
  },
  tips: [
    { de: 'Vergleich die Tiere paarweise: Was haben Paprika und Grummel, das Piks nicht hat? Und warum passt das auch auf Nusi?', en: 'Compare the animals in pairs: what do Paprika and Grumble have that Piks does not? And why does that fit Nusi too?' },
    { de: 'Schwanz und Streifen dürfen beide zum Verstecken führen. Nur Nusi hat beides zugleich, und genau dafür ist „Neuron A“ gut.', en: 'Tail and stripes may both lead to hiding. Only Nusi has both at once, and that is what “Neuron A” is good for.' },
    { de: '„Buschiger Schwanz“ und „Streifen“ zu „Verstecken“ und beide zu „Neuron A“. „Neuron A“ zu „Winken“ mit Stärke 3. „Spitze Nase“ zu „Winken“.', en: '“Bushy tail” and “Stripes” to “Hide” and both to “Neuron A”. “Neuron A” to “Wave” with strength 3. “Pointy nose” to “Wave”.' },
  ],
  rows: ['.....G'],
  stations: {
    kind: 'visitors',
    list: [
      { seen: ['snout'], right: 'wave' },
      { seen: ['snout', 'tail'], right: 'hide' },
      { seen: ['tail', 'stripes'], right: 'wave' },
      { seen: ['snout', 'stripes'], right: 'hide' },
    ],
  },
  senses: ['snout', 'tail', 'stripes'],
  hidden: ['h1'],
  actions: ['hide', 'wave'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
