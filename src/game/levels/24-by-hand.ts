import type { Level } from '../sim/types';

export const byHand: Level = {
  id: 24,
  title: { de: 'Von Hand', en: 'By hand' },
  goal: {
    de: 'Genießbar ist ein Pilz nur, wenn er groß und blass ist. Kleine sind noch nicht ausgewachsen, rote giftig. Stell Mochi in drei Schritten darauf ein. Im Test hat er 3 Herzen: 6 von 8 richtig, und er kommt durch.',
    en: 'A mushroom is only edible if it is big and pale. Small ones are not fully grown yet, red ones are poisonous. Adjust Mochi to that in three steps. In the test he has 3 hearts: 6 of 8 right and he makes it.',
  },
  idea: {
    de: 'Bisher war ein Signal an oder aus. Jetzt ist es eine Zahl von 0 bis 1: 0 heißt ganz blass oder ganz klein, 1 heißt knallrot oder riesig.',
    en: 'So far, a signal was on or off. Now it is a number from 0 to 1: 0 means very pale or very small, 1 means bright red or huge.',
  },
  coach: [
    {
      at: 'lab:rule',
      text: { de: 'Hier steht immer, welche Pilze genießbar sind. Mochi kennt diese Regel nicht.', en: 'This always tells you which mushrooms are edible. Mochi does not know this rule.' },
    },
    {
      at: 'lab:dials',
      text: { de: 'Neu: die Grundlaune, bei Netzen heißt sie Bias. Sie sagt, wie gern Mochi frisst, bevor er überhaupt hinschaut. Zieh sie nach rechts.', en: 'New: the basic mood, called bias in networks. It says how keen Mochi is to eat before he even looks. Drag it to the right.' },
    },
  ],
  learned: {
    de: 'Mit drei Gewichten geht das noch von Hand. Große KI-Modelle haben Milliarden davon. Deshalb müssen sie selbst lernen.',
    en: 'With three weights you can still do it by hand. Large AI models have billions. That is why they have to learn by themselves.',
  },
  tips: [
    { de: 'Unter den Reglern rechnet Mochi dir einen Pilz vor. Über 0 frisst er ihn, sonst lässt er ihn liegen.', en: 'Below the sliders, Mochi does the sum for one mushroom. Above 0 he eats it, otherwise he leaves it.' },
    { de: 'Rötere Pilze sollen abschrecken, also ins Minus. Größere sollen anlocken, also ins Plus. Frisst er dann zu viel, senk die Grundlaune.', en: 'Redder mushrooms should put him off, so go below zero. Bigger ones should attract him, so go above zero. If he then eats too much, lower the basic mood.' },
    { de: 'Versuch es mit Grundlaune −2, rötere Pilze −6 und größere Pilze 6.', en: 'Try basic mood −2, redder mushrooms −6 and bigger mushrooms 6.' },
  ],
  lab: 'dials',
  rows: ['.........G'],
  senses: ['size', 'red', 'always'],
  actions: ['eat'],
};
