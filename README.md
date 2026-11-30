# Monsoon Fists

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cunong05/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/cunong05/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game on a rain-slick shrine roof: Bayu, the Storm Dancer, against Kirana, the Ember Keeper. Best of three rounds, 60 seconds a round, first to two rounds takes the bout. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — plain static files under `game/`.

## How to play

Two players share one keyboard:

| | Player 1 (Bayu) | Player 2 (Kirana) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Bolt (50 meter) | H | / |

Hold away from your opponent to block. Low sweeps must be blocked crouching. Meter fills as you fight — spend 50 on a Gale Bolt or Ember Bolt. `C` toggles a CPU opponent for Player 2, `M` mutes, `R` starts a rematch. Click the fighter cards (or press Enter) on the title screen to start.

## Moves

- **Jab** — fast, short, safe. **Heavy Blow** — slower, longer, hits hard. **Sweep** — low, long, must be blocked crouching. **Rising Cut** — an uppercut that launches. **Storm Bolt** — a projectile that costs 50 meter. Hits stop the action for a few frames, blocks chip a little health, and a KO ends the round in slow motion.

## Files

- `game/` — the playable game: `index.html` plus `src/` modules (config, input, fighters, combat, render, audio, shots, main). All art is drawn on canvas, all sound is synthesized with WebAudio.
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `screenshots/` — four real renders of the game: title screen, mid-fight, special bolt, and the KO.
- `shots.json` — the staged states each screenshot was taken from (`?shot=...&seed=1`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=4w89k05q&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
