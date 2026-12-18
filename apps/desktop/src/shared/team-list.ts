// Teams and players by hand or from a plain list (2 Dec, approved mocks "Quick team" and "Add from a list"). Pure: reads
// the list, checks it against Teams/Players, and says what would be new, what updates a saved team and what looks wrong.
// src/main/team-list.ts saves. The spreadsheet import this replaces was removed.
//
// The list: a team starts at the left margin, `Night Owls (NWL)` (the tag is optional); its players are the lines under
// it, indented or starting with a dash: `name, UID, role`, UID and role optional. A UID is only digits (uid.ts).
import type { LibPlayer, LibTeam } from './api.ts';
import { isCoach } from './games.ts';
import { normName } from './pcob.ts';
import { cleanUid } from './uid.ts';

/** The squad size a team is expected to have (PUBG MOBILE squads are four). */
export const SQUAD_SIZE = 4;
export const SQUAD = ['IGL', 'Player', 'Sub', 'Coach'] as const;

/** The squad role a word means, '' when it says none and null when Air does not know it. */
export function roleOf(raw: string): string | null {
  const r = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (!r) return '';
  if (['igl', 'captain', 'capt', 'cap', 'leader', 'ingameleader', 'shotcaller'].includes(r)) return 'IGL';
  if (['player', 'main', 'member', 'fragger', 'assaulter', 'scout', 'sniper', 'support', 'flex'].includes(r)) return 'Player';
  if (['sub', 'substitute', 'reserve', 'bench', 'backup'].includes(r)) return 'Sub';
  if (['coach', 'manager', 'analyst', 'headcoach'].includes(r)) return 'Coach';
  return null;
}

/** A short tag from a name: initials of several words, or the first three letters of one. */
export const tagOf = (name: string) => {
  const w = name.toUpperCase().match(/[A-Z0-9]+/g) ?? ['TEAM'];
  return (w.length > 1 ? w.map((x) => x[0]).join('') : w[0]!).slice(0, 3);
};

/** The Teams/Players team a listed team is: by name, then by tag. */
export function findLibraryTeam(lib: { teams: LibTeam[] }, name: string, tag: string): LibTeam | null {
  const n = normName(name), t = normName(tag);
  return lib.teams.find((x) => normName(x.name) === n) ?? (t ? lib.teams.find((x) => normName(x.tag) === t) : undefined) ?? null;
}
/** The Teams/Players player a listed player is: by UID, then by in-game name within the team. */
export function findLibraryPlayer(lib: { players: LibPlayer[] }, teamId: string | null, p: { ign: string; uid: string }): LibPlayer | null {
  if (p.uid) { const hit = lib.players.find((x) => x.uid === p.uid); if (hit) return hit; }
  const n = normName(p.ign);
  return teamId ? lib.players.find((x) => x.teamId === teamId && (normName(x.gameId) === n || normName(x.name) === n)) ?? null : null;
}

// ── what goes to the main process ──

export interface AddPlayerInput { ign: string; uid?: string; role?: string }
export interface AddTeamInput { name: string; tag?: string; /** An uploaded picture's address (`/air-assets/<id>`). */ logo?: string; players: AddPlayerInput[] }
export interface AddTeamsInput {
  teams: AddTeamInput[];
  /** After saving: nothing, or add the teams to one lobby. */
  target?: { kind: 'none' } | { kind: 'lobby'; id: string };
}
export interface AddTeamsResult {
  teams: { created: number; updated: number }; players: { created: number; updated: number };
  lobbies: string[];
  /** Plain sentences about what was not done or was changed under the producer (a UID another player had). */
  problems: string[];
}

// ── reading the list ──

export interface ListPlayer { line: number; ign: string; uid: string; role: string; /** Read problems: a bad UID, a role Air does not know. */ problems: string[] }
export interface ListTeam { line: number; name: string; tag: string; players: ListPlayer[] }
export interface ParsedList { teams: ListTeam[]; skipped: Array<{ line: number; reason: string }> }

const clean = (s: string, max: number) => s.replace(/[<>]/g, '').trim().slice(0, max);
const BULLET = /^[-–—•*]\s*/;
const TEAM_TAG = /^(.*?)\s*\(([^()]{1,8})\)\s*$/;

export function parseTeamList(text: string): ParsedList {
  const teams: ListTeam[] = [], skipped: ParsedList['skipped'] = [];
  let current: ListTeam | null = null;
  text.replace(/^﻿/, '').split(/\r\n?|\n/).forEach((raw, i) => {
    const line = i + 1;
    if (!raw.trim() || raw.trim().startsWith('#')) return;
    const player = /^\s/.test(raw) || BULLET.test(raw);
    if (!player) {
      const m = TEAM_TAG.exec(raw.trim());
      const name = clean(m ? m[1]! : raw, 40);
      if (!name) { skipped.push({ line, reason: 'No team name' }); current = null; return; }
      current = { line, name, tag: m ? m[2]!.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) : '', players: [] };
      teams.push(current);
      return;
    }
    if (!current) { skipped.push({ line, reason: 'A player line before any team' }); return; }
    const parts = raw.trim().replace(BULLET, '').split(/[,\t]/).map((x) => x.trim());
    const ign = clean(parts[0] ?? '', 32);
    if (!ign) { skipped.push({ line, reason: `No player name for ${current.name}` }); return; }
    // "Riku, Sub": a second word that is a role and nothing after it is the role, not a UID.
    const second = parts[1] ?? '';
    const roleSecond = parts.length === 2 && second !== '' && /^[A-Za-z]/.test(second) && roleOf(second) !== null && roleOf(second) !== '';
    const { uid, problem } = cleanUid(roleSecond ? '' : second);
    const roleRaw = roleSecond ? second : (parts[2] ?? '');
    const role = roleOf(roleRaw);
    const problems: string[] = [];
    if (problem) problems.push(problem);
    if (role === null) problems.push(`Role “${roleRaw}” is not one Air knows (IGL, Player, Sub, Coach)`);
    current.players.push({ line, ign, uid, role: role ?? '', problems });
  });
  return { teams, skipped };
}

// ── checking it against Teams/Players ──

export interface PlannedPlayer extends ListPlayer { key: string }
export interface PlannedTeam {
  key: string; name: string; tag: string; players: PlannedPlayer[];
  /** Players in the game: coaches are kept in the team but not counted. */
  counted: number;
  status: 'new' | 'update';
  libraryId: string | null;
  /** Plain sentences: duplicate name, duplicate or invalid UID, under four players. Problems are added with a warning. */
  problems: string[];
}
export interface TeamListPlan {
  teams: PlannedTeam[];
  players: number;
  skipped: ParsedList['skipped'];
  /** Why nothing can be added yet, or null. */
  blocked: string | null;
  counts: { all: number; added: number; updates: number; problems: number; ready: number };
}

export function planTeamList(parsed: ParsedList, lib: { teams: LibTeam[]; players: LibPlayer[] }): TeamListPlan {
  // A team listed twice is one team: the lines are joined and the producer is told.
  const byKey = new Map<string, PlannedTeam>();
  const twice = new Set<string>();
  for (const t of parsed.teams) {
    const key = normName(t.name);
    let p = byKey.get(key);
    if (p) twice.add(key); else { p = { key, name: t.name, tag: '', players: [], counted: 0, status: 'new', libraryId: null, problems: [] }; byKey.set(key, p); }
    p.tag ||= t.tag;
    for (const x of t.players) p.players.push({ ...x, key: `${key}|${normName(x.ign)}|${x.line}` });
  }
  const list = [...byKey.values()];
  const uids = new Map<string, PlannedPlayer[]>(), names = new Map<string, PlannedPlayer[]>();
  const teamOf = new Map<PlannedPlayer, PlannedTeam>();
  for (const t of list) {
    t.tag ||= tagOf(t.name);
    const hit = findLibraryTeam(lib, t.name, t.tag);
    if (hit) { t.status = 'update'; t.libraryId = hit.id; }
    for (const p of t.players) {
      teamOf.set(p, t);
      const n = normName(p.ign);
      names.set(n, [...(names.get(n) ?? []), p]);
      if (p.uid) uids.set(p.uid, [...(uids.get(p.uid) ?? []), p]);
    }
  }
  for (const t of list) {
    const out = t.problems;
    if (twice.has(t.key)) out.push('Listed more than once; the lines were joined');
    t.counted = t.players.filter((p) => !isCoach(p.role)).length;
    for (const p of t.players) {
      for (const x of p.problems) out.push(`${p.ign}: ${x}`);
      const dupName = names.get(normName(p.ign))!.filter((x) => x !== p);
      if (dupName.length) {
        const other = dupName.map((x) => teamOf.get(x)!.name).filter((x, i, a) => a.indexOf(x) === i);
        out.push(`Duplicate name ${p.ign}${other.length === 1 && other[0] === t.name ? ' (twice in this team)' : ` (also in ${other.join(', ')})`}`);
      }
      if (p.uid && uids.get(p.uid)!.length > 1) out.push(`Duplicate UID ${p.uid}`);
      // A UID Teams/Players already gives to someone with another name: saving would make that player this one.
      const owner = p.uid ? lib.players.find((x) => x.uid === p.uid) : undefined;
      if (owner && normName(owner.gameId || owner.name) !== normName(p.ign)) out.push(`UID ${p.uid} is already ${owner.gameId || owner.name}’s in Teams/Players`);
    }
    if (t.counted < SQUAD_SIZE) out.push(`Under ${SQUAD_SIZE} players`);
    // Say each thing once, in the order found.
    t.problems = out.filter((x, i) => out.indexOf(x) === i);
  }
  const problems = list.filter((t) => t.problems.length).length;
  return {
    teams: list, players: list.reduce((n, t) => n + t.players.length, 0), skipped: parsed.skipped,
    blocked: list.length ? null : 'No team lines found. A team starts at the left margin, its players are indented below it.',
    counts: { all: list.length, added: list.filter((t) => t.status === 'new').length, updates: list.filter((t) => t.status === 'update').length, problems, ready: list.length - problems },
  };
}

/** What Add sends to the main process for a plan. */
export const inputOf = (plan: TeamListPlan): AddTeamInput[] =>
  plan.teams.map((t) => ({ name: t.name, tag: t.tag, players: t.players.map((p) => ({ ign: p.ign, uid: p.uid, role: p.role })) }));
