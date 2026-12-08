# Aurora Pinball — Lights of the North

[![make.fun bounty](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/c/best-pinball-game-20261208-1600)

An original pinball game for the make.fun bounty **"Make the best pinball game"**
(`best-pinball-game-20261208-1600`). Built fresh in one recorded session after the
competition opened — no library, no copied art, no network request.

## The table

A single 2D canvas table under the northern lights: three pop bumpers, three drop
targets, three rollover lanes spelling **AUR**, a tall curved **RAMP** that lights
its four letters and raises the score multiplier up to x4, slingshots above the
flippers, a skill shot off a full-power launch, ball save on a fresh launch, and
three balls a game. Score popups, particles, a screen shake and synthesized WebAudio
bleeps (no audio files) make every hit feel like something.

## How to play

| Input | Does |
| --- | --- |
| `Z` or `←` | Left flipper |
| `/` or `→` | Right flipper |
| Hold `SPACE`, release | Charge and fire the plunger |
| Click left / right half | Flip that side (mouse) |
| Hold the lane, release | Launch with the mouse |
| `R` | Restart after game over |
| `M` | Mute |

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# or: python3 -m http.server --directory game 8080
```

`?demo=1` runs an autopilot (used for the screenshots); `?seed=N` fixes its play.

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `game/index.html` — the page; `game/style.css` — the shell.
- `game/src/config.js` — table numbers and scoring.
- `game/src/physics.js` — circles, segments and rotating flippers.
- `game/src/table.js` — walls, bumpers, targets, lanes and the ramp path.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/render.js` — everything drawn on the canvas.
- `game/src/game.js` — state, scoring, the ramp rail and the demo autopilot.
- `game/src/main.js` — bootstrap, input and the fixed-step loop.
- `screenshots/` — real renders of this game's own code in headless Chrome.

## License

MIT — see `LICENSE`.
