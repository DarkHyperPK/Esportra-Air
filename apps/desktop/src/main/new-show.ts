// New show and Open show (3 Dec redesign): one small orchestrator over the functions that already exist. A show is an
// event with its match (Valorant: Standard graphics, best of 3) or its lobby (PUBG MOBILE: Group A, six matches in one
// day, PMGC points, Standard show). It refuses while game data or a test round runs, like the functions it calls.
import type { Lobby, NewMatchInput } from '../shared/api.ts';
import type { EventInfo } from '../shared/model.ts';
import { PICKABLE_GAMES, gameOf, type GameId } from '../shared/games.ts';
import type { FormatSpec } from '../shared/br-format.ts';

export interface NewShowInput { game: GameId; name: string }

export interface NewShowContext {
  /** Why the game cannot change now (game data or a test round is running), or null. */
  gameLocked(): string | null;
  game(): GameId | null;
  chooseGame(id: GameId): Promise<void>;
  createEvent(name: string): Promise<EventInfo>;
  deleteEvent(id: string): Promise<void>;
  createMatch(input: NewMatchInput): Promise<void>;
  selectMatch(id: string): Promise<void>;
  selectedMatchId(): string | null;
  matches(): Array<{ id: string; eventId?: string; game: GameId; finishedAt?: number; createdAt: number; source?: { scheduledAt?: string | null } }>;
  lobbies: { list(): Lobby[]; create(input: { eventId: string; game: GameId; title?: string; games?: number; maps?: string[] }): Promise<Lobby>; select(id: string | null): Promise<void> };
  selectedLobbyId(): string | null;
  format(lobbyId: string, dayId: string, spec: FormatSpec): void;
  /** Where this show was left (match, lobby, day), checked against what still exists. */
  resume?(eventId: string): { matchId?: string; lobbyId?: string; dayId?: string };
}

/** The lobby a new PUBG MOBILE show starts with: six matches from 16:00, 45 minutes apart, the game's first maps in rotation. */
export function defaultFormat(game: GameId): FormatSpec {
  return { count: 6, start: '16:00', gap: 45, maps: (gameOf(game)?.maps ?? []).slice(0, 3) };
}

export class NewShow {
  private readonly ctx: NewShowContext;
  constructor(ctx: NewShowContext) { this.ctx = ctx; }

  private assertCanChange() {
    const locked = this.ctx.gameLocked();
    if (locked) throw new Error('Stop game data or the test round before starting another show.');
  }

  /** The event and its first match or lobby, with working defaults. Selects it, so the Show screen opens on it. */
  async create(input: NewShowInput): Promise<{ eventId: string }> {
    this.assertCanChange();
    const game = PICKABLE_GAMES.find((g) => g.id === input?.game);
    if (!game || !game.available) throw new Error('Choose Valorant or PUBG MOBILE.');
    const name = typeof input.name === 'string' ? input.name : '';
    if (this.ctx.game() !== game.id) await this.ctx.chooseGame(game.id);
    const event = await this.ctx.createEvent(name);
    try {
      if (game.shape === 'lobby') {
        const lobby = await this.ctx.lobbies.create({ eventId: event.id, game: game.id, title: 'Group A', games: 6 });
        await this.ctx.lobbies.select(lobby.id);
        const day = this.ctx.lobbies.list().find((l) => l.id === lobby.id)?.days?.[0];
        if (day) this.ctx.format(lobby.id, day.id, defaultFormat(game.id));
      } else {
        await this.ctx.createMatch({
          bestOf: 3, eventId: event.id, template: 'standard',
          teams: [{ name: 'Team A', tag: '', color: '', logo: '' }, { name: 'Team B', tag: '', color: '', logo: '' }],
          players: [[], []],
        });
      }
    } catch (e) {
      // Nothing half made: the event goes again when its match or lobby could not be made.
      await this.ctx.deleteEvent(event.id).catch(() => {});
      throw e;
    }
    return { eventId: event.id };
  }

  /**
   * Opens an existing show: switches the game when nothing is live, then selects the event's match (the selected one when it
   * belongs to the event, else where the show was left, else the next unfinished, else the latest) or lobby (same order). While game data runs a show of the other
   * game cannot open; one of the same game switches only after it stops, like selecting a match.
   */
  async open(eventId: string): Promise<{ game: GameId | null }> {
    const lobbies = this.ctx.lobbies.list().filter((l) => l.eventId === eventId);
    const matches = this.ctx.matches().filter((m) => m.eventId === eventId);
    const game = lobbies[0]?.game ?? matches[0]?.game ?? this.ctx.game();
    if (game && game !== this.ctx.game()) {
      if (this.ctx.gameLocked()) throw new Error('Stop game data first: this show is for another game.');
      await this.ctx.chooseGame(game);
    }
    const back = this.ctx.resume?.(eventId) ?? {};
    if (game && gameOf(game)?.shape === 'lobby') {
      const pick = lobbies.find((l) => l.id === this.ctx.selectedLobbyId()) ?? lobbies.find((l) => l.id === back.lobbyId) ?? lobbies[0];
      if (pick && pick.id !== this.ctx.selectedLobbyId()) await this.ctx.lobbies.select(pick.id);
    } else if (matches.length) {
      const pick = matches.find((m) => m.id === this.ctx.selectedMatchId())
        ?? matches.find((m) => m.id === back.matchId)
        ?? [...matches].sort((a, b) => Number(!!a.finishedAt) - Number(!!b.finishedAt) || (a.source?.scheduledAt ?? '').localeCompare(b.source?.scheduledAt ?? '') || b.createdAt - a.createdAt)[0]!;
      if (pick.id !== this.ctx.selectedMatchId()) await this.ctx.selectMatch(pick.id);
    }
    return { game: game ?? null };
  }
}
