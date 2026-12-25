import type { Level } from '../sim/types';

export const reward: Level = {
  id: 28,
  title: { de: 'Belohnung', en: 'Reward' },
  goal: {
    de: 'Mochi lernt den Weg zwischen Hecke und Fluss durch Ausprobieren. Du verteilst nur Punkte. Wofür soll es welche geben?',
    en: 'Mochi learns the path between hedge and river by trial and error. You only hand out points. What should earn some?',
  },
  idea: {
    de: 'Niemand zeigt ihm die richtige Aktion. Er probiert herum, und was Punkte bringt, macht er öfter.',
    en: 'Nobody shows him the right action. He tries things out, and does more of whatever earns points.',
  },
  coach: [
    {
      at: 'lab:points',
      text: { de: 'Neu: Plus heißt „mehr davon“, Minus heißt „lass das“. Mochi nimmt dich beim Wort, auch wenn du etwas anderes gemeint hast.', en: 'New: plus means “more of this”, minus means “stop that”. Mochi takes you at your word, even if you meant something else.' },
    },
  ],
  learned: {
    de: 'Das heißt bestärkendes Lernen. So lernten Programme Schach und Go, und auch Chatbots werden damit verfeinert. Das Schwierige ist, genau das zu belohnen, was man wirklich will.',
    en: 'This is called reinforcement learning. Programs learned chess and Go this way, and chatbots are refined with it too. The hard part is rewarding exactly what you really want.',
  },
  tips: [
    { de: 'Ohne Punkte ist Mochi alles egal. Was soll er am Ende erreichen?', en: 'Without points, Mochi does not care about anything. What should he achieve in the end?' },
    { de: 'Probier auch Unsinn aus: Was macht er, wenn jeder Schritt Punkte bringt? Und wenn jeder Schritt welche kostet?', en: 'Try some nonsense too: what does he do if every step earns points? And if every step costs some?' },
    { de: 'Plus für die Möhre, Minus fürs Anstoßen, nichts für Schritte.', en: 'Plus for the carrot, minus for bumping, nothing for steps.' },
  ],
  lab: 'reward',
  rows: [
    '....P...G',
    '..R..P..G',
    '.....R..G',
  ],
  edges: { left: 'hedge', right: 'stream' },
  senses: ['pathClear', 'rockAhead', 'puddleAhead'],
  actions: ['jump', 'walk', 'left', 'right'],
};
