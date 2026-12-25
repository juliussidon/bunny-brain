// Clouds close while something loads and open again when it is ready. Building a level keeps the browser busy for up to
// a second; everything that moves here is transform and opacity in CSS, which goes on smoothly meanwhile.
const CLOSE = 340, OPEN = 420; // ms, as in Game.astro
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** A few frames, so the new picture has really been drawn. Hidden tabs draw nothing, so there is a limit. */
const drawn = () => Promise.race([new Promise<void>((r) => { let n = 3; const f = () => { if (n--) requestAnimationFrame(f); else r(); }; f(); }), wait(400)]);

export function createVeil(root: HTMLElement) {
  let busy = false;
  async function open() {
    await drawn();
    root.dataset.veil = 'open';
  }
  return {
    /** The page starts with closed clouds. */
    open,
    /** `work` happens unseen, `after` as soon as the view is free again. */
    async travel(work: () => void, after: () => void) {
      if (busy) return;
      busy = true; root.inert = true; // no clicks or keys on the way
      root.dataset.veil = 'shut';
      await wait(CLOSE);
      try { work(); } finally {
        await open();
        await wait(OPEN + 130); // the new island is seen for a moment before the card covers it
        root.inert = false; busy = false;
      }
      after();
    },
  };
}
