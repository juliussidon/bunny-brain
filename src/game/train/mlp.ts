// A small network with one hidden layer, trained with backpropagation.
import type { Shroom } from './learn';

/** hidden[i] = weights of neuron i for [size, red, bias]; out = weights of the hidden neurons, then the bias. */
export interface Mlp { hidden: number[][]; out: number[] }

export function makeMlp(neurons: number, rand: () => number): Mlp {
  const r = (range: number) => (rand() * 2 - 1) * range;
  return { hidden: Array.from({ length: neurons }, () => [r(4), r(4), r(2)]), out: Array.from({ length: neurons + 1 }, () => r(1)) };
}
const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
const inputs = (s: Shroom) => [s.size, s.red, 1];

export function forward(net: Mlp, s: Shroom): { hidden: number[]; p: number } {
  const x = inputs(s);
  const hidden = net.hidden.map((w) => Math.tanh(w.reduce((sum, v, i) => sum + v * x[i], 0)));
  return { hidden, p: sigmoid(hidden.reduce((sum, h, i) => sum + h * net.out[i], net.out[hidden.length])) };
}

/** One learning step: the mistake at the output is passed back to the neurons in between. */
export function backprop(net: Mlp, s: Shroom, rate: number): Mlp {
  const x = inputs(s), { hidden, p } = forward(net, s);
  const push = rate * ((s.tasty ? 1 : 0) - p);
  return {
    out: net.out.map((w, i) => w + push * (i < hidden.length ? hidden[i] : 1)),
    hidden: net.hidden.map((w, i) => { const share = push * net.out[i] * (1 - hidden[i] ** 2); return w.map((v, k) => v + share * x[k]); }),
  };
}
