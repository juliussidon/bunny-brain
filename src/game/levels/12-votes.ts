import type { Level } from '../sim/types';

export const votes: Level = {
  id: 12,
  title: { de: 'Nicht jede Stimme zählt gleich', en: 'Not every vote counts the same' },
  goal: {
    de: 'Der linke Pilz weiß es am besten: Leuchtet er, trägt das Blatt immer. Ohne ihn müssen beide anderen leuchten.',
    en: 'The left mushroom knows best: when it glows, the pad always holds. Without it, both others must glow.',
  },
  idea: {
    de: 'Gewichte sagen, wie wichtig ein Signal ist. So kann ein Netz einem Hinweis mehr vertrauen als einem anderen.',
    en: 'Weights say how important a signal is. That way a network can trust one clue more than another.',
  },
  learned: {
    de: 'Wichtige Signale bekommen große Gewichte. So gewichtet zum Beispiel ein Spamfilter verdächtige Wörter.',
    en: 'Important signals get large weights. A spam filter, for example, weighs suspicious words this way.',
  },
  tips: [
    { de: 'Du kennst die Bremse aus dem letzten Level. Hier fehlt sie noch.', en: 'You know the brake from the last level. Here it is still missing.' },
    { de: 'Links allein muss mehr bringen, als die Bremse abzieht. Die anderen schaffen es nur gemeinsam.', en: 'Left alone must bring more than the brake takes away. The others only manage it together.' },
    { de: 'Alle drei Pilze zu „Gehen“, der linke mit Stärke 2. Dazu „Immer an“ blockierend zu „Gehen“.', en: 'All three mushrooms to “Walk”, the left one with strength 2. Plus “Always on” blocking to “Walk”.' },
  ],
  rows: ['........G'],
  lamps: { 1: ['010', '100', '001'], 2: ['010', '011', '000'], 3: ['110', '000', '001'], 4: ['101', '010', '001'], 5: ['010', '000', '111'], 6: ['001', '000', '100'], 7: ['010', '011', '001'], 8: ['010', '110', '000'] },
  holds: ['100', '110', '101', '111', '011'],
  senses: ['lampLeft', 'lampMid', 'lampRight', 'always'],
  actions: ['jump', 'walk'],
  features: ['blocking', 'strength', 'sums'],
};
