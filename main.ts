// Twin Peaks Postcards — spot-the-difference core engine and entry point.
//
// The playable page lives in game/index.html (two canvas postcards side by
// side). This module is the single source of truth for the rules that page
// follows: the six postcards, the seven hidden changes on each one, how a
// tap is judged, how points, hints, the clock and the star rating work, and
// how a finished run is summarised. Keeping the rules here, in plain
// erasable TypeScript with no dependencies, means the same logic can be
// unit-checked under Node, mirrored by the browser page, and reused by any
// future port without dragging the rendering code along.
//
// Run it directly (`node main.ts`) and it does two jobs:
//   1. sanity-checks every level definition and plays a scripted perfect
//      run through the engine, printing the resulting score card;
//   2. when an output folder is passed (`node main.ts /output`), writes the
//      make.fun dossier for game/ + screenshots/ into that folder.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

// ---------------------------------------------------------------------------
// Board geometry
// ---------------------------------------------------------------------------

/** Each postcard is drawn on an 800 x 600 canvas; taps are judged in that space. */
export const BOARD_WIDTH = 800;
export const BOARD_HEIGHT = 600;

/** A tap counts as finding a change when it lands inside that change's radius. */
export const DEFAULT_TAP_RADIUS = 46;

// ---------------------------------------------------------------------------
// Scoring constants (mirrored by game/index.html — keep the two in step)
// ---------------------------------------------------------------------------

export const POINTS_PER_FIND = 100;
export const STREAK_STEP = 10; // extra points per consecutive find, capped below
export const STREAK_CAP = 50;
export const MISS_PENALTY = 15; // a tap that finds nothing costs this much
export const HINT_COST = 40; // asking for a hint costs this much, once per hint
export const HINTS_PER_LEVEL = 3;
export const COMPLETION_BONUS_BASE = 300; // before time / miss deductions
export const BONUS_PER_SECOND = 2;
export const BONUS_PER_MISS = 25;

// ---------------------------------------------------------------------------
// Data model
// ---------------------------------------------------------------------------

export interface DifferenceSpot {
  /** Centre of the changed detail, in board coordinates. */
  x: number;
  y: number;
  /** How forgiving the tap target is; bigger details get a bigger radius. */
  radius: number;
  /** Short human description shown once the spot is found. */
  label: string;
  /** What kind of change it is, for grouping in summaries. */
  kind: 'vanished' | 'appeared' | 'recoloured' | 'moved' | 'reshaped';
}

export interface PostcardLevel {
  id: string;
  title: string;
  /** One-line flavour text shown under the title. */
  caption: string;
  /** Suggested par time in seconds; beating it feeds the star rating. */
  parSeconds: number;
  spots: DifferenceSpot[];
}

export type TapOutcome =
  | { result: 'found'; spotIndex: number; label: string; points: number; remaining: number }
  | { result: 'already-found'; spotIndex: number; label: string }
  | { result: 'miss'; penalty: number; misses: number }
  | { result: 'level-complete'; spotIndex: number; label: string; points: number; bonus: number }
  | { result: 'ignored'; reason: string };

export interface LevelResult {
  levelId: string;
  title: string;
  foundCount: number;
  spotCount: number;
  misses: number;
  hintsUsed: number;
  elapsedSeconds: number;
  score: number;
  bonus: number;
  stars: number;
  completed: boolean;
}

// ---------------------------------------------------------------------------
// The six postcards. Every card hides exactly seven changes; coordinates are
// in the 800 x 600 board space the page draws in, so a tap on either the
// left or the right card is judged against the same spot list.
// ---------------------------------------------------------------------------

function spot(
  x: number,
  y: number,
  radius: number,
  label: string,
  kind: DifferenceSpot['kind'],
): DifferenceSpot {
  return { x, y, radius, label, kind };
}

export const LEVELS: PostcardLevel[] = [
  {
    id: 'harbor-dawn',
    title: 'Harbor at Dawn',
    caption: 'Fishing boats, a striped lighthouse and the first light over the bay.',
    parSeconds: 90,
    spots: [
      spot(118, 96, 52, 'the sun lost its rays', 'reshaped'),
      spot(300, 78, 58, 'a cloud vanished', 'vanished'),
      spot(656, 210, 48, 'the lighthouse stripes changed', 'recoloured'),
      spot(238, 430, 54, 'the red boat turned teal', 'recoloured'),
      spot(520, 486, 40, 'a buoy went missing', 'vanished'),
      spot(452, 150, 42, 'the gull flew away', 'vanished'),
      spot(668, 118, 38, 'the flag changed colour', 'recoloured'),
    ],
  },
  {
    id: 'tea-garden',
    title: 'The Tea Garden',
    caption: 'Blossom branches, koi in the pond and lanterns coming on at dusk.',
    parSeconds: 100,
    spots: [
      spot(150, 130, 56, 'a blossom branch disappeared', 'vanished'),
      spot(612, 300, 42, 'the lantern went out', 'recoloured'),
      spot(408, 168, 54, 'the pagoda roof changed', 'reshaped'),
      spot(330, 492, 44, 'a koi changed colour', 'recoloured'),
      spot(548, 438, 40, 'the teapot vanished', 'vanished'),
      spot(222, 318, 38, 'a butterfly arrived', 'appeared'),
      spot(690, 84, 46, 'the moon moved', 'moved'),
    ],
  },
  {
    id: 'night-train',
    title: 'Night Train North',
    caption: 'A sleeper train under the aurora, pine forest rolling past.',
    parSeconds: 110,
    spots: [
      spot(400, 92, 64, 'the aurora changed colour', 'recoloured'),
      spot(176, 120, 36, 'a star went out', 'vanished'),
      spot(486, 356, 44, 'a carriage window went dark', 'recoloured'),
      spot(250, 392, 50, 'the locomotive stripe changed', 'recoloured'),
      spot(96, 330, 48, 'a pine tree vanished', 'vanished'),
      spot(716, 402, 40, 'the signal light changed', 'recoloured'),
      spot(648, 110, 44, 'the moon shrank', 'reshaped'),
    ],
  },
  {
    id: 'bakery-morning',
    title: 'Bakery Morning',
    caption: 'Striped awning, window boxes and a cat supervising the croissants.',
    parSeconds: 95,
    spots: [
      spot(392, 150, 60, 'the awning stripes changed', 'recoloured'),
      spot(168, 300, 46, 'a window box lost its flowers', 'vanished'),
      spot(624, 208, 48, 'the croissant sign flipped', 'moved'),
      spot(540, 470, 42, 'the cat moved', 'moved'),
      spot(286, 442, 44, 'a loaf went missing', 'vanished'),
      spot(96, 486, 38, 'the bicycle bell vanished', 'vanished'),
      spot(452, 330, 42, 'the chalkboard price changed', 'reshaped'),
    ],
  },
  {
    id: 'desert-observatory',
    title: 'Desert Observatory',
    caption: 'A domed telescope, cacti and a sky crowded with planets.',
    parSeconds: 105,
    spots: [
      spot(430, 210, 58, 'the dome opened', 'reshaped'),
      spot(150, 110, 44, 'a planet appeared', 'appeared'),
      spot(612, 140, 52, 'the comet tail vanished', 'vanished'),
      spot(118, 430, 46, 'a cactus lost an arm', 'reshaped'),
      spot(646, 452, 50, 'the tent changed colour', 'recoloured'),
      spot(330, 500, 38, 'a lantern went out', 'recoloured'),
      spot(520, 540, 48, 'footprints appeared', 'appeared'),
    ],
  },
  {
    id: 'snow-village-fair',
    title: 'Snow Village Fair',
    caption: 'Market stalls, a ferris wheel and one very proud snowman.',
    parSeconds: 115,
    spots: [
      spot(400, 76, 42, 'the big star changed colour', 'recoloured'),
      spot(180, 360, 54, 'a stall roof changed', 'recoloured'),
      spot(648, 230, 46, 'the ferris wheel cabin vanished', 'vanished'),
      spot(300, 470, 44, 'the snowman lost his hat', 'vanished'),
      spot(540, 512, 46, 'a sled appeared', 'appeared'),
      spot(96, 250, 42, 'a chimney stopped smoking', 'vanished'),
      spot(700, 92, 44, 'the moon changed phase', 'reshaped'),
    ],
  },
];

// ---------------------------------------------------------------------------
// Level validation — fail loudly at startup rather than mid-game if a card
// is malformed (wrong spot count, a spot off the board, overlapping spots
// that would make a tap ambiguous, duplicate labels, and so on).
// ---------------------------------------------------------------------------

export function validateLevel(level: PostcardLevel): string[] {
  const problems: string[] = [];
  if (level.spots.length !== 7) {
    problems.push(`${level.id}: expected 7 spots, found ${level.spots.length}`);
  }
  const seenLabels = new Set<string>();
  level.spots.forEach((s, i) => {
    if (s.x < 0 || s.x > BOARD_WIDTH || s.y < 0 || s.y > BOARD_HEIGHT) {
      problems.push(`${level.id} spot ${i} (${s.label}) sits outside the board`);
    }
    if (s.radius < 24 || s.radius > 80) {
      problems.push(`${level.id} spot ${i} (${s.label}) has an unfair radius ${s.radius}`);
    }
    if (seenLabels.has(s.label)) {
      problems.push(`${level.id}: label "${s.label}" is used twice`);
    }
    seenLabels.add(s.label);
  });
  for (let a = 0; a < level.spots.length; a += 1) {
    for (let b = a + 1; b < level.spots.length; b += 1) {
      const gap = distance(level.spots[a], level.spots[b]);
      const touching = (level.spots[a].radius + level.spots[b].radius) * 0.6;
      if (gap < touching) {
        problems.push(
          `${level.id}: "${level.spots[a].label}" and "${level.spots[b].label}" overlap too much`,
        );
      }
    }
  }
  if (level.parSeconds < 30 || level.parSeconds > 300) {
    problems.push(`${level.id}: par time ${level.parSeconds}s looks wrong`);
  }
  return problems;
}

export function validateAllLevels(levels: PostcardLevel[] = LEVELS): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const level of levels) {
    if (ids.has(level.id)) problems.push(`duplicate level id ${level.id}`);
    ids.add(level.id);
    problems.push(...validateLevel(level));
  }
  if (levels.length !== 6) problems.push(`expected 6 postcards, found ${levels.length}`);
  return problems;
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// ---------------------------------------------------------------------------
// Scoring helpers — pure functions, so the page, tests and summaries agree.
// ---------------------------------------------------------------------------

/** Points for a find, rewarding an unbroken streak of correct taps. */
export function pointsForFind(streakBefore: number): number {
  const streakBonus = Math.min(streakBefore * STREAK_STEP, STREAK_CAP);
  return POINTS_PER_FIND + streakBonus;
}

/** End-of-card bonus: speed and accuracy keep it, dawdling and misses eat it. */
export function completionBonus(elapsedSeconds: number, misses: number): number {
  const raw = COMPLETION_BONUS_BASE - elapsedSeconds * BONUS_PER_SECOND - misses * BONUS_PER_MISS;
  return Math.max(0, raw);
}

/**
 * Star rating for a finished card, 1–3 stars:
 *   3 — at or under par, at most one miss, no hints;
 *   2 — within double par and at most three misses;
 *   1 — finished at all. An unfinished card earns 0.
 */
export function starRating(level: PostcardLevel, result: Omit<LevelResult, 'stars'>): number {
  if (!result.completed) return 0;
  if (result.elapsedSeconds <= level.parSeconds && result.misses <= 1 && result.hintsUsed === 0) {
    return 3;
  }
  if (result.elapsedSeconds <= level.parSeconds * 2 && result.misses <= 3) return 2;
  return 1;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function progressPercent(foundCount: number, spotCount: number): number {
  if (spotCount <= 0) return 100;
  return Math.round((foundCount / spotCount) * 100);
}

// ---------------------------------------------------------------------------
// One play-through of one postcard. The browser page keeps the same state
// shape; this class is the reference implementation of every transition:
// tap -> found / already-found / miss, hint -> reveal one remaining spot,
// last find -> bonus + stars, and a snapshot for the HUD at any moment.
// ---------------------------------------------------------------------------

export class PostcardRun {
  readonly level: PostcardLevel;
  private readonly found = new Set<number>();
  private misses = 0;
  private hintsUsed = 0;
  private streak = 0;
  private score = 0;
  private bonus = 0;
  private startedAtMs: number | null = null;
  private finishedAtMs: number | null = null;
  private hintedIndex: number | null = null;

  constructor(level: PostcardLevel) {
    this.level = level;
  }

  start(nowMs: number = Date.now()): void {
    this.startedAtMs = nowMs;
    this.finishedAtMs = null;
  }

  get isStarted(): boolean {
    return this.startedAtMs !== null;
  }

  get isComplete(): boolean {
    return this.found.size === this.level.spots.length;
  }

  get foundCount(): number {
    return this.found.size;
  }

  get remainingCount(): number {
    return this.level.spots.length - this.found.size;
  }

  get currentScore(): number {
    return this.score;
  }

  get missCount(): number {
    return this.misses;
  }

  get hintsLeft(): number {
    return Math.max(0, HINTS_PER_LEVEL - this.hintsUsed);
  }

  elapsedSeconds(nowMs: number = Date.now()): number {
    if (this.startedAtMs === null) return 0;
    const end = this.finishedAtMs ?? nowMs;
    return Math.max(0, Math.floor((end - this.startedAtMs) / 1000));
  }

  /** Indices of spots still hidden, in board order. */
  remainingSpots(): number[] {
    return this.level.spots.map((_, i) => i).filter((i) => !this.found.has(i));
  }

  hasFound(index: number): boolean {
    return this.found.has(index);
  }

  /**
   * Judge one tap. The nearest spot whose radius contains the tap wins, so
   * a tap between two nearby details credits the closer one. Tapping an
   * already-found spot is free (no penalty, streak kept); tapping empty
   * scenery costs MISS_PENALTY and breaks the streak.
   */
  tap(x: number, y: number, nowMs: number = Date.now()): TapOutcome {
    if (!this.isStarted) return { result: 'ignored', reason: 'level not started' };
    if (this.isComplete) return { result: 'ignored', reason: 'level already complete' };
    if (x < 0 || x > BOARD_WIDTH || y < 0 || y > BOARD_HEIGHT) {
      return { result: 'ignored', reason: 'tap outside the postcard' };
    }

    let nearest = -1;
    let nearestGap = Number.POSITIVE_INFINITY;
    this.level.spots.forEach((s, i) => {
      const gap = distance({ x, y }, s);
      if (gap <= s.radius && gap < nearestGap) {
        nearest = i;
        nearestGap = gap;
      }
    });

    if (nearest === -1) {
      this.misses += 1;
      this.streak = 0;
      this.score = Math.max(0, this.score - MISS_PENALTY);
      return { result: 'miss', penalty: MISS_PENALTY, misses: this.misses };
    }

    const label = this.level.spots[nearest].label;
    if (this.found.has(nearest)) {
      return { result: 'already-found', spotIndex: nearest, label };
    }

    const points = pointsForFind(this.streak);
    this.found.add(nearest);
    this.streak += 1;
    this.score += points;
    if (this.hintedIndex === nearest) this.hintedIndex = null;

    if (this.isComplete) {
      this.finishedAtMs = nowMs;
      this.bonus = completionBonus(this.elapsedSeconds(nowMs), this.misses);
      this.score += this.bonus;
      return { result: 'level-complete', spotIndex: nearest, label, points, bonus: this.bonus };
    }
    return {
      result: 'found',
      spotIndex: nearest,
      label,
      points,
      remaining: this.remainingCount,
    };
  }

  /**
   * Spend a hint: the page pulses a ring around one still-hidden spot.
   * The earliest remaining spot is chosen so hints feel predictable rather
   * than random, and the same spot is not hinted twice in a row.
   */
  useHint(): { spotIndex: number; label: string; cost: number } | null {
    if (!this.isStarted || this.isComplete || this.hintsLeft <= 0) return null;
    const left = this.remainingSpots();
    const pick = left.find((i) => i !== this.hintedIndex) ?? left[0];
    this.hintedIndex = pick;
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - HINT_COST);
    return { spotIndex: pick, label: this.level.spots[pick].label, cost: HINT_COST };
  }

  /** Everything the HUD needs, in one snapshot. */
  hud(nowMs: number = Date.now()): {
    title: string;
    found: number;
    total: number;
    remaining: number;
    percent: number;
    score: number;
    misses: number;
    hintsLeft: number;
    clock: string;
  } {
    return {
      title: this.level.title,
      found: this.foundCount,
      total: this.level.spots.length,
      remaining: this.remainingCount,
      percent: progressPercent(this.foundCount, this.level.spots.length),
      score: this.score,
      misses: this.misses,
      hintsLeft: this.hintsLeft,
      clock: formatClock(this.elapsedSeconds(nowMs)),
    };
  }

  result(nowMs: number = Date.now()): LevelResult {
    const base: Omit<LevelResult, 'stars'> = {
      levelId: this.level.id,
      title: this.level.title,
      foundCount: this.foundCount,
      spotCount: this.level.spots.length,
      misses: this.misses,
      hintsUsed: this.hintsUsed,
      elapsedSeconds: this.elapsedSeconds(nowMs),
      score: this.score,
      bonus: this.bonus,
      completed: this.isComplete,
    };
    return { ...base, stars: starRating(this.level, base) };
  }
}

// ---------------------------------------------------------------------------
// A whole session across all six postcards: level order, running totals,
// unlocking (every card is open from the start — this is a postcard album,
// not a ladder), and the final summary the completion screen shows.
// ---------------------------------------------------------------------------

export class GameSession {
  private readonly results = new Map<string, LevelResult>();
  private currentIndex = 0;
  private readonly levels: PostcardLevel[];

  constructor(levels: PostcardLevel[] = LEVELS) {
    this.levels = levels;
  }

  get levelCount(): number {
    return this.levels.length;
  }

  levelAt(index: number): PostcardLevel {
    const clamped = Math.min(Math.max(index, 0), this.levels.length - 1);
    return this.levels[clamped];
  }

  get currentLevel(): PostcardLevel {
    return this.levelAt(this.currentIndex);
  }

  /** Start a fresh run of a card by position; wraps past the end back to card one. */
  beginLevel(index: number): PostcardRun {
    this.currentIndex = ((index % this.levels.length) + this.levels.length) % this.levels.length;
    const run = new PostcardRun(this.currentLevel);
    run.start();
    return run;
  }

  /** Record a finished (or abandoned) run, keeping the better score per card. */
  record(run: PostcardRun): LevelResult {
    const fresh = run.result();
    const previous = this.results.get(fresh.levelId);
    if (!previous || fresh.score > previous.score) {
      this.results.set(fresh.levelId, fresh);
      return fresh;
    }
    return previous;
  }

  nextIndex(): number {
    return (this.currentIndex + 1) % this.levels.length;
  }

  get completedCount(): number {
    return [...this.results.values()].filter((r) => r.completed).length;
  }

  get totalScore(): number {
    return [...this.results.values()].reduce((sum, r) => sum + r.score, 0);
  }

  get totalStars(): number {
    return [...this.results.values()].reduce((sum, r) => sum + r.stars, 0);
  }

  get maxStars(): number {
    return this.levels.length * 3;
  }

  summaryLines(): string[] {
    const lines: string[] = [];
    for (const level of this.levels) {
      const r = this.results.get(level.id);
      if (!r) {
        lines.push(`${level.title}: not played yet`);
      } else {
        const stars = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
        lines.push(
          `${level.title}: ${r.foundCount}/${r.spotCount} found, ` +
            `${formatClock(r.elapsedSeconds)}, ${r.misses} misses, ` +
            `${r.hintsUsed} hints, ${r.score} pts ${stars}`,
        );
      }
    }
    lines.push(
      `Album total: ${this.totalScore} pts, ${this.totalStars}/${this.maxStars} stars, ` +
        `${this.completedCount}/${this.levels.length} postcards complete`,
    );
    return lines;
  }
}

// ---------------------------------------------------------------------------
// Scripted self-check: play every card perfectly (tap each spot dead centre,
// ten seconds apart) and confirm the engine awards the expected totals.
// This doubles as a smoke test that the level data and scoring agree.
// ---------------------------------------------------------------------------

export function scriptedPerfectRun(): { lines: string[]; ok: boolean } {
  const problems = validateAllLevels();
  if (problems.length > 0) {
    return { lines: problems.map((p) => `level problem: ${p}`), ok: false };
  }
  const session = new GameSession();
  let clock = 1_000_000;
  for (let i = 0; i < session.levelCount; i += 1) {
    const run = session.beginLevel(i);
    run.start(clock);
    for (const s of run.level.spots) {
      clock += 10_000;
      const outcome = run.tap(s.x, s.y, clock);
      if (outcome.result !== 'found' && outcome.result !== 'level-complete') {
        return { lines: [`unexpected tap outcome on ${run.level.id}: ${outcome.result}`], ok: false };
      }
    }
    session.record(run);
    clock += 5_000;
  }
  const lines = session.summaryLines();
  const ok = session.completedCount === LEVELS.length && session.totalScore > 0;
  return { lines, ok };
}

// ---------------------------------------------------------------------------
// Entry point. With no argument: validate + scripted run + score card.
// With an output directory argument: also write the make.fun dossier there
// (game tree + screenshots, capped exactly as the bounty requires).
// ---------------------------------------------------------------------------

function main(argv: string[]): number {
  const check = scriptedPerfectRun();
  for (const line of check.lines) console.log(line);
  if (!check.ok) {
    console.error('self-check failed');
    return 1;
  }
  console.log('self-check passed: 6 postcards x 7 differences, engine consistent');

  const outDir = argv[2];
  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    const dossier = buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
    });
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    console.log(`dossier written to ${join(outDir, 'dossier.json')}`);
  }
  return 0;
}

const invokedDirectly =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  /main\.ts$/.test(process.argv[1] ?? '');

if (invokedDirectly) {
  process.exitCode = main(process.argv);
}


