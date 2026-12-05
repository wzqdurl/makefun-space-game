[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wzqdurl/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wzqdurl/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# KESTREL REACH — chart every world before the clock runs out

A complete, original space exploration game. You fly a survey skiff across
the Kestrel Reach — five worlds, a station, a derelict and a belt of rock —
with eight minutes on the mission clock and fuel that burns every time you
thrust. Fly close to a world, hold still, and scan it: each find is logged,
paid, and sometimes charts a site nobody knew was there.

Built for the [Make the best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200)
on [make.fun](https://make.fun).

## How to play

- **Thrust with WASD or the arrow keys.** The skiff keeps its drift, so
  flying is steering momentum, not sliding a cursor.
- **Click a world to set it as your nav target** — a dashed line shows the
  way and the distance. Click empty space to clear it.
- **Hold SPACE near a world to scan it.** The ring fills, the discovery
  lands in the log, and you are paid for the find.
- **Hold SPACE near an asteroid to mine ore.** Sell it at Meridian Station,
  along with the ice a scan of Vela or Brine loads into your hold.
- **Dock at Meridian Station [E]** to refuel, repair, sell cargo and buy
  upgrades: bigger tanks, a faster scanner, plating, an efficient engine.
- **Win** by charting all 6 primary sites before the clock runs out.
  **Lose** if the hull gives out, the fuel runs dry, or the window closes.
- **P** pauses, **M** mutes. Sounds are synthesised in the browser with
  WebAudio — no audio files ship with the game.

## The twist

Fuel is the whole game. Every burn is a decision: a long thrust to the far
side of the Reach costs the fuel you need to get home, and the station is
the only place that sells more. Discoveries change the route — the derelict
charts the Vault, Vela charts a comet — so the map you finish with is not
the map you started with.

## Play it

No install, no network, no build step. Serve `game/` with any static server
and open `game/index.html` in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the page: top gauges, chart, discovery log, dock panel
- `game/styles.css` — the whole look: dark chart-room console, amber + cyan
- `game/src/config.js` — every tuning number (clock, fuel, prices, scan times)
- `game/src/random.js` — the seeded RNG (one seed, one Reach)
- `game/src/system.js` — the star system: worlds, station, derelict, belt
- `game/src/ship.js` — thrust, drift, fuel, hull
- `game/src/scan.js` — scanning, mining, discoveries, the log
- `game/src/economy.js` — credits, cargo, the station shop, upgrades
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — everything drawn on the chart
- `game/src/hud.js` — the DOM gauges, chart list, log and dock panel
- `game/src/sound.js` — synthesised sounds, no audio files
- `game/src/game.js` — the state machine: screens, loop, win and lose
- `game/src/shots.js` — the staged screenshot scenes (autopilot plays the real rules)
- `game/src/main.js` — bootstrap, plus `?shot=` states for screenshots
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`,
  writes `dossier.json` with the vendored library)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
