import type { Level } from '../sim/types';

export const strength: Level = {
  id: 8,
  title: { de: 'Hindernis oder Kiste?', en: 'Obstacle or crate?' },
  goal: {
    de: 'Spring über Steine, aber nicht über die Kiste. Die brauchst du noch, oder du gehst an ihr vorbei.',
    en: 'Jump over rocks, but not over the crate. You need it, or you go around it.',
  },
  idea: {
    de: '„Hindernis“ meldet auch Kisten. Sind zwei Signale aktiv, entscheidet die Stärke, welches sich durchsetzt.',
    en: '“Obstacle” reports crates too. When two signals are active, their strength decides which one prevails.',
  },
  coach: [
    {
      at: 'wire:crateAhead>push',
      text: { de: 'Neu: Diese Verbindung ist dicker. Sie hat Stärke 2, ihr Signal zählt doppelt.', en: 'New: this connection is thicker. It has strength 2, so its signal counts double.' },
    },
    {
      at: 'neuron:push',
      text: { de: 'Beim Lauf steht jetzt an jeder Aktion, was bei ihr ankommt. Die höchste Zahl gewinnt.', en: 'During a run, every action now shows what arrives. The highest number wins.' },
    },
  ],
  learned: {
    de: 'Die Stärke einer Verbindung heißt Gewicht. In den Gewichten steckt alles, was ein neuronales Netz weiß.',
    en: 'The strength of a connection is called its weight. Everything a neural network knows is stored in its weights.',
  },
  tips: [
    { de: 'Vor der Kiste sind „Hindernis“ und „Kiste voraus“ gleichzeitig aktiv.', en: 'In front of the crate, “Obstacle” and “Crate ahead” are both active.' },
    { de: 'Dort bekommt „Schieben“ 2 und „Springen“ nur 1. Die Kiste setzt sich also durch.', en: 'There, “Push” gets 2 and “Jump” only 1. So the crate prevails.' },
    { de: '„Weg frei“ zu „Gehen“, „Hindernis“ zu „Springen“, die dicke Verbindung bleibt, wie sie ist.', en: '“Path clear” to “Walk”, “Obstacle” to “Jump”, and leave the thick connection as it is.' },
  ],
  rows: [
    '..R....oS.G',
    '..R..C.SS.G',
  ],
  senses: ['pathClear', 'obstacle', 'crateAhead'],
  actions: ['jump', 'push', 'walk', 'left'],
  features: ['blocking', 'strength', 'sums'],
  start: { wires: [{ from: 'crateAhead', to: 'push', weight: 2 }] },
};
