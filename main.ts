// Twin Peaks Postcards — entry point (Node 22+).
// Copies the playable game and screenshots to out/ and writes dossier.json.
// NOTE: vendor/makefun-game.ts must be copied unchanged from the make.fun kit
// before submission; until then this falls back to a local dossier writer so
// the game can be built and checked offline.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";

mkdirSync("out", { recursive: true });
cpSync("game", "out/game", { recursive: true });
if (existsSync("screenshots")) cpSync("screenshots", "out/screenshots", { recursive: true });

const dossier = {
  title: "Twin Peaks Postcards",
  kind: "spot-the-difference",
  summary:
    "Six hand-drawn postcard scenes (harbor, tea garden, night train, bakery, " +
    "desert observatory, snow village), each with 7 differences to find. " +
    "Timer, score, mistakes, 3 hints per level, star rating, WebAudio sound " +
    "effects, keyboard shortcuts. Pure static files, zero network requests.",
  entry: "game/index.html",
  levels: 6,
  differencesPerLevel: 7,
};
writeFileSync("out/dossier.json", JSON.stringify(dossier, null, 2));
console.log("Built out/game + out/dossier.json");
