// Canvas behind/above the wires: a faint drifting background network and the light pulses.
export interface PulsePath { path: SVGPathElement; color: string; progress: number; /** strength, 1 to 3 */ size: number }

interface Dot { x: number; y: number; vx: number; vy: number; r: number }

export function createPulses(canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext('2d')!;
  let w = 0, h = 0;
  const dots: Dot[] = Array.from({ length: 34 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.4,
    vx: (Math.random() - 0.5) * 0.000012, vy: (Math.random() - 0.5) * 0.000012,
  }));

  function background() {
    const reach = Math.min(170, w * 0.28);
    for (let i = 0; i < dots.length; i++) {
      const a = dots[i];
      for (let j = i + 1; j < dots.length; j++) {
        const b = dots[j];
        const d = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
        if (d > reach) continue;
        ctx.strokeStyle = `rgba(110,150,220,${0.2 * (1 - d / reach)})`;
        ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(130,170,235,.36)';
      ctx.beginPath(); ctx.arc(a.x * w, a.y * h, a.r, 0, 7); ctx.fill();
    }
  }

  /** One soft dot per colour, drawn once: much cheaper than a new gradient for every dot. */
  const stamps = new Map<string, HTMLCanvasElement>();
  function stamp(color: string) {
    let c = stamps.get(color);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, color); g.addColorStop(0.3, `${color}99`); g.addColorStop(1, `${color}00`);
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); stamps.set(color, c);
    }
    return c;
  }
  /** A drop of light with a long tail; stronger connections carry bigger ones. */
  function pulse({ path, color, progress, size }: PulsePath) {
    const length = path.getTotalLength(), big = 12 + size * 3.5, tail = 20, head = progress * 1.16;
    const dot = (c: string, x: number, y: number, r: number, alpha: number) => { ctx.globalAlpha = alpha; ctx.drawImage(stamp(c), x - r, y - r, r * 2, r * 2); };
    ctx.globalCompositeOperation = 'lighter';
    for (let k = tail; k >= 0; k--) {
      const at = head - k * 0.012;
      if (at < 0 || at > 1) continue;
      const p = path.getPointAtLength(at * length), fade = 1 - k / (tail + 1);
      dot(color, p.x, p.y, big * (0.35 + 0.65 * fade), 0.75 * fade);
      if (k < 7) dot('#ffffff', p.x, p.y, big * 0.5 * fade, 0.8 * fade);
    }
    if (head > 0.96) { // splashes when it arrives
      const p = path.getPointAtLength(length), k = Math.min(1, (head - 0.96) / 0.2);
      dot(color, p.x, p.y, big * (1 + k * 1.6), 0.8 * (1 - k));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  return {
    resize(width: number, height: number) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      w = width; h = height;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    draw(dt: number, paths: PulsePath[]) {
      ctx.clearRect(0, 0, w, h);
      if (!still) for (const d of dots) {
        d.x = (d.x + d.vx * dt + 1) % 1;
        d.y = (d.y + d.vy * dt + 1) % 1;
      }
      background();
      if (!still) for (const p of paths) pulse(p);
    },
  };
}
