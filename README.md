# Starfall Survey

![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Anonymus22/best-space-exploration-game-20261204-1200/rank.svg)
![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Anonymus22/best-space-exploration-game-20261204-1200/reward.svg)

A complete 2D space exploration game, built for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
It runs offline in a desktop browser from static files only: no network
requests, no libraries, all art drawn in code and all sound synthesized
live with the Web Audio API.

## The game

You fly the survey ship **Kestrel** across the Veyra Reach, a 3600 x 2600
star map with seven sites worth reaching: the homeworld Veyra Prime, the
fuel depot Waystation K-9, the cratered moon Embermoon, the gold-veined
Gilded Reef, the derelict Hollow Spire, the ocean world Tideglass, and the
singing Pale Anomaly.

Chart all 7 sites before the 4:30 mission clock runs out. Thrust burns
fuel, so every route is a decision: detour for a helium-3 cloud, risk the
long haul to the Anomaly, or dock at the depot to refill. Running dry and
adrift means STRANDED.

## How to play

- **WASD / arrow keys** - thrust (the ship drifts, so brake early)
- **SPACE or mouse hold** - scan a site inside its dashed ring
- **E** - take a sample at a charted site (+10 Helium-3)
- **Mouse** - aim the scan; the gold arrow points at your next site
- **P** - pause, **R** - restart, **M** - mute, **ENTER / click** - launch

## Scoring

- Charting a site: +100, plus its Helium-3 and any relic aboard
- Helium-3 cloud: +25, fuel canister: +30 fuel
- Relic: +150 each (3 hidden in the Reach)
- Win bonus: leftover fuel and time convert to score
- Grade: S / A / B / C on the mission-complete screen

## Screenshots

The three screenshots in `screenshots/` are real renders of the game,
staged with `?shot=start|play|end&seed=1` so the same seed always shows
the same frame.

## Play it

Serve `game/` with any static server and open `index.html`, for example:

```
node serve.ts
```

then open http://localhost:8080 in desktop Chrome.

## Files

- `game/index.html` - the page
- `game/src/config.js` - tuning: map, fuel, timer, sites, scores
- `game/src/random.js` - seeded RNG for the starfield and pickups
- `game/src/world.js` - rules: ship physics, scanning, log, win/fail
- `game/src/input.js` - keyboard and mouse
- `game/src/audio.js` - synthesized Web Audio effects
- `game/src/render.js` - canvas drawing: map, planets, HUD, log, minimap
- `game/src/shots.js` - deterministic staged scenes for screenshots
- `game/src/main.js` - boot and the game loop
- `main.ts` - the make.fun hand-in program (Node 22, standard library only)
