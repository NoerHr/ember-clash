# Ember Clash

![Best Two-Player Fighting Game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NoerHr/ember-clash/rank.svg)
![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NoerHr/ember-clash/reward.svg)

A two-player fighting game built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Kara, the Ember Spark**, against **Bram, the Stone Wall** — best of 3 rounds, 60 seconds a round, on one keyboard.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no build step — plain canvas 2D and WebAudio.

| | Player 1 — Kara | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | , |
| Kick | G | . |
| Heavy | J | M |
| Special (50 meter) | H | / |

Kara is fast with short reach and a fireball special; Bram is slow with long reach, heavy knockback and a dash-tackle special. Jump and press kick for an air kick. Landing hits and taking hits fill the meter. Blocking cuts damage to a chip.

## What is in the game

- Best-of-3 rounds, 60-second timer, K.O. banner and a winner screen with rematch.
- Moves with distinct reach and recovery: jab, kick, heavy, special, block, jump + air kick.
- Feel: hitstop on every landed hit, particles on impact, screen shake on heavy hits, chip-damage health bars, slow-motion on K.O.
- Original art and sound: fighters drawn from geometric shapes, WebAudio oscillator effects and a quiet bass pulse — no borrowed sprites, music or names.
- Deterministic screenshot scenes (`?shot=play|start|special|end&seed=…`) with a seeded RNG, so every screenshot is a reproducible render of the game's own code.

## Layout

- `game/index.html` — page, canvas, module loading.
- `game/src/config.js` — all tuning numbers.
- `game/src/input.js` — keyboard/mouse, per-player intents, scripted autopilot.
- `game/src/fighters.js` — the two fighters and their move data.
- `game/src/world.js` — physics, combat, rounds, timer, meter, projectiles.
- `game/src/render.js` — canvas drawing: fighters, stage, HUD, banners.
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/random.js` — seeded RNG for shot scenes.
- `game/src/audio.js` — WebAudio sound effects and music.
- `game/src/main.js` — game loop and screens (title, how-to, fight, pause, match end).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output and writes `dossier.json`.
- `serve.ts` — tiny static server for local playtesting.

## License

MIT — see [LICENSE](LICENSE).
