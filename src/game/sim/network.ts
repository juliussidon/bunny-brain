import type { ActionId, Hidden, HiddenId, Level, Network, NeuronId, Senses, Totals, Wire } from './types';

export const thresholdOf = (net: Network, id: HiddenId) => net.thresholds?.[id] ?? 1;

/**
 * Lets the signals flow once from left to right.
 * In-between neurons pass on what exceeds their threshold (at most 1).
 * The action with the highest total above 0 wins; on a tie, the one listed first.
 */
export function decide(net: Network, senses: Senses, actions: ActionId[], hiddenIds: HiddenId[] = []): { hidden: Hidden; totals: Totals; action: ActionId | null } {
  const signals: Partial<Record<NeuronId, number>> = { ...senses };
  const incoming = (to: NeuronId) => net.wires.reduce((sum, w) => (w.to === to ? sum + (signals[w.from] ?? 0) * w.weight : sum), 0);
  const hidden: Hidden = {};
  for (const id of hiddenIds) hidden[id] = Math.min(1, Math.max(0, incoming(id) - thresholdOf(net, id)));
  Object.assign(signals, hidden);

  const totals: Totals = {};
  let action: ActionId | null = null;
  let best = 0;
  for (const a of actions) {
    const total = incoming(a);
    totals[a] = total;
    if (total > best) { best = total; action = a; }
  }
  return { hidden, totals, action };
}

const same = (from: NeuronId, to: NeuronId) => (w: Wire) => w.from === from && w.to === to;

export function addWire(net: Network, from: Wire['from'], to: Wire['to']): Network {
  return net.wires.some(same(from, to)) ? net : { ...net, wires: [...net.wires, { from, to, weight: 1 }] };
}
export function setWeight(net: Network, from: Wire['from'], to: Wire['to'], weight: number): Network {
  const match = same(from, to);
  return { ...net, wires: net.wires.map((w) => (match(w) ? { ...w, weight } : w)) };
}
export function removeWire(net: Network, from: Wire['from'], to: Wire['to']): Network {
  const match = same(from, to);
  return { ...net, wires: net.wires.filter((w) => !match(w)) };
}
export function setThreshold(net: Network, id: HiddenId, value: number): Network {
  return { ...net, thresholds: { ...net.thresholds, [id]: value } };
}

/** What the player finds when opening a level for the first time. */
export const startOf = (level: Level): Network => level.start ?? { wires: [] };
/** Same connections, weights and thresholds, in any order? */
export function sameNetwork(a: Network, b: Network): boolean {
  const text = (net: Network) => [...net.wires.map((w) => `${w.from}>${w.to}:${w.weight}`), ...Object.entries(net.thresholds ?? {}).filter(([, v]) => v !== 1).map(([h, v]) => `${h}=${v}`)].sort().join();
  return text(a) === text(b);
}
/** Can any signal get as far as an action? Without that, a run is pointless. Says nothing about whether it is a solution. */
export function reachesAction(net: Network, actions: ActionId[]): boolean {
  const helps = net.wires.filter((w) => w.weight > 0), into = (id: NeuronId) => helps.some((w) => w.to === id);
  return helps.some((w) => (actions as NeuronId[]).includes(w.to) && (!/^h\d$/.test(w.from) || into(w.from)));
}
