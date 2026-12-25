import type { Level } from '../sim/types';

export const doors: Level = {
  id: 23,
  title: { de: 'Der Türcode', en: 'The door code' },
  goal: {
    de: 'Sind das linke und das rechte Licht gleich, also beide an oder beide aus, muss Mochi klopfen. Sind sie verschieden, muss er klingeln.',
    en: 'If the left and the right light are the same, both on or both off, Mochi has to knock. If they differ, he has to ring.',
  },
  idea: {
    de: 'Nicht jedes Signal ist wichtig. Ein gutes Netz lernt auch, was es ignorieren kann.',
    en: 'Not every signal matters. A good network also learns what it can ignore.',
  },
  learned: {
    de: 'Code geknackt! Das mittlere Licht war nur Ablenkung. Unwichtiges zu ignorieren gehört zum Schwersten, was Netze lernen müssen.',
    en: 'Code cracked! The middle light was only a distraction. Ignoring what does not matter is one of the hardest things networks have to learn.',
  },
  tips: [
    { de: 'Das mittlere Licht kommt in der Regel gar nicht vor. Du musst es nicht anschließen.', en: 'The rule never mentions the middle light. You do not have to connect it.' },
    { de: '„Dauersignal“ sorgt fürs Klopfen, auch wenn alles aus ist. Ein einzelnes äußeres Licht spricht fürs Klingeln, beide zusammen dagegen.', en: 'The constant signal takes care of knocking, even when everything is off. A single outer light speaks for ringing, both together against it.' },
    { de: '„Immer an“ zu „Klopfen“. Linkes und rechtes Licht zu „Klingeln“ und zu „Neuron A“. „Neuron A“ blockierend zu „Klingeln“ mit Stärke 2.', en: '“Always on” to “Knock”. Left and right light to “Ring” and to “Neuron A”. “Neuron A” blocking to “Ring” with strength 2.' },
  ],
  rows: ['.........G'],
  stations: {
    kind: 'doors',
    list: [
      { seen: ['codeLeft', 'codeRight'], right: 'knock' },
      { seen: ['codeLeft', 'codeMid'], right: 'ring' },
      { seen: ['codeMid'], right: 'knock' },
      { seen: ['codeRight'], right: 'ring' },
      { seen: ['codeLeft', 'codeMid', 'codeRight'], right: 'knock' },
      { seen: ['codeMid', 'codeRight'], right: 'ring' },
      { seen: [], right: 'knock' },
      { seen: ['codeLeft'], right: 'ring' },
    ],
  },
  senses: ['codeLeft', 'codeMid', 'codeRight', 'always'],
  hidden: ['h1', 'h2'],
  actions: ['ring', 'knock'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
