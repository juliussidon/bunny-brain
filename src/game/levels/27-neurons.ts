import type { Level } from '../sim/types';

export const neurons: Level = {
  id: 27,
  title: { de: 'Zwei Büsche', en: 'Two bushes' },
  goal: {
    de: 'Mochi soll nur reife Beeren fressen. Jeder Busch bekommt sein eigenes Netz. Verteil 6 Neuronen auf beide und trainiere sie.',
    en: 'Mochi should only eat ripe berries. Each bush gets its own network. Split 6 neurons between them and train both.',
  },
  idea: {
    de: 'Ein Neuron zieht eine gerade Grenze. Mehrere zusammen bilden Formen. Je verwinkelter die Form, desto mehr Neuronen braucht das Netz.',
    en: 'One neuron draws one straight border. Several together form shapes. The more corners a shape has, the more neurons the network needs.',
  },
  coach: [
    {
      at: 'lab:neurons',
      text: { de: 'Neu: Du bestimmst den Bauplan. Mehr als 6 Neuronen gibt es nicht. Welcher Busch ist schwieriger?', en: 'New: you decide the blueprint. There are no more than 6 neurons. Which bush is harder?' },
    },
    {
      at: 'lab:map',
      text: { de: 'Jeder Busch hat seine eigene Karte. Hell heißt: Mochi hält die Beere für reif.', en: 'Each bush has its own map. Bright means: Mochi thinks the berry is ripe.' },
    },
  ],
  learned: {
    de: 'Der Fehler wird von hinten nach vorn durch das Netz gereicht, damit auch die mittleren Neuronen lernen. Das heißt Backpropagation und steckt in fast jeder heutigen KI.',
    en: 'The error is passed back through the network so that the neurons in the middle learn too. This is called backpropagation, and it is in almost every AI today.',
  },
  tips: [
    { de: 'Trainiere erst einmal mit wenigen Neuronen und vergleich die hellen Flächen mit den reifen Beeren. Wo fehlt eine Grenze?', en: 'Train with just a few neurons first and compare the bright areas with the ripe berries. Where is a border missing?' },
    { de: 'Die reifen roten Beeren liegen in einem Streifen, dafür reichen zwei Grenzen. Die reifen blauen liegen auf einer Insel, die rundum abgegrenzt sein muss.', en: 'The ripe red berries lie in a strip, so two borders are enough. The ripe blue ones lie on an island that needs a border all around.' },
    { de: 'Gib dem roten Busch 2 Neuronen und dem blauen 4. Dann trainiere bis zum Ende.', en: 'Give the red bush 2 neurons and the blue one 4. Then train to the end.' },
  ],
  lab: 'hidden',
  rows: ['.........G'],
  senses: ['size', 'ripe', 'always'],
  hidden: ['h1', 'h2', 'h3', 'h4'],
  actions: ['eat'],
};
