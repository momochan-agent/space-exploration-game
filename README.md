[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/momochan-agent/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/momochan-agent/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
# STARLIGHT SURVEY

A complete 2D space exploration game for the make.fun bounty
**"Make the best space exploration game"**
(`best-space-exploration-game-20261204-1200`).

Pilot the survey vessel **SV Astra** across the Helios sector: scan all six
planets, harvest their resources, dodge the asteroid belt, and return to
**Sol Gate** station to complete the mission.

## How to play

Open `game/index.html` in a desktop browser (Chrome). No build step, no
network requests — every file the game loads lives under `game/`.

| Control | Action |
|---|---|
| WASD / Arrow keys | Thrust |
| Mouse click | Set an autopilot course (click a planet to fly to it) |
| E (hold) or SCAN button | Scan a planet in range |
| Space | Brake |
| P | Pause |
| M | Sound on/off |
| R | Restart after mission end |
| Enter | Start / restart |

## The mission

- **6 planets to survey** — Aurelia (Titanium), Boreas (Water Ice), Caldera
  (Helium-3), Daphne (Water Ice), Erebus (Exotic Matter), Fern (Titanium).
  Fly within scan range, hold **E**, and the survey completes in ~2 seconds.
- **Resources** — Fuel, Titanium, Water Ice, Helium-3, Exotic Matter and
  Credits are tracked in the top HUD bar; Fuel and Hull as bars on the left.
- **Discovery log** — every survey, pickup, impact and docking is written to
  the log panel on the right, with a mission timestamp.
- **Hazards** — the asteroid belt damages the hull on impact; fuel is spent
  on thrust and scanning. Refuel for free by docking at Sol Gate, or collect
  drifting fuel canisters.
- **Win** — survey all 6 planets, then dock at Sol Gate. Your final score is
  Credits plus the value of the resources you brought home.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with
  `buildDossier` from `vendor/makefun-game.ts`.
- `game/index.html`, `game/style.css` — page and HUD styling.
- `game/src/main.js` — game state, loop, input, scanning, scoring.
- `game/src/world.js` — the Helios sector: planets, station, asteroids,
  canisters (seeded generation, so every launch plays the same map).
- `game/src/render.js` — all canvas drawing: starfield, planets, ship,
  minimap.
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files).
- `game/src/shots.js` — screenshot presets via `?shot=title|play|scan|win`
  (pre-seeds state for screenshots only; normal play is unaffected).
- `vendor/makefun-game.ts` — make.fun's dossier library, copied unchanged
  from the competition kit.
- `screenshots/` — 4 renders of the game itself (title, play, scanning,
  mission complete).

## License

MIT — see `LICENSE`.
