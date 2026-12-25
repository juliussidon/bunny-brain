// Shared types of the game. The simulation knows nothing about graphics.
export type Lang = 'de' | 'en';
export type Text = Record<Lang, string>;

export type SenseId =
  | 'pathClear' | 'obstacle' | 'rockAhead' | 'puddleAhead' | 'streamAhead' | 'gateClosed' | 'crateAhead' | 'crateRoom' | 'wallAhead'
  | 'leftFree' | 'rightFree' | 'lampLeft' | 'lampMid' | 'lampRight'
  | 'orange' | 'grown' | 'worm' | 'dry' | 'rain' | 'seedling' | 'snout' | 'tail' | 'stripes' | 'codeLeft' | 'codeMid' | 'codeRight' | 'stampRed' | 'stampBlue' | 'stampGold' // everyday tasks
  | 'foxAhead' | 'foxNear' | 'foxFar' | 'cloverHere' | 'keySide' | 'keyHere' | 'hasKey' | 'lockAhead' | 'gapLeft' | 'gapRight'
  | 'size' | 'red' | 'ripe' // training level: values between 0 and 1
  | 'always';            // the bias
export type HiddenId = 'h1' | 'h2' | 'h3' | 'h4';
/** Order of a level's `actions` = order on screen = who wins a tie (top wins). */
export type ActionId = 'jump' | 'push' | 'walk' | 'left' | 'right' | 'eat'
  | 'wait' | 'grab' | 'pick' | 'water' | 'cover' | 'hide' | 'wave' | 'knock' | 'ring' | 'near' | 'mid' | 'far';
export type NeuronId = SenseId | HiddenId | ActionId;

/** A connection. Weight 1..3 helps, -1..-3 blocks. */
export interface Wire { from: SenseId | HiddenId; to: HiddenId | ActionId; weight: number }
export interface Network {
  wires: Wire[];
  /** An in-between neuron lights up when more than this arrives (default 1). */
  thresholds?: Partial<Record<HiddenId, number>>;
}

/** The animated pointer that shows how a control is used. */
export type Demo =
  | { kind: 'connect'; from: NeuronId; to: NeuronId }
  | { kind: 'wire' }                    // tap a connection
  | { kind: 'threshold'; at: HiddenId };
/** Something new, explained in a bubble right where it is. */
export interface Coach {
  /** 'neuron:h1', 'wire:gateClosed>walk', 'threshold:h1', or a part of the training view such as 'lab:dials'. */
  at: string;
  text: Text;
  demo?: Demo;
}
/** Training levels: what the player decides. The learning itself is always real. */
export type Lab = 'dials' | 'show' | 'signs' | 'hidden' | 'reward' | 'clover' | 'fox' | 'school' | 'race' | 'key' | 'abroad';
export type Edge = 'hedge' | 'stream' | 'cliff';
/** Everyday tasks: the rabbit passes one station after the other and has to do the right thing at each (null = nothing). */
export type StationKind = 'carrots' | 'beds' | 'visitors' | 'doors' | 'letters';
export interface Station { seen: SenseId[]; right: ActionId | null }

export interface Level {
  id: number;
  title: Text;
  /** Card before the level. What is new is shown by `coach`, at the new thing itself. */
  goal: Text;
  idea: Text;
  coach?: Coach[];
  /** Shown after winning. */
  learned: Text;
  /** From a nudge to almost the solution. */
  tips: Text[];
  /** The network learns instead of being wired. */
  lab?: Lab;
  /** The wiring is given; only signs and strengths can be changed. */
  fixed?: boolean;
  /**
   * One string per lane, the lane on the rabbit's left first. The rabbit starts in the middle lane.
   * . meadow  R rock  P puddle  H hedge  S stream  o stone in the stream  C crate  G goal  K clover
   * Y key  L locked gate
   */
  rows: string[];
  /** Station i stands at tile i + 1. */
  stations?: { kind: StationKind; list: Station[] };
  /** The fox walks to and fro across the path at this tile, up to two tiles away on both sides. */
  foxAt?: number;
  /** What lies beside the path, seen by the rabbit. Without an entry there is a low fence. */
  edges?: { left: Edge; right: Edge };
  /** Gate in front of a tile: one letter per step, C = closed, O = open, then from the start again. */
  gates?: Record<number, string>;
  /** Lily pads: which mushrooms glow, one entry per step ('10' = only the left one). */
  lamps?: Record<number, string[]>;
  /** With which mushrooms glowing a lily pad holds. */
  holds?: string[];
  /** From this tile on, the ground is two crates high. */
  ledgeFrom?: number;
  senses: SenseId[];
  hidden?: HiddenId[];
  actions: ActionId[];
  /** Tools the player has at this point. 'sums' shows the calculation during a run. */
  features?: ('blocking' | 'strength' | 'threshold' | 'sums')[];
  /** Connections that are already there at the start. */
  start?: Network;
}

export type Senses = Partial<Record<SenseId, number>>;
export type Hidden = Partial<Record<HiddenId, number>>;
export type Totals = Partial<Record<ActionId, number>>;
export type Kind = 'clear' | 'rock' | 'puddle' | 'stream' | 'crate' | 'gate' | 'wall' | 'lily' | 'hedge' | 'edge' | 'fox' | 'cliff' | 'lock';
export type StepEvent = 'moved' | 'jumped' | 'pushed' | 'waiting' | 'won' | 'gaveUp' | 'worked' | 'passed' | 'mistake' | 'ate' | 'grabbed' | 'bumped' | 'strained' | 'fell';
export interface Step {
  t: number;
  x: number; toX: number;
  /** Lane, 0 = the leftmost from the rabbit's view. */
  lane: number; toLane: number;
  /** Height in crates: 0 = meadow, 1 = on a crate, 2 = on the ledge. */
  y: number; toY: number;
  senses: Senses;
  hidden: Hidden;
  totals: Totals;
  action: ActionId | null;
  event: StepEvent;
  /** What the rabbit bumped into or fell into. */
  hit?: Kind;
  crate?: { from: number; to: number; sinks: boolean };
  /** How far beside the path the fox is before and after this step, 0 = on it. */
  fox?: { from: number; to: number };
  /** The rabbit picks the key up or puts it down. */
  key?: 'up' | 'down';
}
export type FailReason = 'mistake' | 'missed' | 'noSignal' | 'waiting' | 'bumped' | 'strained' | 'fell' | 'circles' | 'timeout';
export interface Run { steps: Step[]; won: boolean; reason?: FailReason }
