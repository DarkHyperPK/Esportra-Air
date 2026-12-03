// Saves teams and players added by hand (Quick team) or from a plain list (Add from a list), 2 Dec. Both come here as the
// same input: teams into Teams/Players (a saved team is updated, a new one added; a UID identifies a saved player) and
// optionally into one lobby. Planning and checking is pure: src/shared/team-list.ts. Nothing here talks to a game.
import { randomUUID } from 'node:crypto';
import type { LibPlayer, LibTeam } from '../shared/api.ts';
import type { GameId } from '../shared/games.ts';
import { playerRoles } from '../shared/games.ts';
import { normName } from '../shared/pcob.ts';
import { findLibraryPlayer, findLibraryTeam, tagOf, type AddTeamsInput, type AddTeamsResult } from '../shared/team-list.ts';
import { cleanUid } from '../shared/uid.ts';
import type { Lobbies } from './br-lobbies.ts';
import type { Store } from './store.ts';
import { IMAGE } from './validate.ts';

const MAX_TEAMS = 200, MAX_PLAYERS = 24;
const COLOURS = ['#22d3ee', '#f43f5e', '#f59e0b', '#22c55e', '#a78bfa', '#38bdf8', '#fb7185', '#facc15', '#34d399', '#c084fc', '#60a5fa', '#f97316'];
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '');

export interface TeamListContext {
  store: Store;
  /** Teams/Players changed: matches and lobbies follow. */
  libraryChanged: () => Promise<void>;
  lobbies: Lobbies;
  game: () => GameId | null;
  log: (t: string) => void;
}

export class TeamListAdder {
  private readonly ctx: TeamListContext;
  constructor(ctx: TeamListContext) { this.ctx = ctx; }
  private get data() { return this.ctx.store.data; }

  async add(input: AddTeamsInput): Promise<AddTeamsResult> {
    if (!input || !Array.isArray(input.teams) || !input.teams.length || input.teams.length > MAX_TEAMS) throw new Error('There is nothing to add.');
    const game = this.ctx.game() ?? 'pubgm';
    const roles = playerRoles(game);
    const out: AddTeamsResult = { teams: { created: 0, updated: 0 }, players: { created: 0, updated: 0 }, lobbies: [], problems: [] };
    const teams = input.teams.map((t) => {
      if (!Array.isArray(t.players) || t.players.length > MAX_PLAYERS) throw new Error(`${text(t.name, 40) || 'A team'} has more than ${MAX_PLAYERS} players.`);
      const name = text(t.name, 40);
      if (!name) throw new Error('A team has no name.');
      const logo = typeof t.logo === 'string' ? t.logo : '';
      if (logo && !IMAGE.test(logo)) throw new Error('Choose the logo again.');
      return { name, tag: text(t.tag, 5).toUpperCase().replace(/[^A-Z0-9]/g, ''), logo, players: t.players.map((p) => ({ ign: text(p.ign, 32), uid: p.uid, role: p.role })).filter((p) => p.ign) };
    });
    const lib = { teams: this.data.teams ?? (this.data.teams = []), players: this.data.players ?? (this.data.players = []) };
    const seats: string[] = [];
    const seen = new Map<string, string>();
    for (const t of teams) {
      let team: LibTeam | null = findLibraryTeam(lib, t.name, t.tag);
      if (team) {
        out.teams.updated++;
        if (t.logo) team.logo = t.logo;
      } else {
        team = { id: randomUUID(), name: t.name, tag: t.tag || tagOf(t.name), color: COLOURS[lib.teams.length % COLOURS.length]!, logo: t.logo };
        lib.teams.push(team);
        out.teams.created++;
      }
      seats.push(team.id);
      for (const p of t.players) {
        const cleaned = cleanUid(p.uid);
        const { problem } = cleaned;
        if (problem) out.problems.push(`${p.ign}: ${problem}`);
        // One UID, one player: the second player with it in this list keeps no UID rather than taking over the first.
        const twin = cleaned.uid ? seen.get(cleaned.uid) : undefined;
        if (twin) out.problems.push(`${p.ign}: UID ${cleaned.uid} is also on ${twin}, so ${p.ign} was saved without a UID.`);
        const uid = twin ? '' : cleaned.uid;
        if (uid) seen.set(uid, p.ign);
        let row = findLibraryPlayer(lib, team.id, { ign: p.ign, uid });
        const role = typeof p.role === 'string' && roles.includes(p.role) ? p.role : '';
        // The UID is the player's identity: a saved player who has it is this player, whatever the list calls them or
        // whichever team they were on. Say so, so a typo in a UID is not silent.
        if (row && uid && row.uid === uid && (normName(row.gameId || row.name) !== normName(p.ign) || row.teamId !== team.id)) out.problems.push(`${p.ign}: UID ${uid} was already ${row.gameId || row.name} in Teams/Players, so that player is now ${p.ign} on ${team.name}.`);
        if (row) {
          out.players.updated++;
          Object.assign(row, { gameId: p.ign, teamId: team.id, ...(uid ? { uid } : {}), ...(role ? { role } : {}) } satisfies Partial<LibPlayer>);
        } else {
          row = { id: randomUUID(), name: p.ign, realName: '', gameId: p.ign, photo: '', role, teamId: team.id, ...(uid ? { uid } : {}) };
          lib.players.push(row);
          out.players.created++;
        }
      }
    }
    this.ctx.store.save();
    await this.ctx.libraryChanged();
    this.place(input.target, seats, out);
    this.ctx.log(`Teams added: ${out.teams.created} new and ${out.teams.updated} updated teams, ${out.players.created} new and ${out.players.updated} updated players${out.lobbies.length ? `, in ${out.lobbies.join(', ')}` : ''}`);
    return out;
  }

  /** Puts the teams in a lobby. A lobby that cannot take them says why; the teams are saved anyway. */
  private place(target: AddTeamsInput['target'], ids: string[], out: AddTeamsResult) {
    if (!target || target.kind !== 'lobby') return;
    try {
      const l = this.ctx.lobbies.find(target.id);
      const have = l.teams.map((t) => t.teamId).filter((x): x is string => !!x);
      this.ctx.lobbies.setTeams(target.id, [...have, ...ids.filter((x) => !have.includes(x))]);
      out.lobbies.push(l.title);
    } catch (e) { out.problems.push(e instanceof Error ? e.message : String(e)); }
  }
}
