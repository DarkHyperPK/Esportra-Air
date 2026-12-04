// Next map and Next match (3 Dec redesign, S6). The decision is pure (src/shared/next-game.ts); this is the small part
// that acts on it. Next map takes the full-screen graphic off, so the game picture is back for the next map; Next match
// selects the event's next scheduled match through the guarded path, which refuses while game data or a test round runs.
// Neither deletes anything: the map records, the series and the results stay with their match.
import type { Match } from '../shared/api.ts';
import { nextCard, type MatchRef, type NextCard } from '../shared/next-game.ts';

export interface NextGameContext {
  match(): Match | null;
  matches(): Match[];
  /** Maps won and the game's score now (null without game data). */
  room(): { series: [number, number]; score: [number, number] | null };
  /** The maps kept for this match as results, in map order. */
  kept(): Array<{ map: number; score: [number, number]; winner: 0 | 1 | -1 }>;
  stopped(): boolean;
  /** The maps to be played, in order. */
  playlist(): string[];
  locked(): string | null;
  /** The existing guarded path (Production.selectMatch). */
  selectMatch(id: string): Promise<void>;
  /** A full-screen graphic is on air now, and taking it off (back to the game, at once, not cued). */
  fullScreenOn(): boolean;
  takeOff(): Promise<void>;
  log(text: string): void;
  changed(): void;
}

const ref = (m: Match): MatchRef => ({ id: m.id, eventId: m.eventId, title: m.title, teams: [m.teams[0].name, m.teams[1].name], scheduledAt: m.source?.scheduledAt ?? null, ...(m.finishedAt ? { finishedAt: m.finishedAt } : {}), createdAt: m.createdAt });

export class NextGame {
  private readonly ctx: NextGameContext;
  constructor(ctx: NextGameContext) { this.ctx = ctx; }

  /** What Live offers now, or null. */
  card(): NextCard | null {
    const m = this.ctx.match();
    if (!m) return null;
    const { series, score } = this.ctx.room();
    const kept = this.ctx.kept().filter((k) => k.winner >= 0);
    const last = kept.at(-1);
    return nextCard({
      bestOf: m.bestOf, series, mapsKept: kept.length, lastKept: last?.score ?? null, score, mapStopped: this.ctx.stopped(),
      playlist: this.ctx.playlist(), current: ref(m), matches: this.ctx.matches().filter((x) => x.game === m.game).map(ref), locked: this.ctx.locked(),
    });
  }

  /** Back to the game for the next map: the full-screen graphic goes off. Records and series stay. */
  async nextMap(): Promise<void> {
    const card = this.card();
    if (card?.kind !== 'map') throw new Error('There is no next map yet: the map is still being played, or the series is over.');
    if (this.ctx.fullScreenOn()) await this.ctx.takeOff();
    this.ctx.log(`Next map · Map ${card.map}${card.name ? ` · ${card.name}` : ''}`);
    this.ctx.changed();
  }

  /** Selects the event's next scheduled match. The guarded path says Stop game data first while a show runs. */
  async nextMatch(): Promise<{ id: string }> {
    const card = this.card();
    if (card?.kind !== 'match') throw new Error('The series is not over yet.');
    if (!card.next) throw new Error('No other match is scheduled in this event.');
    await this.ctx.selectMatch(card.next.id);
    this.ctx.log(`Next match · ${card.next.teams[0]} vs ${card.next.teams[1]}`);
    return { id: card.next.id };
  }
}
