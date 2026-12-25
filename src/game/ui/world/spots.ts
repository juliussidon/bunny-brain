// Which places in the world a step's senses are about. No graphics here, so it can be tested.
import { groundAt, keyOf, startLane } from '../../sim/run';
import type { Level, SenseId, Step } from '../../sim/types';

/** `size` = width of the thing in tiles; `y` in crates, like in the simulation. */
export interface Spot { x: number; y: number; z: number; size: number }
/** Where everyday stations and lamp mushrooms stand, and how far the fox walks per step. */
export const STATION = { dx: 1.25, z: -0.95 }, LAMP_Z = -0.86, FOX_STEP = 0.86;
export const lampOffsets = (n: number) => (n === 3 ? [-0.29, 0, 0.29] : [-0.2, 0.2]);

export function spotsOf(level: Level, step: Step): Spot[] {
  const own = step.lane - startLane(level);
  const tile = (dx: number, side = 0): Spot => ({ x: step.x + dx, y: groundAt(level, step.x + dx), z: own + side, size: 1 });
  const lamp = (which: number): Spot => {
    const all = lampOffsets(level.lamps?.[step.x + 1]?.[0].length ?? 2);
    return { x: step.x + 1 + all[which < 0 ? all.length - 1 : which], y: 0, z: LAMP_Z, size: 0.44 };
  };
  const at = (id: SenseId): Spot | null => {
    switch (id) {
      case 'always': case 'size': case 'red': case 'ripe': case 'hasKey': return null; // nothing out there
      case 'gateClosed': return { ...tile(0.5), y: step.y, size: 0.7 }; // stands in front of the tile
      case 'crateRoom': return tile(2);
      case 'leftFree': return tile(0, -1);
      case 'rightFree': return tile(0, 1);
      case 'gapLeft': return tile(1, -1);
      case 'gapRight': return tile(1, 1);
      case 'cloverHere': case 'keyHere': return tile(0);
      case 'keySide': { const key = keyOf(level); return key && key.x === step.x && Math.abs(key.lane - step.lane) === 1 ? tile(0, key.lane - step.lane) : null; }
      case 'foxAhead': case 'foxNear': case 'foxFar': return { ...tile(1), z: (step.fox?.from ?? 0) * FOX_STEP };
      case 'lampLeft': return lamp(0);
      case 'lampMid': return lamp(1);
      case 'lampRight': return lamp(-1);
      default: return level.stations ? { x: step.t + STATION.dx, y: 0, z: STATION.z, size: 0.95 } : tile(1);
    }
  };
  const found = new Map<string, Spot>();
  for (const [id, value] of Object.entries(step.senses)) {
    const spot = value ? at(id as SenseId) : null;
    if (spot) found.set(`${spot.x} ${spot.z}`, spot);
  }
  return [...found.values()];
}
