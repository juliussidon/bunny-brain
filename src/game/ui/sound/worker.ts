// Calculates the sounds beside the game: up to a quarter of a second each, which would be a hitch in the picture.
import { cricket, crickets, SOUNDS, stream, type Stereo } from './synth';

/** The first ones are needed first. */
const { button, start, jump, won, missed, ...rest } = SOUNDS;
const ALL: Record<string, () => Stereo> = { button, start, stream, crickets, jump, won, missed, ...rest, cricket0: () => cricket(0), cricket1: () => cricket(1) };
for (const [name, make] of Object.entries(ALL)) {
  const [l, r] = make();
  (self as unknown as Worker).postMessage({ name, l, r }, [l.buffer, r.buffer]);
}
