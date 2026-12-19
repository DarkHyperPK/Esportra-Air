// Each show remembers where you were (3 Dec redesign, stage S6): the selected match (Valorant) or lobby and day (PUBG
// MOBILE), so a Valorant show and a PUBG MOBILE show can share a day and returning to one resumes there. Pure: the shape
// that is saved, how a saved value is checked (migration-safe: anything odd is dropped, never thrown), and what a show
// resumes with once the matches and lobbies it names are looked up again.
import type { Lobby } from './api.ts';

export interface ShowMem { matchId?: string; lobbyId?: string; dayId?: string; at: number }
export type ShowMemory = Record<string, ShowMem>;

const MAX_SHOWS = 300;
const id = (v: unknown): string | undefined => (typeof v === 'string' && v.length > 0 && v.length <= 80 ? v : undefined);

/** Reads what was saved. Old saves have none (an empty memory); unknown or malformed entries are dropped. */
export function validShowMemory(raw: unknown): ShowMemory {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ShowMemory = {};
  for (const [eventId, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = id(eventId);
    if (!key || !v || typeof v !== 'object') continue;
    const r = v as Record<string, unknown>;
    const entry: ShowMem = { at: typeof r.at === 'number' && Number.isFinite(r.at) ? r.at : 0 };
    for (const k of ['matchId', 'lobbyId', 'dayId'] as const) { const x = id(r[k]); if (x) entry[k] = x; }
    if (entry.matchId || entry.lobbyId) out[key] = entry;
  }
  // The newest shows win when there are too many.
  const keys = Object.keys(out);
  if (keys.length > MAX_SHOWS) for (const k of keys.sort((a, b) => out[b]!.at - out[a]!.at).slice(MAX_SHOWS)) delete out[k];
  return out;
}

/** The memory with `patch` noted for the event; the same object when nothing changed (so nothing is saved again). */
export function noteShow(memory: ShowMemory, eventId: string, patch: Partial<Omit<ShowMem, 'at'>>, now: number): ShowMemory {
  const was = memory[eventId];
  const next: ShowMem = { ...(was ?? { at: now }), ...patch, at: was?.at ?? now };
  if (patch.matchId !== undefined && !patch.lobbyId) delete next.lobbyId;
  if (patch.lobbyId !== undefined && patch.dayId === undefined && was?.lobbyId !== patch.lobbyId) delete next.dayId;
  const same = was && (['matchId', 'lobbyId', 'dayId'] as const).every((k) => was[k] === next[k]);
  if (same) return memory;
  return { ...memory, [eventId]: { ...next, at: now } };
}

export interface ResumeFrom {
  matches: Array<{ id: string; eventId?: string }>;
  lobbies: Array<Pick<Lobby, 'id' | 'eventId' | 'days'>>;
}

/** What opening the show resumes with: only what still exists and still belongs to the event. */
export function resumeOf(mem: ShowMem | undefined, eventId: string, from: ResumeFrom): { matchId?: string; lobbyId?: string; dayId?: string } {
  if (!mem) return {};
  const match = mem.matchId && from.matches.find((m) => m.id === mem.matchId && m.eventId === eventId);
  const lobby = mem.lobbyId ? from.lobbies.find((l) => l.id === mem.lobbyId && l.eventId === eventId) : undefined;
  const day = lobby && mem.dayId && lobby.days?.find((d) => d.id === mem.dayId && !d.closedAt);
  return { ...(match ? { matchId: match.id } : {}), ...(lobby ? { lobbyId: lobby.id } : {}), ...(day ? { dayId: day.id } : {}) };
}
