# Bunny Brain

A puzzle game about neural networks that runs in your browser. **Play it: [juliussidon.com/en/games/bunny-brain](https://juliussidon.com/en/games/bunny-brain/)** (auf Deutsch: [juliussidon.com/spiele/bunny-brain](https://juliussidon.com/spiele/bunny-brain/))

![Mochi the white rabbit in front of his burrow on a floating island](picture.png)

You wire up the brain of Mochi, a small white rabbit: what he notices on one side, what he does on the other. Press run and watch what he makes of it. No programming and no sign-up needed.

## What you learn along the way

| Levels | Chapter | Idea |
|---|---|---|
| 1–4 | Signals | A connection carries a signal from a sense to an action |
| 5–12 | Blocking and weights | Signals can hold each other back, and stronger ones win |
| 13–23 | Neurons | In-between neurons combine signals, including the classic XOR problem |
| 24–27 | Learning | A network finds its own weights from examples |
| 28–34 | Rewards | Learning by trial and reward, and what goes wrong when the reward is badly chosen |

Most puzzles have several quite different solutions. A level counts as solved by what happens in the world, never by comparing your wiring with a stored answer. The training levels really train; nothing is played back.

It is a simplified picture: real networks are far larger, and their neurons don't stand for things as neatly as "rock ahead".

## Run it yourself

Needs Node 22.23.4 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # rules, levels, learning
npm run build && npm run check:game -- screenshots   # plays the whole game in Microsoft Edge
```

## How it is built

- `src/game/sim/` – the rules, without any graphics
- `src/game/levels/` – one file per level
- `src/game/train/` – the learning
- `src/game/ui/` – network panel, 3D world, title screen, level map
- `src/components/Game.astro` – the page around it

[Astro](https://astro.build), TypeScript and [Three.js](https://threejs.org). All 3D models are made in code; there are no model or texture files. Progress is stored only in your browser.

Designed by [Julius Sidon](https://juliussidon.com), built with [Claude Code](https://claude.com/claude-code). Inspired by *The Farmer Was Replaced*.
