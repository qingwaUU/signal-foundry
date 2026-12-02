# Signal Foundry

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/qingwaUU/signal-foundry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/qingwaUU/signal-foundry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Signal Foundry is an arcade game built for the [make.fun Best Arcade Game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Catch falling signals on a four-track receiver array. Move the receiver to the matching track and flip its polarity (Flux or Pulse) before the signal crosses the line. Consecutive catches multiply your score up to four times. Three missed signals burn a fuse; lose all three and the run ends. Each wave falls faster than the last.

## How to play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open http://localhost:8080.

- **Move:** arrow keys or mouse
- **Flip polarity:** Space or left click
- **Pause:** P or Esc
- **Start / restart:** Enter

The HUD shows your score at the top, the wave number, and your remaining fuses in the corner. The game-over screen shows your final score, the wave you reached, and your best chain.

## Files

- `game/` — the game (static files, no build step, no network requests)
- `screenshots/` — real in-browser renders of the game
- `main.ts` — the make.fun hand-in program (copies `game/` and `screenshots/` to `/output` and writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
