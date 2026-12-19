# Aurora Rings — Sky Courier

![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261219-1200/theyschool/aurora-rings-flight/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261219-1200/theyschool/aurora-rings-flight/reward.svg)

An entry for the [make.fun](https://make.fun/bounty/best-flight-game-20261219-1200)
"best flight game" bounty.

Dawn patrol over a river valley, under ribbons of aurora. You are the sky
courier: thread your little prop plane through every glowing ring strung
along the valley — low over the fields, up past the snow ridges, through the
cloud layer — then bring her home and land on the runway before your three
lives run out. Miss a ring and it re-forms further ahead, but the clock and
your score pay for it. Clip the terrain, stall into the ground, or arrive at
the runway too hot, and you lose a life.

Everything is drawn fresh each frame on a 2D canvas — gradient dawn sky,
aurora, layered snow-capped ridges, a perspective valley floor with river,
fields, pine forest and a lit runway — with a full instrument HUD: compass
tape, altitude and airspeed tapes, artificial horizon, vertical-speed and
throttle gauges, course minimap and a next-ring pointer. Engine hum, ring
chimes and landing fanfare are synthesized with WebAudio. No libraries, no
network, no external assets.

## How to play

- **Enter / click** — take off (also restarts after win or loss)
- **Arrow keys / WASD** — pitch and roll (bank to turn)
- **Mouse** — steer toward the pointer
- **Shift / Ctrl** or **+ / −** — throttle up / down
- **Space** — boost
- **P** — pause · **R** — restart · **M** — mute

Fly through all 10 rings in order (the gold one is next), then line up with
the runway, ease the throttle back, and touch down gently.

## Run it

Static files, no build step. Serve the `game/` folder with any static server
and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

The hand-in program copies `game/` and `screenshots/` to the output directory
and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/main.js` — game state, flight model, input, screens
- `game/src/terrain.js` — sky, aurora, ridges, valley floor, river, runway
- `game/src/aircraft.js` — the courier plane, drawn vector by vector
- `game/src/rings.js` — the ring course, pass detection, particles
- `game/src/hud.js` — instruments, tapes, minimap, panels
- `game/src/audio.js` — WebAudio engine, chimes and fanfare
- `main.ts` — hand-in program (Node 22+)
- `screenshots/` — renders of the game itself; the first is the cover

MIT licensed; see `LICENSE`.
