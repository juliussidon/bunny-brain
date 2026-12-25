import type { Level } from '../sim/types';

export const beds: Level = {
  id: 20,
  title: { de: 'Beete gießen', en: 'Watering the beds' },
  goal: {
    de: 'Trockene Beete gießen, aber nicht, wenn es regnet. Steht ein Keimling im Regen, soll Mochi ihn abdecken. Sonst nichts tun.',
    en: 'Water dry beds, but not while it rains. If a seedling stands in the rain, Mochi should cover it. Otherwise do nothing.',
  },
  idea: {
    de: 'Ein Signal darf an mehrere Stellen gehen: Regen verhindert das eine und löst das andere mit aus.',
    en: 'One signal may go to several places: rain prevents one thing and helps to trigger another.',
  },
  learned: {
    de: 'Regen wirkte hier doppelt: als Bremse und als Auslöser. In großen Netzen ist jedes Neuron mit Tausenden anderen verbunden.',
    en: 'Rain did two jobs here: brake and trigger. In large networks, every neuron is connected to thousands of others.',
  },
  tips: [
    { de: 'Teile die Aufgabe: erst das Gießen, dann das Abdecken.', en: 'Split the task: watering first, then covering.' },
    { de: 'Gießen geht ohne Neuron dazwischen: „Trocken“ hilft, „Regen“ blockiert. Abdecken braucht zwei Dinge gleichzeitig.', en: 'Watering needs no neuron in between: “Dry” helps, “Rain” blocks. Covering needs two things at the same time.' },
    { de: '„Trocken“ zu „Gießen“, „Regen“ blockierend zu „Gießen“. „Regen“ und „Keimling“ zu „Neuron A“, „Neuron A“ zu „Abdecken“.', en: '“Dry” to “Water”, “Rain” blocking to “Water”. “Rain” and “Seedling” to “Neuron A”, “Neuron A” to “Cover”.' },
  ],
  rows: ['........G'],
  stations: {
    kind: 'beds',
    list: [
      { seen: ['dry'], right: 'water' },
      { seen: ['dry', 'rain'], right: null },
      { seen: ['rain', 'seedling'], right: 'cover' },
      { seen: ['dry', 'seedling'], right: 'water' },
      { seen: ['rain'], right: null },
      { seen: ['dry', 'rain', 'seedling'], right: 'cover' },
      { seen: ['seedling'], right: null },
    ],
  },
  senses: ['dry', 'rain', 'seedling'],
  hidden: ['h1'],
  actions: ['water', 'cover'],
  features: ['blocking', 'strength', 'threshold', 'sums'],
};
