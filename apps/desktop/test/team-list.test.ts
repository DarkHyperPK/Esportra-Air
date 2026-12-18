import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/main/store.ts';
import { Lobbies } from '../src/main/br-lobbies.ts';
import { TeamListAdder } from '../src/main/team-list.ts';
import { SQUAD_SIZE, findLibraryPlayer, findLibraryTeam, inputOf, parseTeamList, planTeamList, roleOf, tagOf } from '../src/shared/team-list.ts';
import { cleanUid } from '../src/shared/uid.ts';
import type { LibPlayer, LibTeam } from '../src/shared/api.ts';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Quick team and Add from a list (2 Dec). All names are made up.
const empty = { teams: [] as LibTeam[], players: [] as LibPlayer[] };
const LIST = `Night Owls (NWL)
  Juno, 5198388545, IGL
  Mira, 5198388611
  Dax, 5198388727
  Riku, 5198388803, Sub
Crimson Five (CRF)
- Kairo, 5144120911, IGL
- Sol, 5144120985
- Pyro, 5144121077
- Nyx, 5144121140
Gold Rush (GLD)
  Midas, 5177702310
  Ingot, 5177702310
  Nugget
Pale Horse (PHS)
  Mortis, 5160031021, IGL
  Pestis, 5160031098`;

test('parser: team lines at the margin, indented or dashed player lines, optional UID and role', () => {
  const p = parseTeamList(LIST);
  assert.deepEqual(p.teams.map((t) => [t.name, t.tag, t.players.length]), [['Night Owls', 'NWL', 4], ['Crimson Five', 'CRF', 4], ['Gold Rush', 'GLD', 3], ['Pale Horse', 'PHS', 2]]);
  assert.deepEqual(p.teams[0]!.players.map((x) => [x.ign, x.uid, x.role]), [['Juno', '5198388545', 'IGL'], ['Mira', '5198388611', ''], ['Dax', '5198388727', ''], ['Riku', '5198388803', 'Sub']]);
  assert.deepEqual(p.teams[2]!.players[2], { line: 14, ign: 'Nugget', uid: '', role: '', problems: [] });
  assert.deepEqual(p.skipped, []);
});

test('parser: tabs, CRLF, BOM, blank lines, comments, a role in the UID place, and a team with no tag', () => {
  const p = parseTeamList('﻿Ash Syndicate\r\n\r\n\t# a note\r\n\tCairn\t5103614792\tcaptain\r\n  Karn, Sub\r\n');
  assert.equal(p.teams.length, 1);
  assert.equal(p.teams[0]!.tag, '');
  assert.deepEqual(p.teams[0]!.players.map((x) => [x.ign, x.uid, x.role]), [['Cairn', '5103614792', 'IGL'], ['Karn', '', 'Sub']]);
});

test('parser: lines it cannot place are left out and named; bad UIDs and roles become problems, not crashes', () => {
  const p = parseTeamList('  Orphan, 5103614792\n(NOX)\nNox (NX)\n  , 5103614792\n  Pip, 50A3, wizard\n  Qui, 5.03E+09');
  assert.deepEqual(p.skipped.map((x) => x.line), [1, 2, 4]);
  const [pip, qui] = p.teams[0]!.players;
  assert.match(pip!.problems.join(' '), /only digits/);
  assert.match(pip!.problems.join(' '), /wizard/);
  assert.match(qui!.problems.join(' '), /shortened/);
  assert.equal(pip!.role, '');
  assert.doesNotMatch(JSON.stringify(p), /[<>]/);
  assert.deepEqual(parseTeamList('Team <b>X</b>\n  <i>P</i>').teams.map((t) => [t.name, t.players[0]!.ign]), [['Team bX/b', 'iP/i']]);
  assert.deepEqual(parseTeamList('   \n\n'), { teams: [], skipped: [] });
});

test('planner: new, problems (under four, duplicate UID), and counts match the mock', () => {
  const plan = planTeamList(parseTeamList(LIST), empty);
  assert.deepEqual(plan.counts, { all: 4, added: 4, updates: 0, problems: 2, ready: 2 });
  assert.equal(plan.players, 13);
  const gold = plan.teams.find((t) => t.name === 'Gold Rush')!;
  assert.deepEqual(gold.problems, ['Duplicate UID 5177702310', `Under ${SQUAD_SIZE} players`]);
  assert.deepEqual(plan.teams.find((t) => t.name === 'Pale Horse')!.problems, [`Under ${SQUAD_SIZE} players`]);
  assert.deepEqual(plan.teams[0]!.problems, []);
});

test('planner: a saved team is an update, coaches are not counted, a UID another player owns and duplicate names are flagged', () => {
  const lib = {
    teams: [{ id: 't1', name: 'night owls', tag: 'NWL', color: '#fff', logo: '' }] as LibTeam[],
    players: [{ id: 'p1', name: 'Juno', realName: '', gameId: 'Juno', photo: '', role: '', teamId: 't1', uid: '5198388545' }, { id: 'p9', name: 'Other', realName: '', gameId: 'Other', photo: '', role: '', teamId: null, uid: '5100000001' }] as LibPlayer[],
  };
  const plan = planTeamList(parseTeamList('Night Owls\n  Juno, 5198388545\n  Mira\n  Dax\n  Riku\n  Coach C, , Coach\nNew Team (NEW)\n  A, 5100000001\n  A\n  B\n  C\n  D'), lib);
  const [owls, fresh] = plan.teams;
  assert.equal(owls!.status, 'update');
  assert.equal(owls!.libraryId, 't1');
  assert.equal(owls!.counted, 4, 'the coach is kept but not counted');
  assert.deepEqual(owls!.problems, []);
  assert.equal(fresh!.status, 'new');
  assert.ok(fresh!.problems.some((x) => /Duplicate name A \(twice in this team\)/.test(x)));
  assert.equal(plan.counts.updates, 1);
  // The same UID in the saved library under another player is only said when the listed player is a different person.
  const clash = planTeamList(parseTeamList('Night Owls\n  Mira, 5100000001\n  Dax\n  Riku\n  Pax'), lib);
  assert.ok(clash.teams[0]!.problems.some((x) => /already Other’s in Teams\/Players/.test(x)));
});

test('planner: a team listed twice is joined and said; no teams is blocked', () => {
  const plan = planTeamList(parseTeamList('Twin\n  A\n  B\nTWIN (TW)\n  C\n  D'), empty);
  assert.equal(plan.teams.length, 1);
  assert.equal(plan.teams[0]!.tag, 'TW');
  assert.equal(plan.teams[0]!.players.length, 4);
  assert.match(plan.teams[0]!.problems[0]!, /more than once/);
  assert.match(planTeamList(parseTeamList('  just players'), empty).blocked ?? '', /No team lines/);
});

test('helpers: roles, tags, library matching, UIDs', () => {
  assert.deepEqual(['IGL', 'captain', 'player', 'Substitute', 'Coach', ''].map(roleOf), ['IGL', 'IGL', 'Player', 'Sub', 'Coach', '']);
  assert.equal(roleOf('wizard'), null);
  assert.equal(tagOf('Night Owls'), 'NO');
  assert.equal(tagOf('Gold'), 'GOL');
  const lib = { teams: [{ id: 't', name: 'Gold Rush', tag: 'GLD', color: '', logo: '' }] as LibTeam[], players: [{ id: 'p', name: 'Midas', gameId: 'Midas', teamId: 't', uid: '5177702310' }] as LibPlayer[] };
  assert.equal(findLibraryTeam(lib, 'gold rush', '')?.id, 't');
  assert.equal(findLibraryTeam(lib, 'Other', 'gld')?.id, 't', 'by tag when the name is new');
  assert.equal(findLibraryPlayer(lib, null, { ign: 'Renamed', uid: '5177702310' })?.id, 'p', 'the UID identifies a saved player');
  assert.equal(findLibraryPlayer(lib, 't', { ign: 'midas', uid: '' })?.id, 'p');
  assert.deepEqual(cleanUid(' 5031945047 '), { uid: '5031945047', problem: null });
  assert.equal(cleanUid('5031945047.0').uid, '5031945047');
  assert.match(cleanUid('123').problem ?? '', /5 to 20 digits/);
});

function setup() {
  const store = new Store(join(mkdtempSync(join(tmpdir(), 'team-list-')), 'air.json'));
  store.data.events = [{ id: 'ev', name: 'Cup', stages: [], logo: '', logoLight: '', accent: '#ffb60e', talent: [], sponsors: [], tournamentId: null }];
  const lobbies = new Lobbies({ store, patch: async () => {}, live: () => false, log: () => {}, changed: () => {} });
  let changed = 0;
  const adder = new TeamListAdder({ store, libraryChanged: async () => { changed++; }, lobbies, game: () => 'pubgm', log: () => {} });
  return { store, lobbies, adder, changed: () => changed };
}

test('saving: teams and players land in the library, a second pass updates by UID, and the lobby takes the teams', async () => {
  const { store, adder, changed } = setup();
  const plan = planTeamList(parseTeamList(LIST), empty);
  const r1 = await adder.add({ teams: inputOf(plan) });
  assert.deepEqual([r1.teams, r1.players], [{ created: 4, updated: 0 }, { created: 13, updated: 0 }]);
  assert.equal(store.data.teams!.length, 4);
  assert.equal(changed(), 1);
  const juno = store.data.players!.find((p) => p.name === 'Juno')!;
  assert.deepEqual([juno.uid, juno.role, juno.gameId], ['5198388545', 'IGL', 'Juno']);
  // Same list again: nothing new. A renamed player with the same UID is the same player, and it is said.
  const r2 = await adder.add({ teams: [{ name: 'Night Owls', players: [{ ign: 'Juno2', uid: '5198388545', role: 'Player' }] }] });
  assert.deepEqual([r2.teams, r2.players], [{ created: 0, updated: 1 }, { created: 0, updated: 1 }]);
  assert.equal(store.data.players!.length, 13);
  assert.match(r2.problems.join(' '), /was already Juno/);
  assert.equal(store.data.players!.find((p) => p.uid === '5198388545')!.gameId, 'Juno2');
});

test('saving: a quick team with a logo, an unknown role dropped, a bad UID said, and a wrong logo refused', async () => {
  const { store, adder } = setup();
  const logo = '/air-assets/12345678-1234-1234-1234-123456789abc';
  const r = await adder.add({ teams: [{ name: 'Dusk Raiders', tag: 'dsk', logo, players: [{ ign: 'Zeno', uid: '5120943381', role: 'IGL' }, { ign: 'Gloam', uid: '12', role: 'Wizard' }, { ign: '' }] }] });
  assert.deepEqual([store.data.teams![0]!.tag, store.data.teams![0]!.logo], ['DSK', logo]);
  assert.equal(r.players.created, 2, 'the empty row is skipped');
  assert.equal(store.data.players!.find((p) => p.name === 'Gloam')!.role, '');
  assert.match(r.problems.join(' '), /Gloam: A UID is 5 to 20 digits/);
  await assert.rejects(adder.add({ teams: [{ name: 'X', logo: 'file:///etc/passwd', players: [] }] }), /logo/);
  await assert.rejects(adder.add({ teams: [] }), /nothing to add/);
  await assert.rejects(adder.add({ teams: [{ name: ' ', players: [] }] }), /no name/);
});

test('saving: the teams go into the chosen lobby once, and a lobby that cannot take them says why while the teams are kept', async () => {
  const { store, lobbies, adder } = setup();
  const l = await lobbies.create({ eventId: 'ev', game: 'pubgm', title: 'Group A', games: 2, maps: [] });
  const input = { teams: [{ name: 'A', players: [{ ign: 'a1' }] }, { name: 'B', players: [{ ign: 'b1' }] }], target: { kind: 'lobby' as const, id: l.id } };
  const r = await adder.add(input);
  assert.deepEqual(r.lobbies, ['Group A']);
  assert.equal(lobbies.find(l.id).teams.length, 2);
  await adder.add(input);
  assert.equal(lobbies.find(l.id).teams.length, 2, 'again adds nobody twice');
  const gone = await adder.add({ teams: [{ name: 'C', players: [] }], target: { kind: 'lobby', id: 'nope' } });
  assert.equal(gone.problems.length, 1);
  assert.ok(store.data.teams!.some((t) => t.name === 'C'));
});
