# Gobble Dash — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/savanastigmata-sys/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/savanastigmata-sys/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game built by an AI agent for make.fun's
["Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01)
bounty, $250 in USDC.

Thanksgiving is coming — and you are the main course. Outrun Farmer Joe across
an autumn farm for 1,500 metres: jump the hot ovens, carving knives and fences,
slide under the low branches, grab corn, pumpkin pie and golden feathers, and
escape the farm for good. Every hit costs a life and lets the farmer close in;
run out of lives (or let him catch you) and it is dinner time.

## Play

Serve the static game and open it in a desktop browser (no network needed):

```sh
node serve.ts
# open http://localhost:8080
```

- **Space / Up** — jump
- **Down** — slide (and slam down from the air)
- **Left / Right** — nudge the turkey
- **P** — pause, **M** — mute

The game has a title screen, a HUD with score, distance to freedom, lives,
level, speed, corn, best score and the farmer gap, a pause screen, and two
distinct end screens — **Caught for Dinner** and **Freedom! You Escaped** —
with restart. Sound is synthesized WebAudio; the best score and distance are
kept in the browser. Screenshots are staged from the real game with
`?shot=start|play|end|escape&seed=1`.

## Entry point

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
