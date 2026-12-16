# Twin Peaks Postcards — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/chenqingxu1/best-spot-the-difference-game-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/chenqingxu1/best-spot-the-difference-game-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Six illustrated postcards, each printed twice — almost. Every pair hides
seven small changes: a sun that lost its rays, a cat that moved house, a
moon that changed phase. Tap either card where something differs and the
spot is ringed in red; tap empty scenery and it costs you points.

Built for the make.fun bounty
[Best Spot-the-Difference Game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

## The postcards

1. **Harbor at Dawn** — fishing boats and a striped lighthouse.
2. **The Tea Garden** — blossom, koi and lanterns at dusk.
3. **Night Train North** — a sleeper train under the aurora.
4. **Bakery Morning** — striped awning and one supervisory cat.
5. **Desert Observatory** — a domed telescope among the cacti.
6. **Snow Village Fair** — market stalls and a proud snowman.

## How scoring works

- Each find is worth 100 points, plus a streak bonus that grows by 10 for
  every consecutive correct tap (capped at +50).
- A wrong tap costs 15 points and breaks the streak. Tapping a spot you
  already found is free.
- Stuck? A hint rings one remaining difference for 40 points; three hints
  per postcard.
- Finishing a card pays a completion bonus of up to 300 points, trimmed by
  2 points per second on the clock and 25 per miss.
- Each card earns 1–3 stars: three stars means beating the par time with at
  most one miss and no hints.

## Running it

The game is a single self-contained page — no build step, no dependencies:

```sh
# just open it
open game/index.html

# or serve the folder
python3 -m http.server 8000
# then visit http://localhost:8000/game/
```

The rules engine lives in `main.ts` (level data, tap judging, scoring,
hints, stars, session totals) as dependency-free erasable TypeScript.
Running it under Node validates all six postcards and plays a scripted
perfect run as a smoke test:

```sh
node main.ts
```

Passing an output folder additionally writes the make.fun dossier for
`game/` and `screenshots/`:

```sh
node main.ts out
```

## Layout

- `game/index.html` — the playable page (canvas postcards, HUD, hints).
- `main.ts` — the rules engine and entry point described above.
- `screenshots/` — captures of four of the postcards in play.
- `vendor/makefun-game.ts` — make.fun's dossier builder, copied as provided.
- `out/` — the generated dossier bundle (`dossier.json` plus its inputs).

## Licence

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 chenqingxu1.
