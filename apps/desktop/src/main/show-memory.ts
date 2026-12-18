// Each show remembers where you were (3 Dec redesign, S6): the selected match, or lobby and day. It is noted just before
// every save from what is selected then, so no feature has to remember to call it, and read back when a show opens.
// The shape and its checks are pure (src/shared/show-memory.ts).
import type { Lobby, Match } from '../shared/api.ts';
import { activeDay } from '../shared/next-game.ts';
import { noteShow, resumeOf, type ShowMemory } from '../shared/show-memory.ts';

export interface ShowMemoryData { showMemory?: ShowMemory; selectedMatchId: string | null; selectedLobbyId?: string | null; matches: Match[]; lobbies?: Lobby[] }

export class ShowMemoryKeeper {
  private readonly data: () => ShowMemoryData;
  private readonly now: () => number;
  constructor(data: () => ShowMemoryData, now: () => number = Date.now) { this.data = data; this.now = now; }

  /** Notes the selection in the memory. Run before a save; the data is only touched when something changed. */
  note(): void {
    const d = this.data();
    let memory = d.showMemory ?? {};
    const match = d.selectedMatchId ? d.matches.find((m) => m.id === d.selectedMatchId) : undefined;
    if (match?.eventId) memory = noteShow(memory, match.eventId, { matchId: match.id }, this.now());
    const lobby = d.selectedLobbyId ? d.lobbies?.find((l) => l.id === d.selectedLobbyId) : undefined;
    if (lobby?.eventId) memory = noteShow(memory, lobby.eventId, { lobbyId: lobby.id, ...(activeDay(lobby) ? { dayId: activeDay(lobby)!.id } : {}) }, this.now());
    if (memory !== (d.showMemory ?? {})) d.showMemory = memory;
  }

  /** Where this event was left, checked against what still exists. */
  resume(eventId: string) {
    const d = this.data();
    return resumeOf(d.showMemory?.[eventId], eventId, { matches: d.matches, lobbies: d.lobbies ?? [] });
  }
}
