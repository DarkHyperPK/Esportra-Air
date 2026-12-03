// Add from a list (2 Dec, approved mock "Add from a list"): paste text or drop a .txt file, see what Air read, add.
// One team per block: a team starts at the left margin, its players are indented or start with a dash. Nothing is
// saved until Add is pressed (src/shared/team-list.ts reads and checks, src/main/team-list.ts saves).
import { useMemo, useRef, useState } from 'react';
import type { Lobby, Snapshot } from '../../../shared/api.ts';
import { inputOf, parseTeamList, planTeamList, type AddTeamsResult } from '../../../shared/team-list.ts';
import { air } from '../../bridge.ts';
import type { Run } from '../../App.tsx';
import { EditorDrawer } from '../Editors.tsx';
import { TeamMark } from '../../screens/MatchWorkspace.tsx';

type Filter = 'all' | 'new' | 'updated' | 'problems';
const EXAMPLE = 'Night Owls (NWL)\n  Juno, 5198388545, IGL\n- Mira, 5198388611';

export function AddFromList({ s, run, eventId, lobby, close }: { s: Snapshot; run: Run; eventId?: string; lobby?: Lobby | null; close: () => void }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [help, setHelp] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [target, setTarget] = useState<string>(lobby ? `lobby:${lobby.id}` : 'none');
  const [result, setResult] = useState<AddTeamsResult | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const lobbies = eventId ? s.lobbies.filter((l) => l.eventId === eventId) : lobby ? [lobby] : [];
  const plan = useMemo(() => (text.trim() ? planTeamList(parseTeamList(text), s.library) : null), [text, s.library]);
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 1_000_000) { setNote('That file is too large for a list of teams and players.'); return; }
    setNote(''); setText(await f.text());
  };
  const shown = plan?.teams.filter((t) => filter === 'all' || (filter === 'new' && t.status === 'new') || (filter === 'updated' && t.status === 'update') || (filter === 'problems' && t.problems.length)) ?? [];
  const add = async () => {
    if (!plan || plan.blocked) return;
    await run(async () => { setResult(await air.teamListAdd({ teams: inputOf(plan), target: target.startsWith('lobby:') ? { kind: 'lobby', id: target.slice(6) } : { kind: 'none' } })); });
  };
  const chip = (id: Filter, label: string) => <button key={id} type="button" className="rb-chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>;
  return (
    <EditorDrawer
      title="Add from a list" close={close} className="wide"
      footer={result ? <><span /><button className="btn primary" onClick={close}>Done</button></> : <>
        <span className="muted t-sm">{plan && plan.counts.problems ? 'Problems are added with a warning.' : 'Nothing is saved until you press Add.'}</span>
        <span className="row-gap">
          {lobbies.length > 0 && <select className="cell" aria-label="After adding" value={target} onChange={(e) => setTarget(e.target.value)}><option value="none">Only save to Teams/Players</option>{lobbies.map((l) => <option key={l.id} value={`lobby:${l.id}`}>Also add to {l.title}</option>)}</select>}
          <button className="btn quiet" onClick={close}>Cancel</button>
          <button className="btn primary" disabled={!plan || !!plan.blocked} onClick={() => void add()}>{plan && !plan.blocked ? `Add ${plan.counts.all} team${plan.counts.all === 1 ? '' : 's'}` : 'Add'}</button>
        </span>
      </>}
    >
      {result ? (
        <section className="stack g-2" aria-live="polite">
          <h3 className="title-md">Added</h3>
          <p>{result.teams.created} new and {result.teams.updated} updated teams · {result.players.created} new and {result.players.updated} updated players{result.lobbies.length ? ` · in ${[...new Set(result.lobbies)].join(', ')}` : ''}.</p>
          {result.problems.length > 0 && <div className="notice" role="status"><span><b>Look at</b><br />{result.problems.slice(0, 8).map((p) => <span key={p}>{p}<br /></span>)}{result.problems.length > 8 ? `and ${result.problems.length - 8} more.` : ''}</span></div>}
          <div><button className="btn" onClick={() => { setResult(null); setText(''); }}>Add another list</button></div>
        </section>
      ) : (
        <div className="tl-cols">
          <section className="stack g-2" aria-label="Your list">
            <div className="row g-2">
              <span className="tl-help">
                <button type="button" className="btn quiet small" aria-expanded={help} aria-label="How to write the list" onClick={() => setHelp(!help)}>?</button>
                {help && <div className="tip" role="note"><b>One team per block.</b> A team starts at the left margin. Player lines are indented or start with a dash: name, UID, role. UID and role are optional.<pre>{EXAMPLE}</pre></div>}
              </span>
              <button className="btn small" onClick={() => file.current?.click()}>Choose a .txt file</button>
              <input ref={file} type="file" accept=".txt,text/plain" hidden aria-label="Choose a list file" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            <div className="pp-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]); }}>
              <textarea className="cell tl-text" aria-label="Paste the list here" placeholder={`Paste here, or drop a .txt file.\n\n${EXAMPLE}`} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoFocus />
            </div>
            {note && <div className="notice" role="status">{note}</div>}
          </section>
          <section className="stack g-2" aria-label="What Air read">
            {!plan && <p className="muted t-sm">Teams and players Air reads show here before anything is saved.</p>}
            {plan?.blocked && <div className="notice" role="status">{plan.blocked}</div>}
            {plan && !plan.blocked && (
              <>
                <div className="rb-chips" role="group" aria-label="Show">{chip('all', `All ${plan.counts.all}`)}{chip('new', `${plan.counts.added} new`)}{chip('updated', `${plan.counts.updates} updated`)}{chip('problems', `${plan.counts.problems} problem${plan.counts.problems === 1 ? '' : 's'}`)}</div>
                <div className="card body-pad">
                  {shown.map((t) => {
                    const lib = t.libraryId ? s.library.teams.find((x) => x.id === t.libraryId) : null;
                    return (
                      <div key={t.key} className="tl-row">
                        <div className="between"><span className="row g-2">{lib && <TeamMark s={s} team={lib} size={22} />}<b>{t.name}</b><span className="muted t-sm">· {t.players.length} player{t.players.length === 1 ? '' : 's'}</span></span><span className={`t-xs ${t.status === 'new' ? 'ok-text' : 'info-text'}`}>{t.status === 'new' ? 'New' : 'Updated'}</span></div>
                        {t.problems.length > 0 && <span className="warn-text">{t.problems.join(' · ')}</span>}
                      </div>
                    );
                  })}
                  {shown.length === 0 && <p className="muted t-sm">Nothing here.</p>}
                </div>
                <div className="row g-2 t-sm"><span className="ok-text">● {plan.counts.ready} ready</span>{plan.counts.problems > 0 && <span className="warn-text">● {plan.counts.problems} with problems</span>}</div>
                {plan.skipped.length > 0 && <div className="notice" role="status"><span>{plan.skipped.length} line{plan.skipped.length === 1 ? '' : 's'} left out: {plan.skipped.slice(0, 3).map((x) => `line ${x.line} (${x.reason})`).join(', ')}{plan.skipped.length > 3 ? '…' : ''}</span></div>}
              </>
            )}
          </section>
        </div>
      )}
    </EditorDrawer>
  );
}
