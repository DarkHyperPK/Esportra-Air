// Go live (3 Dec redesign, mocks 06, 06b, 06c): one sheet for both games, opened from the top bar's Go live button or the
// Show screen's fourth card. Game data (only with the consent switch: nothing is ever started by itself), the scenes in
// OBS (optional), the first match armed, autopilot; then Start show. Once the show is on air the same sheet says so and
// opens Live. It never streams, records or switches a scene.
import { useEffect, useState } from 'react';
import type { Snapshot } from '../../shared/api.ts';
import { firstToArm, isOnAir, sheetOf, subjectOf } from '../../shared/show-status.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { useEscape } from './Dialogs.tsx';
import { Switch } from './Editors.tsx';
import { ObsSetup } from './ObsSetup.tsx';

const KEY = 'air.onair.since';

const read = (): number | null => { try { const v = Number(localStorage.getItem(KEY)); return v > 0 ? v : null; } catch { return null; } };
const write = (v: number | null) => { try { if (v) localStorage.setItem(KEY, String(v)); else localStorage.removeItem(KEY); } catch { /* the clock is a convenience */ } };

/** Time since Start show was pressed on this PC ("00:42:10"), or '' when it is not known. */
export function useOnAirClock(s: Snapshot): { since: number | null; text: string } {
  const on = isOnAir(s);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!on) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [on]);
  const since = on ? read() : null;
  if (!on && read()) write(null);
  if (!since) return { since: null, text: '' };
  const sec = Math.max(0, Math.floor((now - since) / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  return { since, text: `${two(Math.floor(sec / 3600))}:${two(Math.floor(sec / 60) % 60)}:${two(sec % 60)}` };
}

function Tick({ done }: { done: boolean }) {
  return <span className={`sheet-tick ${done ? 'done' : ''}`} aria-label={done ? 'Done' : 'Not yet'}>{done ? '✓' : ''}</span>;
}

export function GoLiveSheet({ s, run, close, openLive, openCard }: { s: Snapshot; run: Run; close: () => void; openLive: () => void; openCard: (card: 'teams' | 'connect') => void }) {
  const ref = useEscape(close);
  const sub = subjectOf(s);
  const onAir = isOnAir(s);
  // Nothing is on until the producer says so: consent starts off, and so does autopilot for a match.
  const [allow, setAllow] = useState(false);
  const [autopilot, setAutopilot] = useState(sub?.lobby ? sub.lobby.show?.autopilot ?? true : false);
  const [host, setHost] = useState(s.pcob.host);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const clock = useOnAirClock(s);
  const sheet = sheetOf(s, { allow, autopilot, host });
  const game = s.game?.name ?? '';

  const start = async () => {
    if (!sub) return;
    setBusy(true);
    const ok = await run(async () => {
      // The scenes in OBS are set up in the OBS row above (Start show never builds or changes them).
      if (sub.lobby) {
        // 1. Game data, only with the switch on (the observer PC's address stays on this network).
        if (allow && s.pcob.state === 'off') await air.pcobConnect(host, true);
        await air.lobbyShow(sub.lobby.id, { autopilot });
        // 2. The first match: arming selects the lobby, and the feed writes into the armed match only.
        const first = firstToArm(sub.lobby);
        if (first && !first.armed) await air.lobbyArm(sub.lobby.id, first.game.id!);
        else await air.lobbySelect(sub.lobby.id);
      } else {
        if (allow && s.feed.state === 'off') await air.startCapture({ consent: true });
        if (s.control !== 'companion') await (autopilot ? air.autopilotStart() : air.autopilotStop());
      }
      write(Date.now());
      return air.snapshot() as Promise<Snapshot>;
    });
    setBusy(false);
    if (ok) setSure(false);
  };
  const stop = async () => {
    await run(async () => {
      write(null);
      if (sub?.lobby) return air.pcobDisconnect();
      await air.autopilotStop();
      return air.stopCapture();
    });
    setSure(false);
  };

  const row = (id: string) => sheet.rows.find((r) => r.id === id);
  return (
    <div className="scrim center" onClick={(e) => e.target === e.currentTarget && !busy && close()}>
      <div className="dialog golive sheet" role="dialog" aria-modal="true" aria-label="Go live" ref={ref}>
        <header className="sheet-head">
          <h2 className="title-lg">Go live</h2>
          {game && <span className={`game-chip ${s.game?.id ?? ''}`}>{game}</span>}
          <span className="grow" />
          <button className="btn quiet small" onClick={close} aria-label="Close">✕</button>
        </header>
        {!sub && <p className="muted">Open a show first, then press Go live.</p>}
        {sub && onAir && (
          <div className="stack" style={{ gap: 14 }}>
            <div className="sheet-air" role="status"><i className="dot bad" /> <b>On air</b>{clock.since && <span className="mono"> since {new Date(clock.since).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {clock.text}</span>}</div>
            <p className="muted t-sm">{sub.lobby ? `Game data ${s.pcob.state === 'live' ? 'reading' : 'connected'}` : `Game data ${s.feed.state === 'live' ? 'reading' : 'waiting for the game'}`}{s.obs.installed ? ' · OBS scenes ready' : ''}{sub.lobby && firstToArm(sub.lobby)?.armed ? ` · Match ${firstToArm(sub.lobby)!.game.n} armed` : ''}</p>
            <div className="row-gap">
              <button className="btn primary" onClick={openLive}>Open Live</button>
              <span className="grow" />
              {sure
                ? <span className="row-gap confirm"><span className="t-sm">Stop game data?</span><button className="btn small danger-solid" onClick={() => void stop()}>Stop show</button><button className="btn quiet small" onClick={() => setSure(false)}>Keep going</button></span>
                : <button className="btn danger" onClick={() => setSure(true)}>Stop show</button>}
            </div>
            <p className="faint t-xs center">Air never streams or records. It switches scenes only if you turn that on (OBS). Your stream stays in OBS.</p>
          </div>
        )}
        {sub && !onAir && (
          <>
            <div className="sheet-body">
            {sheet.blockerItems.length > 0 && (
              <div className="notice warn t-sm sheet-blockers" role="status">
                <b>Before you can start</b>
                <ul>{sheet.blockerItems.map((b) => <li key={b.text}><button type="button" className="link" onClick={() => openCard(b.card)}>{b.text}</button></li>)}</ul>
              </div>
            )}
            <div className="sheet-rows">
              <div className="sheet-row">
                <Tick done={row('data')?.done ?? false} />
                <span className="sheet-main"><b>Game data</b><span className="muted t-sm">{row('data')?.detail}</span>
                  {sub.lobby && s.pcob.state === 'off' && <input className="cell mono" aria-label="Observer PC address" value={host} onChange={(e) => setHost(e.target.value)} spellCheck={false} placeholder="192.168.1.20:10086" />}
                </span>
                <span className="sheet-ctl"><span className="t-sm muted">Allow</span><Switch on={allow} label="Allow game data" onChange={setAllow} /></span>
              </div>
              <ObsSetup s={s} run={run} />
              <div className="sheet-row">
                <Tick done={row('first')?.done ?? false} />
                <span className="sheet-main"><b>First match</b><span className="muted t-sm">{row('first')?.detail}</span></span>
                <span className="sheet-ctl"><span className={`t-sm ${row('first')?.done ? 'ok-text' : 'muted'}`}>{sub.lobby ? (firstToArm(sub.lobby)?.armed ? 'Armed' : 'Arms on start') : 'Selected'}</span></span>
              </div>
              {row('autopilot') && (
                <div className="sheet-row">
                  <Tick done />
                  <span className="sheet-main"><b>Autopilot</b> <span className="faint t-xs">Optional</span><span className="muted t-sm">{row('autopilot')!.detail}</span></span>
                  <span className="sheet-ctl"><Switch on={autopilot} label="Autopilot" disabled={!!s.autopilotBlock && !sub.lobby} onChange={setAutopilot} /></span>
                </div>
              )}
            </div>
            </div>
            <footer className="sheet-foot">
              <button className="btn live big sheet-start" disabled={busy || !sheet.canStart} onClick={() => void start()}>{busy ? 'Starting…' : 'Start show'}</button>
              <p className="faint t-xs center">Air never streams or records.</p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
