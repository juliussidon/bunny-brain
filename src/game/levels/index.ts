import type { Level, Text } from '../sim/types';
import { walk } from './01-walk';
import { rocks } from './02-rocks';
import { puddles } from './03-puddles';
import { hedges } from './04-hedges';
import { gates } from './05-gates';
import { notEvery } from './06-not-every';
import { stream } from './07-stream';
import { strength } from './08-strength';
import { onlyWeights } from './09-only-weights';
import { ledge } from './10-ledge';
import { majority } from './11-majority';
import { votes } from './12-votes';
import { both } from './13-both';
import { allThree } from './14-all-three';
import { exactlyOne } from './15-exactly-one';
import { teams } from './16-teams';
import { exactlyTwo } from './17-exactly-two';
import { wholeBrain } from './18-whole-brain';
import { carrots } from './19-carrots';
import { beds } from './20-beds';
import { visitors } from './21-visitors';
import { letters } from './22-letters';
import { doors } from './23-doors';
import { byHand } from './24-by-hand';
import { teacher } from './25-teacher';
import { labels } from './26-labels';
import { neurons } from './27-neurons';
import { reward } from './28-reward';
import { clover } from './29-clover';
import { fox } from './30-fox';
import { school } from './31-school';
import { race } from './32-race';
import { key } from './33-key';
import { abroad } from './34-abroad';

export const LEVELS: Level[] = [
  walk, rocks, puddles, hedges, gates, notEvery,
  stream, strength, onlyWeights, ledge, majority, votes,
  both, allThree, exactlyOne, teams, exactlyTwo, wholeBrain,
  carrots, beds, visitors, letters, doors,
  byHand, teacher, labels, neurons,
  reward, clover, fox, school, race,
  key, abroad,
];

/** Chapters in the level list; `from` = first level. */
export const CHAPTERS: { from: number; title: Text }[] = [
  { from: 1, title: { de: 'Signale', en: 'Signals' } },
  { from: 5, title: { de: 'Blockieren und Gewichte', en: 'Blocking and weights' } },
  { from: 13, title: { de: 'Neuronen', en: 'Neurons' } },
  { from: 24, title: { de: 'Lernen', en: 'Learning' } },
  { from: 28, title: { de: 'Belohnungen', en: 'Rewards' } },
];
