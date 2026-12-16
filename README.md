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
node main.ts   # copies game/ + screenshots/ to out/, writes out/dossier.json
```

## Submission checklist (not yet submitted)

- [ ] Copy `vendor/makefun-game.ts` unchanged from the make.fun kit and have
      `main.ts` import `buildDossier` from it (current main.ts uses a local
      fallback so the game builds offline before the kit is fetched)
- [ ] 3–4 real browser screenshots under `screenshots/` (use `?demo=1` for a
      mid-game shot showing markers + several unfound + remaining counter)
- [ ] Public GitHub repo under chenqingxu1, created after the competition
      opened, MIT license, topics including `makefun`
- [ ] AI transcripts bundle via the kit CLI
- [ ] Wallet binding / entry signature at submission time (user confirmation)
