// Next game (3 Dec redesign, stage S6). Pure: what Live offers after a map, after a series, and between PUBG MOBILE
// matches. Valorant: after a map ends, Next map; after the series is won, Next match (the next scheduled match of the
// same event). PUBG MOBILE: Next match arms the next scheduled match of the day, and Close day closes the day.
// Nothing here changes data: records, series and results stay as they are. src/main/next-game.ts does the work.
import type { Lobby } from './api.ts';
import { gameState, type LobbyDay, type LobbyGame } from './br.ts';
import { armedMatch, dayOf, liveMatch, matchesOfDay, nextOfDay } from './br-run.ts';

// ── Valorant ──

/** What the Next-match search needs to know about a match. */
export interface MatchRef {
  id: string;
  eventId?: string;
  title: string;
  teams: [string, string];
  /** ISO time from Esportra, when the match has one. */
  scheduledAt?: string | null;
  finishedAt?: number;
  createdAt: number;
}

/** Who has won the series (0 or 1), or null while it goes on. A finished match counts as over even when the room says less. */
export function seriesWinner(bestOf: number, series: [number, number], finishedAt?: number): 0 | 1 | null {
  const need = Math.floor(bestOf / 2) + 1;
  if (series[0] >= need) return 0;
  if (series[1] >= need) return 1;
  if (finishedAt) return series[1] > series[0] ? 1 : 0;
  return null;
}

/**
 * The next scheduled match of the same event: not this one, not finished. Matches with a time come in time order, after
 * this match's own time when it has one; matches without a time follow in the order they were made.
 */
export function nextMatchOf(current: MatchRef, all: MatchRef[]): MatchRef | null {
  const open = all.filter((m) => m.id !== current.id && m.eventId === current.eventId && !m.finishedAt);
  const later = (m: MatchRef) => !current.scheduledAt || !m.scheduledAt || m.scheduledAt >= current.scheduledAt;
  const rank = (m: MatchRef) => [m.scheduledAt ? 0 : 1, m.scheduledAt ?? '', m.createdAt] as const;
  const sorted = [...open].sort((a, b) => {
    const x = rank(a), y = rank(b);
    return x[0] - y[0] || x[1].localeCompare(y[1]) || x[2] - y[2];
  });
  return sorted.find(later) ?? sorted[0] ?? null;
}

export interface NextInput {
  bestOf: number;
  /** Maps won, from the room. */
  series: [number, number];
  /** Maps kept as results for this match (Live's map records). */
  mapsKept: number;
  /** The last kept map's score, and the score the game shows now (null: no game data). A new map has begun when they differ. */
  lastKept: [number, number] | null;
  score: [number, number] | null;
  /** A map ended before it was finished and the producer has not answered yet. */
  mapStopped: boolean;
  /** The maps that will be played, in order (the veto's picks and decider). */
  playlist: string[];
  current: MatchRef;
  matches: MatchRef[];
  /** Why the match cannot change now (game data runs), or null. */
  locked: string | null;
}

export type NextCard =
  | { kind: 'map'; map: number; name: string | null; line: string }
  | { kind: 'match'; winner: 0 | 1; next: MatchRef | null; line: string; blocked: string | null };

const sameScore = (a: [number, number] | null, b: [number, number] | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/** The map is over and the next one has not begun: every map played is kept, and the game does not show a new score. */
export function mapEnded(i: Pick<NextInput, 'series' | 'mapsKept' | 'lastKept' | 'score' | 'mapStopped'>): boolean {
  if (i.mapStopped || i.mapsKept === 0) return false;
  if (i.mapsKept < i.series[0] + i.series[1]) return false;
  return i.score === null || sameScore(i.score, i.lastKept);
}

/** What Live shows under "Next": the next map, the next match, or nothing (a map is being played, or nothing is kept yet). */
export function nextCard(i: NextInput): NextCard | null {
  const winner = seriesWinner(i.bestOf, i.series, i.current.finishedAt);
  if (winner !== null) {
    if (!i.current.finishedAt && !mapEnded(i)) return null; // the deciding map is still on screen
    const next = nextMatchOf(i.current, i.matches);
    return { kind: 'match', winner, next, line: `${i.current.teams[winner]} win ${Math.max(...i.series)}–${Math.min(...i.series)}`, blocked: next ? i.locked : null };
  }
  if (!mapEnded(i)) return null;
  const map = i.series[0] + i.series[1] + 1;
  const [a, b] = i.series;
  const line = a === b ? `Series tied ${a}–${b}` : `${i.current.teams[a > b ? 0 : 1]} lead ${Math.max(a, b)}–${Math.min(a, b)}`;
  return { kind: 'map', map, name: i.playlist[map - 1] ?? null, line };
}

// ── PUBG MOBILE ──

/** Where a match fits: the day the producer is working in. */
export function activeDay(l: Lobby, prefer?: string | null): LobbyDay | null {
  const days = l.days ?? [];
  const busy = liveMatch(l) ?? armedMatch(l) ?? l.games.find((g) => ['provisional'].includes(gameState(g)));
  if (busy) return dayOf(l, busy);
  // Nothing is being played: the day the show remembers, while it is still open.
  const back = prefer ? days.find((d) => d.id === prefer && !d.closedAt) : undefined;
  if (back) return back;
  // The latest settled match whose day is still open, else the first open day that has something to play.
  const open = (d: LobbyDay) => !d.closedAt;
  const settled = l.games.filter((g) => ['confirmed', 'void'].includes(gameState(g)) && (() => { const d = dayOf(l, g); return !!d && open(d); })());
  const last = settled.sort((a, b) => (b.confirmedAt ?? 0) - (a.confirmedAt ?? 0) || b.n - a.n)[0];
  if (last) return dayOf(l, last);
  return days.find((d) => open(d) && matchesOfDay(l, d).some((g) => gameState(g) === 'scheduled')) ?? days.find(open) ?? null;
}

/** The match Next match would arm: the first scheduled match after the latest settled one of the day, else the day's first. */
export function nextToArm(l: Lobby, prefer?: string | null): LobbyGame | null {
  const day = activeDay(l, prefer);
  if (!day || day.closedAt) return null;
  const list = matchesOfDay(l, day);
  const settled = list.filter((g) => ['confirmed', 'void'].includes(gameState(g)));
  const last = settled.sort((a, b) => list.indexOf(b) - list.indexOf(a))[0];
  return (last ? nextOfDay(l, last) : null) ?? list.find((g) => gameState(g) === 'scheduled' && !!g.id) ?? null;
}

export interface Strip {
  /** The match Next match arms (or previews while a match waits for Confirm). Null when none is left today. */
  next: LobbyGame | null;
  /** Next match can be pressed: nothing is live, waiting for Confirm or already armed. */
  canArm: boolean;
  /** Short reason when it cannot, for the tooltip. */
  why: string | null;
  /** The day Close day closes (null when none is open). */
  closeDay: LobbyDay | null;
}

/** What the PUBG MOBILE match strip offers beside Confirm: Next match and Close day. */
export function stripOf(l: Lobby, prefer?: string | null): Strip {
  const live = liveMatch(l), armed = armedMatch(l);
  const provisional = l.games.find((g) => gameState(g) === 'provisional');
  const day = activeDay(l, prefer);
  const provisionalNext = provisional ? nextOfDay(l, provisional) : null;
  const next = provisional ? provisionalNext : armed ? armed : nextToArm(l, prefer);
  const why = live ? `Match ${live.n} is live.` : provisional ? `Confirm Match ${provisional.n} first.` : armed ? `Match ${armed.n} is armed.` : !next ? 'No match left today.' : null;
  return { next, canArm: !why, why, closeDay: day && !day.closedAt ? day : null };
}
