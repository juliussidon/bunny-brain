// Shows where to click next: one button glows softly (style: [data-cue] in Game.astro).
/** `free` = nothing else asks for attention right now (card, bubble, level map). */
export function createCue(free: () => boolean) {
  let timer = 0, shown: HTMLElement | null = null;
  function clear() { clearTimeout(timer); shown?.removeAttribute('data-cue'); shown = null; }
  return {
    clear,
    /** After `delay` ms, and as soon as the player is free, the button that `pick` then names glows. */
    plan(delay: number, pick: () => HTMLElement | null) {
      clear();
      const go = () => {
        if (!free()) { timer = window.setTimeout(go, 300); return; }
        shown = pick();
        shown?.setAttribute('data-cue', '');
      };
      timer = window.setTimeout(go, delay);
    },
  };
}
