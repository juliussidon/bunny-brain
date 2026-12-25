/** Calls `fn` every frame. Long gaps (hidden tab) count as 100 ms, so a run pauses instead of skipping ahead. */
export function onFrame(fn: (dtMs: number) => void): () => void {
  let id = 0;
  let last = performance.now();
  const loop = (now: number) => {
    id = requestAnimationFrame(loop);
    fn(Math.min(100, Math.max(0, now - last)));
    last = now;
  };
  id = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(id);
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Share of a step in which the network "thinks" before the rabbit moves. */
export const THINK = 0.42;
