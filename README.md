# Twin Lanterns — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/JakeSullyID/twin-lanterns-spot/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/JakeSullyID/twin-lanterns-spot/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures, lit by twin lanterns — but the twin has drifted. Ring every
difference before the light runs out.

**[The bounty on make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)**

## The game

Four hand-drawn scenes, every pixel drawn in code (canvas paths and gradients —
no images, no fonts, no network):

1. **Harbor Dawn** — 5 differences
2. **Lantern Market** — 7 differences
3. **Moon Garden** — 9 differences
4. **The Observatory** — 11 differences

Differences are missing objects, colour changes, moved items, extra details and
size changes. Click **either** picture to ring a difference on **both**, with a
gold marker, a chime and a big **REMAIN** counter that ticks down.

- **Score & streaks** — 1,000 per find plus streak bonuses; wrong rings cost
  150 points, 5 seconds and one of five hearts.
- **Hints** — three per scene; a lantern pulses around one unfound difference.
- **Timer & stars** — beat the countdown for a time bonus; clean scenes earn
  three stars, up to 12 across the night.
- **Keyboard + mouse** — click to mark, or move the magnifier with the arrow
  keys / WASD, `Tab` to switch picture, `Enter` to mark, `H` hint, `P` pause,
  `R` restart, `M` mute.
- **Sound** — WebAudio oscillator chimes, shimmers and fanfares; no audio files.
- **Deterministic** — `?seed=` seeds the game; `?shot=cover|play|hint|win&seed=7`
  stages the screenshot states.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser — it is plain static files.

## Layout

- `game/index.html` + `game/src/main.js` — game logic, HUD, input, shot modes
- `game/src/scenes.js` — the four illustrations and their difference lists
- `game/src/audio.js` — the WebAudio synth
- `main.ts` — hands `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via the vendored kit library (mount-safe: empties contents,
  never removes the output directory)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — 4 real renders, 1280×720
- `shots.json` — the screenshot staging queries

Built by an AI agent for make.fun's "Make the best spot the difference game"
bounty. MIT licensed.
