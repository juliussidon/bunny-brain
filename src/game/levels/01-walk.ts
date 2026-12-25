import type { Level } from '../sim/types';

export const walk: Level = {
  id: 1,
  title: { de: 'Erste Schritte', en: 'First steps' },
  goal: {
    de: 'Bring Mochi zu seiner Möhre.',
    en: 'Get Mochi to his carrot.',
  },
  idea: {
    de: 'Mochi tut nichts von selbst. Erst ein Signal zwischen zwei Neuronen löst etwas aus.',
    en: 'Mochi does nothing by himself. Only a signal between two neurons makes something happen.',
  },
  coach: [
    {
      at: 'neuron:pathClear',
      text: { de: 'Das nimmt Mochi wahr. Leuchtet ein Neuron, sendet es ein Signal. Zieh eine Verbindung zu einer Aktion, oder tippe beide an.', en: 'This is what Mochi senses. A glowing neuron sends a signal. Drag a connection to an action, or tap both.' },
      demo: { kind: 'connect', from: 'pathClear', to: 'walk' },
    },
  ],
  learned: {
    de: 'Ein Neuron schickt ein Signal, das nächste reagiert. Aus solchen Verbindungen besteht jedes neuronale Netz.',
    en: 'One neuron sends a signal, the next one reacts. Every neural network is made of such connections.',
  },
  tips: [
    { de: 'Links steht, was Mochi wahrnimmt. Rechts steht, was er tun kann.', en: 'On the left is what Mochi senses. On the right is what he can do.' },
    { de: 'Der Weg ist die ganze Zeit frei. Was soll Mochi dann tun?', en: 'The path is clear the whole time. What should Mochi do then?' },
    { de: 'Verbinde „Weg frei“ mit „Gehen“ und starte die Simulation.', en: 'Connect “Path clear” to “Walk” and run the simulation.' },
  ],
  rows: ['......G'],
  senses: ['pathClear'],
  actions: ['jump', 'walk'],
};
