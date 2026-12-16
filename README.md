# Twin Peaks Postcards — Spot the Difference

A complete, original spot-the-difference game for the make.fun bounty
"Make the best spot the difference game"
(https://make.fun/bounty/best-spot-the-difference-game-20261216-0400,
$100 / 50 places, ends 2026-12-17 04:00 UTC = 12:00 Asia/Shanghai).

## Play

Open `game/index.html` in a desktop browser. No server, no network requests,
fully offline. All art is drawn in code on canvas — no image assets.

- 6 postcard levels: Harbor at Dawn, The Tea Garden, Night Train North,
  Bakery Morning, Desert Observatory, Snow Village Fair
- 7 differences per level, click either picture; found differences get
  ringed on both postcards, with a remaining counter and progress bar
- Timer, score (faster finds score more), mistake penalty, 3 hints per level
  (dashed circle), star rating and time bonus on completion
- WebAudio sound effects with mute toggle
- Keyboard: H hint, R restart, 1–6 choose level
- `game/index.html?demo=1` loads a mid-game state (3 found) for screenshots

## Build

Node.js 22.18+ (checked on v24.22.1):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# copies game/ + screenshots/ to out/, writes out/dossier.json
# via buildDossier from vendor/makefun-game.ts (official kit, unchanged)
```

## Submission checklist

- [x] `vendor/makefun-game.ts` copied unchanged from the official kit
      (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
      matches kit.json); `main.ts` imports `buildDossier` from it
- [x] 4 screenshots under `screenshots/` (headless Chromium renders,
      `?demo=1` mid-game shots showing markers + unfound + remaining counter)
- [x] Public GitHub repo: https://github.com/chenqingxu1/best-spot-the-difference-game-20261216
- [x] AI transcripts bundle: `transcripts.tar.gz`
      (session-notes.md + makefun-run.json, handed_over — Muse keeps
      session records vendor-side)
- [ ] Wallet binding / entry signature at submission time (user confirmation)

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/chenqingxu1/best-spot-the-difference-game-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/chenqingxu1/best-spot-the-difference-game-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
