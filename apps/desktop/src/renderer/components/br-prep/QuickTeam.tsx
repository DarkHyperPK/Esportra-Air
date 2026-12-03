// Quick team (2 Dec, approved mock "Quick team"): one drawer for a team and its players. Tab moves to the next field,
// Enter saves. Saving goes through the same path as Add from a list (src/main/team-list.ts): a saved team is updated.
import { useMemo, useState } from 'react';
import type { Lobby, Snapshot } from '../../../shared/api.ts';
import { gameOf, playerRoles } from '../../../shared/games.ts';
import { cleanUid } from '../../../shared/uid.ts';
import { planTeamList, type AddTeamsResult, type ListTeam } from '../../../shared/team-list.ts';
import { air } from '../../bridge.ts';
import type { Run } from '../../App.tsx';
import { EditorDrawer } from '../Editors.tsx';
import { ImagePick } from '../MatchEditors.tsx';

const ROWS = 5;
interface Row { ign: string; uid: string; role: string }

export function QuickTeam({ s, run, lobby, close }: { s: Snapshot; run: Run; lobby?: Lobby | null; close: () => void }) {
  const roles = playerRoles(s.setup.game);
  const first = (i: number) => (i === 0 && roles.includes('IGL') ? 'IGL' : i === ROWS - 1 && roles.includes('Sub') ? 'Sub' : roles.includes('Player') ? 'Player' : roles[0] ?? '');
  const blank = (): Row[] => Array.from({ length: ROWS }, (_, i) => ({ ign: '', uid: '', role: first(i) }));
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [logo, setLogo] = useState('');
  const [rows, setRows] = useState<Row[]>(blank);
  const [toLobby, setToLobby] = useState(!!lobby);
  const [done, setDone] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  // The same checks as Add from a list, shown before saving.
  const plan = useMemo(() => {
    if (!name.trim()) return null;
    const players = rows.filter((r) => r.ign.trim()).map((r, i) => { const { uid, problem } = cleanUid(r.uid); return { line: i + 2, ign: r.ign.trim(), uid, role: r.role, problems: problem ? [problem] : [] }; });
    const team: ListTeam = { line: 1, name: name.trim(), tag: tag.trim(), players };
    return planTeamList({ teams: [team], skipped: [] }, s.library);
  }, [name, tag, rows, s.library]);
  const warn = plan?.teams[0]?.problems ?? [];
  const save = async (again: boolean) => {
    if (!name.trim()) return;
    const players = rows.filter((r) => r.ign.trim()).map((r) => ({ ign: r.ign.trim(), uid: r.uid.trim(), role: r.role }));
    let result: AddTeamsResult | null = null;
    const ok = await run(async () => { result = await air.teamListAdd({ teams: [{ name: name.trim(), tag: tag.trim(), logo, players }], target: toLobby && lobby ? { kind: 'lobby', id: lobby.id } : { kind: 'none' } }); });
    if (!ok || !result) return;
    const r: AddTeamsResult = result;
    setProblems(r.problems);
    if (again) { setDone(`${name.trim()} saved.`); setName(''); setTag(''); setLogo(''); setRows(blank()); return; }
    if (!r.problems.length) close(); else setDone(`${name.trim()} saved.`);
  };
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void save(false); } };
  const uidShown = gameOf(s.setup.game)?.shape === 'lobby';
  return (
    <EditorDrawer
      title="Quick team" close={close}
      footer={<>
        <span className="faint t-xs"><kbd>Tab</kbd> next · <kbd>Enter</kbd> save</span>
        <span className="row-gap">
          <button className="btn quiet" onClick={close}>{problems.length ? 'Close' : 'Cancel'}</button>
          <button className="btn" disabled={!name.trim()} onClick={() => void save(true)}>Save and add another</button>
          <button className="btn primary" disabled={!name.trim()} onClick={() => void save(false)}>Save team</button>
        </span>
      </>}
    >
      <div onKeyDown={enter} className="stack" style={{ gap: 16 }}>
        <div className="qt-head">
          <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus aria-label="Team name" /></label>
          <label className="field"><span>Tag</span><input className="mono" value={tag} onChange={(e) => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))} placeholder="Auto" aria-label="Tag" /></label>
          <ImagePick s={s} value={logo} size={64} label={`logo of ${name || 'this team'}`} onChange={setLogo} fallback="Logo drop" />
        </div>
        <div className="qt-rows" role="group" aria-label="Players">
          <span /><small className="cap">Player</small><small className="cap">{uidShown ? 'UID' : 'In-game ID'}</small><small className="cap">Role</small>
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'contents' }}>
              <span className="n">{i + 1}</span>
              <input className="cell" aria-label={`Player ${i + 1} name`} placeholder="Name" value={r.ign} maxLength={32} onChange={(e) => set(i, { ign: e.target.value })} />
              <input className="cell mono" aria-label={`Player ${i + 1} UID`} placeholder="UID" inputMode="numeric" value={r.uid} onChange={(e) => set(i, { uid: e.target.value.replace(/[^\d]/g, '').slice(0, 20) })} spellCheck={false} />
              <select className="cell" aria-label={`Player ${i + 1} role`} value={r.role} onChange={(e) => set(i, { role: e.target.value })}>{roles.map((x) => <option key={x}>{x}</option>)}</select>
            </div>
          ))}
        </div>
        {lobby && <label className="row g-1 t-sm"><input type="checkbox" checked={toLobby} onChange={(e) => setToLobby(e.target.checked)} /> Also add to {lobby.title}</label>}
        {warn.length > 0 && <div className="notice" role="status"><span>{warn.map((w) => <span key={w}>{w}<br /></span>)}<span className="faint t-xs">It can be saved anyway.</span></span></div>}
        {done && <div className="notice" role="status" aria-live="polite"><span><b>{done}</b>{problems.map((p) => <span key={p}><br />{p}</span>)}</span></div>}
      </div>
    </EditorDrawer>
  );
}
