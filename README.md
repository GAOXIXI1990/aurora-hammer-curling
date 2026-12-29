# aurora-hammer-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/GAOXIXI1990/aurora-hammer-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/GAOXIXI1990/aurora-hammer-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Aurora Hammer** — curling under the northern lights. You skip the
orange Ember rink against the Glacier AI over 4 ends, 6 stones each,
on a pebbled sheet seen from above: hack, hog line, free-guard zone
and a painted house. Set the line with the mouse (the dashed curve
predicts the curl), dial the weight through named bands — guard,
draw, house+, take-out — choose your turn with A/D, deliver, then
hold and scrub to sweep: the brush trail left on the ice visibly
carries the stone farther and straighter. Granite collisions make
take-outs, freezes and raises real; the hammer throws last, only the
closest team scores an end, and a rink-style scoreboard tracks every
end, the hammer and the stones left. Synthesized clacks, brush hiss
and chimes; no assets, no network, no build step.

![End 3: house crowded with both teams, guard up, aim curve and brush trail](screenshots/1-cover.jpg)

## Run it

```sh
node serve.ts   # http://localhost:8080 — or open game/index.html directly
node --test tests/logic.test.mjs
```

## Play

- **Aim** — mouse sets the skip's broom; the amber dashed curve is the
  predicted curl path and the ring marks where the stone should rest.
- **Weight** — mouse wheel or W/S through GUARD / DRAW / HOUSE+ /
  TAKE-OUT bands. **Curl** — A/D for in-turn / out-turn.
- **Deliver** — click or SPACE. **Sweep** — while your stone runs,
  hold mouse or SPACE and scrub: sweeping cuts friction, straightens
  the curl and leaves a glossy brush trail; watch the sweep heat.
- **Calls 1–4** — DRAW, GUARD, FREEZE, TAKE-OUT presets (take-out
  auto-targets their shot stone), then fine-tune before delivering.
- Stones that hog out, cross the back line or leave the sheet are
  removed. Closest stone scores; the scoring team gives up the
  hammer, a blank end keeps it. **R** rematch · **N** mute.

## Layout

- `game/src/config.js` sheet geometry, teams, weight bands, calls
- `game/src/physics.js` friction, curl, sweeping, collisions, scoring
- `game/src/ai.js` the Glacier skip's shot selection
- `game/src/render.js` / `render2.js` aurora rink, stones, scoreboard
- `game/src/main.js` / `main2.js` match flow, input, screenshot scenes
- `game/src/audio.js` synthesized WebAudio rink sound
- `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit copy
