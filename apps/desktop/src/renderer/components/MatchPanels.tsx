// The panels of a Valorant match that the Show screen opens in place (3 Dec): each side's team and lineup, talent and
// sponsors for this match, and OBS. The 8 separate match steps and their workspace were retired for the Show screen.
import { riotLabel } from '../../shared/riot.ts';
import { useState } from 'react';
import type { LibTeam, Snapshot, Team } from '../../shared/api.ts';
import { ROLE_NAME, TIER_NAME, onAir } from '../../shared/model.ts';
import { air } from '../bridge.ts';
import type { PageProps } from '../App.tsx';
import type { EventView } from '../screens/EventsScreen.tsx';
import { ScenesScreen } from '../screens/ScenesScreen.tsx';
import { OutputsScreen } from '../screens/OutputsScreen.tsx';
import { ObsConnection } from '../screens/SettingsScreen.tsx';
import { PlayerEditor, Switch, cameraText } from './Editors.tsx';
import { LibPlayerEditor, LibTeamEditor } from './TeamEditors.tsx';
import { imageUrl } from './MatchEditors.tsx';
import { VmixPanel } from './VmixPanel.tsx';

/** A team's logo at its own shape, or its tag in its colour; never boxed. */
export function TeamMark({ s, team, size }: { s: Snapshot; team: Team; size: number }) {
  return team.logo
    ? <img className="team-mark" src={imageUrl(s, team.logo)} alt="" style={{ width: size, height: size }} />
    : <span className="team-tag" style={{ color: team.color, fontSize: Math.max(12, size * 0.38) }}>{team.tag}</span>;
}

/** A photo, or the first letter when there is none. */
export function Face({ s, photo, name, size }: { s: Snapshot; photo: string; name: string; size: number }) {
  return photo
    ? <img className="portrait" src={imageUrl(s, photo)} alt="" style={{ width: size, height: size }} />
    : <span className="portrait initials" style={{ width: size, height: size, fontSize: size * 0.42 }}>{name.slice(0, 1).toUpperCase() || '?'}</span>;
}

/** OBS for this match: the connection, the scenes Air adds, and the browser sources it serves. */
export function ObsStep(props: Pick<PageProps, 's' | 'run' | 'go'>) {
  const { s, run } = props;
  const page = { ...props, askCapture: () => {}, openFix: () => {}, openCasters: () => {}, openSignIn: () => {} } as PageProps;
  const connected = s.obs.state === 'connected';
  const [changing, setChanging] = useState(false);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="between">
        <div><h2 className="title-md">OBS</h2><p className="muted t-sm">Air adds its own scenes to OBS and reads which one is on air. You switch scenes yourself; Air never does.</p></div>
        <button className={`btn ${s.obs.installed ? '' : 'primary'}`} disabled={!connected} onClick={() => void run(() => air.installGraphics())}>{s.obs.installed ? 'Rebuild scenes' : 'Add all to OBS'}</button>
      </div>
      {connected && !changing
        ? <div className="li check-row"><i className="dot ok" aria-label="ok" /><span><b>Connected to OBS Studio {s.obs.version}</b><br /><span className="muted t-sm">{s.setup.obs.host}:{s.setup.obs.port} · scene collection {s.obs.collection ?? '—'}</span></span><button className="btn quiet small" onClick={() => setChanging(true)}>Change</button></div>
        : <ObsConnection s={s} run={run} />}
      {connected && <ScenesScreen {...page} embedded />}
      {connected && <><h3 className="title-sm">Browser sources</h3><OutputsScreen {...page} embedded /></>}
      <VmixPanel s={s} run={run} />
    </div>
  );
}

export function MatchTeams({ s, run, go }: Pick<PageProps, 's' | 'run' | 'go'>) {
  const m = s.match!;
  const [player, setPlayer] = useState<{ team: 0 | 1; index: number | null } | null>(null);
  const [teamEdit, setTeamEdit] = useState<LibTeam | 'new' | null>(null);
  const [newPlayer, setNewPlayer] = useState<string | null>(null);
  const { teams, players } = s.library;
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="between"><p className="muted t-sm">Pick each side’s team, then who plays. The first five start; up to two more are substitutes.{m.source ? ' Riot IDs come from players’ verified accounts on Esportra.' : ''}</p><span className="row-gap">{m.source && !m.finishedAt && <button className="btn quiet small" onClick={() => void run(() => air.esportraLineupRefresh())}>Refresh from Esportra</button>}<button className="btn quiet small" onClick={() => go('teams')}>Open Teams/Players</button></span></div>
      <div className="cols2">
        {([0, 1] as const).map((t) => {
          const teamId = m.teamIds?.[t] ?? null;
          const lib = teams.find((x) => x.id === teamId) ?? null;
          const lineup = m.players[t];
          const inLineup = new Set(lineup.map((p) => p.libraryId).filter(Boolean));
          const bench = lib ? players.filter((p) => p.teamId === lib.id && !inLineup.has(p.id)) : [];
          const ids = lineup.map((p) => p.libraryId).filter((x): x is string => !!x);
          return (
            <section key={t} className="stack" style={{ gap: 8 }} aria-label={`Side ${t ? 'B' : 'A'}`}>
              <div className="between">
                <span className="row-gap"><TeamMark s={s} team={m.teams[t]} size={30} />
                  <select className="cell" aria-label={`Team for side ${t ? 'B' : 'A'}`} value={teamId ?? ''} onChange={(e) => { if (e.target.value === '__new') setTeamEdit('new'); else if (e.target.value) void run(() => air.setMatchTeam(m.id, t, e.target.value)); }}>
                    {!teamId && <option value="">{m.teams[t].name} (not saved)</option>}
                    {teams.map((x) => <option key={x.id} value={x.id} disabled={x.id === m.teamIds?.[1 - t]}>{x.name}</option>)}
                    <option value="__new">Add a new team…</option>
                  </select>
                </span>
                {lib && <button className="btn quiet small" onClick={() => setTeamEdit(lib)}>Logo and colour</button>}
              </div>
              <div className="lst">
                {lineup.map((p, i) => (
                  <div key={p.id} className="li lineup-pick">
                    <Face s={s} photo={p.photo} name={p.name} size={36} />
                    <button className="ev-match-open" onClick={() => setPlayer({ team: t, index: i })} aria-label={`Edit ${p.name}`}><span><b>{p.name}</b><br /><span className="mono faint t-xs">{riotLabel(p)}</span></span></button>
                    <span className={`tag-pill ${i < 5 ? 'on' : ''}`}>{i < 5 ? 'Starter' : 'Sub'}</span>
                    {lib && p.libraryId ? <button className="btn quiet small" onClick={() => void run(() => air.setStarters(m.id, t, ids.filter((x) => x !== p.libraryId)))}>Leave out</button> : <span />}
                  </div>
                ))}
                {lineup.length === 0 && <p className="muted li">Nobody plays yet.</p>}
              </div>
              {lib && (
                <>
                  <h3 className="title-sm" style={{ marginTop: 6 }}>Also in {lib.name}</h3>
                  <div className="lst">
                    {bench.map((p) => (
                      <div key={p.id} className="li lineup-pick">
                        <Face s={s} photo={p.photo} name={p.name} size={36} />
                        <span><b>{p.name}</b><br /><span className="mono faint t-xs">{riotLabel(p)}</span></span>
                        <span />
                        <button className="btn small" disabled={ids.length >= 7} onClick={() => void run(() => air.setStarters(m.id, t, [...ids, p.id]))}>Add to lineup</button>
                      </div>
                    ))}
                    <button className="li add-row" onClick={() => setNewPlayer(lib.id)}>+ New player for {lib.name}</button>
                  </div>
                </>
              )}
            </section>
          );
        })}
      </div>
      {player && <PlayerEditor s={s} run={run} team={player.team} index={player.index} close={() => setPlayer(null)} />}
      {teamEdit && <LibTeamEditor s={s} run={run} team={teamEdit === 'new' ? null : teamEdit} close={() => setTeamEdit(null)} />}
      {newPlayer && <LibPlayerEditor s={s} run={run} player={null} teamId={newPlayer} close={() => setNewPlayer(null)} />}
    </div>
  );
}

export function MatchTalent({ s, run, openEvent }: Pick<PageProps, 's' | 'run'> & { openEvent: (tab: EventView['tab']) => void }) {
  const m = s.match!;
  const event = s.event;
  const [stage, setStage] = useState(m.stage);
  const first = onAir(m, event).talent[0];
  const toggle = (list: string[], id: string, on: boolean) => (on ? list.filter((x) => x !== id) : [...list, id]);
  if (!event) return <p className="muted">This match has no event. Create one in Event.</p>;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <form className="row-gap" style={{ alignItems: 'flex-end', maxWidth: 520 }} onSubmit={(e) => { e.preventDefault(); void run(() => air.updateMatch(m.id, { stage })); }}>
        <label className="field" style={{ flex: 1 }}><span>Stage on air</span><input value={stage} onChange={(e) => setStage(e.target.value)} maxLength={40} list="event-stages" placeholder="e.g. Playoffs" /></label>
        <datalist id="event-stages">{event.stages.map((x) => <option key={x} value={x} />)}</datalist>
        <button className="btn" disabled={stage === m.stage}>Save stage</button>
      </form>
      <div className="cols2">
        <section className="stack" style={{ gap: 8 }}>
          <div className="between"><h2 className="title-sm">On air for this match</h2><button className="btn quiet small" onClick={() => openEvent('talent')}>Edit in the event</button></div>
          <div className="lst">
            {event.talent.length === 0 && <p className="muted li">Nobody in {event.name} yet.</p>}
            {event.talent.map((t) => {
              const on = !m.talentOff.includes(t.id);
              return (
                <div className="li talent-row" key={t.id}>
                  <Face s={s} photo={t.photo} name={t.name} size={40} />
                  <span><b>{t.name}</b><br /><span className="muted t-sm">{ROLE_NAME[t.role]}</span></span>
                  <span className="faint t-xs">{cameraText(t).text}</span>
                  <Switch on={on} label={`${t.name} on air for this match`} onChange={() => void run(() => air.updateMatch(m.id, { talentOff: toggle(m.talentOff, t.id, !on) }))} />
                </div>
              );
            })}
          </div>
          {first && (
            <div className="stack" style={{ gap: 8, marginTop: 10 }}>
              <h3 className="faint t-xs">How they appear</h3>
              <div className="fr-l3">{first.photo ? <img className="ph" src={imageUrl(s, first.photo)} alt="" style={{ objectFit: 'cover' }} /> : <span className="ph" />}<span><b>{first.name}</b><small>{ROLE_NAME[first.role].toUpperCase()}{first.handle ? ` · ${first.handle.toUpperCase()}` : ''}</small></span></div>
            </div>
          )}
        </section>
        <section className="stack" style={{ gap: 8 }}>
          <div className="between"><h2 className="title-sm">Sponsors for this match</h2><button className="btn quiet small" onClick={() => openEvent('talent')}>Edit in the event</button></div>
          <div className="lst">
            {event.sponsors.length === 0 && <p className="muted li">No sponsors in {event.name} yet.</p>}
            {event.sponsors.map((x) => {
              const on = !m.sponsorsOff.includes(x.id);
              return (
                <div className="li sponsor-match-row" key={x.id}>
                  {x.logo ? <img className="spon-logo" src={imageUrl(s, x.logo)} alt="" /> : <b className="spon-name">{x.name}</b>}
                  <span className="muted t-sm">{TIER_NAME[x.tier]}{x.read ? ` · “${x.read}”` : ''}</span>
                  <Switch on={on} label={`${x.name} on for this match`} onChange={() => void run(() => air.updateMatch(m.id, { sponsorsOff: toggle(m.sponsorsOff, x.id, !on) }))} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

