// OBS and vMix setup (3 Dec redesign, stage S4, approved mocks 11, 11b, 11c). One panel for both: Go live's sheet, the Show
// screen's Connect card, Live's Sources drawer and Start day all use `ObsSetup`; More › OBS and vMix is `ObsMore`.
// Air puts the Standard template (Live, Full screen, Break) into OBS for you, with your own game picture at the bottom of
// Live. It never streams or records, and switches a scene only when the producer turns on "Autopilot switches Air's scenes" (S6). In vMix it only renames and points browser inputs you add once.
import { useEffect, useState } from 'react';
import type { Snapshot } from '../../shared/api.ts';
import { CAPTURE_GROUPS, CAPTURE_GROUP_NAME } from '../../shared/obs-capture.ts';
import { STANDARD, STANDARD_KEYS } from '../../shared/scenes.ts';
import { VMIX_NOTE, type VmixPageStatus } from '../../shared/vmix.ts';
import type { TidyPlan } from '../../main/obs-tidy.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { useEscape } from './Dialogs.tsx';
import { Help } from './Help.tsx';
import { Switch } from './Editors.tsx';

type Mixer = 'obs' | 'vmix';
const KEY = 'air.mixer';
const readMixer = (): Mixer | null => { try { const v = localStorage.getItem(KEY); return v === 'vmix' || v === 'obs' ? v : null; } catch { return null; } };
const writeMixer = (m: Mixer) => { try { localStorage.setItem(KEY, m); } catch { /* a convenience only */ } };

function St({ kind, children }: { kind: 'ok' | 'warn' | 'off' | 'bad'; children: string }) {
  return <span className={`mx-st ${kind}`}><i className={`dot ${kind}`} />{children}</span>;
}

function Step({ n, title, chip, children }: { n: number; title: string; chip?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mx-step">
      <span className="n" aria-hidden="true">{n}</span>
      <b className="t">{title}</b>
      <div className="c">{chip}</div>
      {children && <div className="x">{children}</div>}
    </div>
  );
}

function CopyAddress({ url, label = 'Copy address' }: { url: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="btn small" title={url} onClick={() => void air.copy(url).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => setDone(false))}>{done ? 'Copied' : label}</button>;
}

// ── OBS ──

/** Connect OBS: one line while connected, the address, port and password while not. */
function ConnectObs({ s, run }: { s: Snapshot; run: Run }) {
  const connected = s.obs.state === 'connected';
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState(s.setup.obs.host);
  const [port, setPort] = useState(String(s.setup.obs.port));
  const [password, setPassword] = useState('');
  if (connected && !open) return <Step n={1} title="Connect OBS" chip={<><St kind="ok">Connected</St><button type="button" className="btn quiet small" onClick={() => setOpen(true)}>Change</button></>} />;
  return (
    <Step n={1} title="Connect OBS" chip={s.obs.state === 'connecting' ? <St kind="warn">Connecting</St> : <St kind={s.obs.state === 'error' ? 'bad' : 'off'}>{s.obs.state === 'error' ? 'Not reached' : 'Not connected'}</St>}>
      <form className="mx-form" onSubmit={(e) => { e.preventDefault(); void run(async () => { const snap = await air.connectObs({ host, port: Number(port), password }); setOpen(false); return snap; }); }}>
        <label><span>Address</span><input className="cell" aria-label="OBS address" value={host} onChange={(e) => setHost(e.target.value)} required /></label>
        <label><span>Port</span><input className="cell" aria-label="OBS port" type="number" value={port} onChange={(e) => setPort(e.target.value)} required /></label>
        <label><span>Password</span><input className="cell" aria-label="OBS password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" placeholder={connected ? 'Saved' : ''} /></label>
        <button type="submit" className="btn small primary">{connected ? 'Reconnect' : 'Connect'}</button>
        {connected && <button type="button" className="btn quiet small" onClick={() => setOpen(false)}>Cancel</button>}
      </form>
      {s.obs.error && !connected && <p className="mx-note bad" role="alert">{s.obs.error}</p>}
      {!connected && <p className="mx-note">OBS › Tools › WebSocket Server Settings.</p>}
    </Step>
  );
}

/** One dropdown, four plain groups: Game, Window, Display, Capture card or camera. */
export function CapturePicker({ s, run }: { s: Snapshot; run: Run }) {
  const { captures, capture } = s.obs;
  const connected = s.obs.state === 'connected';
  const gone = capture.state === 'gone' && capture.picked;
  return (
    <select className="cell mx-sel" aria-label="Game picture" disabled={!connected} value={gone ? '' : capture.picked ?? ''} onChange={(e) => void run(() => air.obsPickCapture(e.target.value || null))}>
      <option value="">{connected ? (captures.length ? 'Choose…' : 'No capture sources in OBS') : 'Connect OBS first'}</option>
      {CAPTURE_GROUPS.map((g) => {
        const list = captures.filter((c) => c.group === g);
        return list.length ? <optgroup key={g} label={CAPTURE_GROUP_NAME[g]}>{list.map((c) => <option key={c.name} value={c.name}>{CAPTURE_GROUP_NAME[g]} · {c.name}</option>)}</optgroup> : null;
      })}
    </select>
  );
}

/** Tiny drawings of what is in each scene (stand-ins, like the mock's stills). */
function Still({ k }: { k: 'live' | 'full' | 'break' }) {
  const r = (x: number, y: number, w: number, h: number, f: string, o = 1) => <rect key={`${x}${y}${w}${f}`} x={x} y={y} width={w} height={h} rx={1.5} fill={f} opacity={o} />;
  const art = k === 'live'
    ? [r(0, 0, 160, 90, '#1b2a3a', 0.9), r(52, 0, 24, 8, '#12161c'), r(84, 0, 24, 8, '#12161c'), r(2, 58, 24, 5, '#12161c'), r(2, 65, 24, 5, '#12161c'), r(134, 58, 24, 5, '#12161c'), r(134, 65, 24, 5, '#12161c'), r(62, 76, 36, 12, '#12161c')]
    : k === 'full'
      ? [r(0, 0, 160, 90, '#0e1218', 0.8), r(24, 34, 112, 22, '#10131a'), r(24, 34, 3, 22, '#4f9cf5'), r(133, 34, 3, 22, '#e0415a'), r(66, 40, 28, 3, '#fff', 0.8), r(58, 47, 44, 3, '#fff', 0.35)]
      : [r(0, 0, 160, 90, '#0e1218', 0.8), <circle key="c" cx={80} cy={40} r={19} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={3} />, r(60, 66, 40, 5, '#fff', 0.55)];
  return <span className="mx-still"><svg viewBox="0 0 160 90" preserveAspectRatio="none" aria-hidden="true">{art}</svg></span>;
}

const STILL = { live: 'live', fullscreen: 'full', break: 'break' } as const;

/** The three scenes, each with when you use it. */
export function SceneList() {
  return (
    <div className="mx-res">
      {STANDARD_KEYS.map((k) => (
        <div className="row" key={k}><Still k={STILL[k]} /><b>{STANDARD[k].name}</b><span>{STANDARD[k].use}</span></div>
      ))}
    </div>
  );
}

/** Autopilot switches Air's three scenes (off unless turned on for this show). Never a crew scene, never during your own Take. */
function SceneSwitch({ s, run }: { s: Snapshot; run: Run }) {
  const on = s.obs.sceneSwitch;
  return (
    <div className="mx-switch">
      <span className="sheet-ctl"><Switch on={on} label="Autopilot switches Air's scenes" onChange={(v) => void run(() => air.obsSceneSwitch(v))} /><b className="t-sm">Autopilot switches Air's scenes</b></span>
      <Help label="Autopilot switches Air's scenes">A full-screen graphic is only seen if OBS is on ESPORTRA · Full screen. With this on, autopilot cuts to it when the graphic goes up and back to ESPORTRA · Live after its hold; Starting soon and Break cut to ESPORTRA · Break. It touches only Air's three scenes, does nothing while OBS is on one of yours, and never acts on a graphic you take yourself. Air never streams or records.</Help>
      <p className="mx-foot">{on ? 'Autopilot cuts between Air’s three scenes. Your own scenes and your own Takes are left alone.' : 'You switch between the scenes in OBS. Turn this on to let autopilot do it for Air’s three.'}</p>
    </div>
  );
}

function ObsSteps({ s, run }: { s: Snapshot; run: Run }) {
  const connected = s.obs.state === 'connected';
  const ready = s.obs.scenes.filter((x) => x.inObs).length;
  const { capture, installError, missingSources } = s.obs;
  const pickLine = capture.state === 'none' && connected ? 'Pick your game capture' : capture.state === 'gone' ? `“${capture.picked}” is not in OBS any more. Pick it again.` : '';
  return (
    <>
      <div className="mx-steps">
        <ConnectObs s={s} run={run} />
        <Step n={2} title="Pick your game picture" chip={<CapturePicker s={s} run={run} />}>
          {pickLine && <p className="mx-note warn" role="status">{pickLine}</p>}
        </Step>
        <Step n={3} title="Set up OBS" chip={<><St kind={ready === 3 && missingSources.length === 0 ? 'ok' : 'off'}>{`${ready} ${ready === 1 ? 'scene' : 'scenes'} ready`}</St><button type="button" className={`btn small ${s.obs.installed ? '' : 'primary'}`} disabled={!connected} onClick={() => void run(() => air.installGraphics())}>Set up OBS</button></>}>
          {installError && <p className="mx-note bad" role="alert">{installError}</p>}
          {!installError && connected && ready === 3 && missingSources.length > 0 && <p className="mx-note warn" role="status">Changed in OBS since: {missingSources.join(', ').replace(/ESPORTRA · /g, '')}. Set up OBS puts it back.</p>}
        </Step>
      </div>
      <SceneList />
      <SceneSwitch s={s} run={run} />
      <p className="mx-foot">Prefer your own scenes? Copy each source from Rundown or Live › Sources.</p>
    </>
  );
}

// ── vMix ──

function VmixSteps({ s, run }: { s: Snapshot; run: Run }) {
  const v = s.vmix;
  const connected = v.state === 'connected';
  const [host, setHost] = useState('');
  const shown = host || v.host;
  const paired = v.pages.filter((p) => p.status === 'paired').length;
  const STATUS: Record<VmixPageStatus, string> = { paired: 'Paired', missing: 'Input missing', unpaired: 'Not paired', unknown: 'Not connected' };
  return (
    <>
      <div className="mx-steps">
        <Step n={1} title="Connect vMix" chip={connected ? <><St kind="ok">Connected</St><button type="button" className="btn quiet small" onClick={() => void run(() => air.vmixDisconnect())}>Disconnect</button></> : v.state === 'connecting' ? <St kind="warn">Connecting</St> : <St kind={v.state === 'error' ? 'bad' : 'off'}>{v.state === 'error' ? 'Not reached' : 'Not connected'}</St>}>
          {!connected && (
            <form className="mx-form one" onSubmit={(e) => { e.preventDefault(); void run(() => air.vmixConnect(shown)); }}>
              <label><span>vMix address</span><input className="cell" aria-label="vMix address" value={shown} onChange={(e) => setHost(e.target.value)} placeholder="127.0.0.1:8088" /></label>
              <button type="submit" className="btn small primary" disabled={!shown.trim()}>Connect</button>
            </form>
          )}
          {!connected && <p className="mx-note">vMix › Settings › Web. Port 8088 unless you changed it.</p>}
          {v.error && <p className="mx-note warn" role="status">{v.error}</p>}
          {v.warning && <p className="mx-note warn" role="status">{v.warning}</p>}
        </Step>
        <Step n={2} title={`Add ${v.pages.length || 4} browser inputs`}>
          {v.pages.length === 0 ? <p className="mx-note">Open a show first: the pages follow it.</p> : (
            <div className="mx-vlist two">
              {v.pages.map((p) => <div className="vrow" key={p.id}><span className="ell">{p.label}</span><CopyAddress url={p.url} /></div>)}
              <small>In vMix: Add Input › Web Browser.</small>
            </div>
          )}
        </Step>
        <Step n={3} title="Pair them" chip={v.pages.length ? <St kind={paired === v.pages.length ? 'ok' : 'off'}>{`${paired} paired`}</St> : undefined}>
          {v.pages.length > 0 && (
            <div className="mx-vlist two">
              {v.pages.map((p) => (
                <div className="vrow" key={p.id}>
                  <span className="ell">{p.label}</span>
                  {p.status === 'paired' ? <span className="row-gap"><St kind="ok">Paired</St><button type="button" className="btn quiet small" onClick={() => void run(() => air.vmixReload(p.id))}>Reload</button></span> : connected && v.inputs.length ? (
                    <select className="cell mx-sel small" aria-label={`vMix input for ${p.label}`} value={p.key ?? ''} onChange={(e) => void run(() => air.vmixPair(p.id, e.target.value || null))}>
                      <option value="">{STATUS[p.status]}</option>
                      {p.key && !v.inputs.some((i) => i.key === p.key) && <option value={p.key}>(deleted in vMix)</option>}
                      {v.inputs.map((i) => <option key={i.key} value={i.key}>{i.title || 'Input'} · {i.number}</option>)}
                    </select>
                  ) : <St kind={p.status === 'missing' ? 'bad' : 'off'}>{STATUS[p.status]}</St>}
                </div>
              ))}
            </div>
          )}
        </Step>
      </div>
      <p className="mx-foot">Air never cuts or switches anything in vMix.</p>
    </>
  );
}

/** The OBS or vMix setup, as one boxed panel with the other one a click away. `compact` drops the box (inside a drawer or a card). */
export function ObsSetup({ s, run, compact = false }: { s: Snapshot; run: Run; compact?: boolean }) {
  const [mixer, setMixer] = useState<Mixer>(() => readMixer() ?? (s.vmix.state !== 'off' && s.obs.state !== 'connected' ? 'vmix' : 'obs'));
  const pick = (m: Mixer) => { writeMixer(m); setMixer(m); };
  const obs = mixer === 'obs';
  const ready = obs ? s.obs.installed : s.vmix.state === 'connected' && s.vmix.pages.length > 0 && s.vmix.pages.every((p) => p.status === 'paired');
  return (
    <section className={`mx-panel ${compact ? 'compact' : ''}`} aria-label={obs ? 'OBS' : 'vMix'}>
      <div className="mx-head">
        <b>{obs ? 'OBS' : 'vMix'}</b>
        {ready ? <St kind="ok">Ready</St> : <St kind="off">Not set up</St>}
        <Help label={obs ? 'OBS' : 'vMix'}>{obs
          ? <>Live has your game, the HUD and the graphics over the game. Full screen has the intro, veto, results and standings. Break has Starting soon, the break page and the sponsor videos. Air builds them with a ESPORTRA · name and never touches your own scenes.</>
          : <>{VMIX_NOTE} A vMix on another PC needs Settings › Graphics › Let other PCs on this network load the graphics.</>}</Help>
        <span className="grow" />
        <button type="button" className="btn quiet small" onClick={() => pick(obs ? 'vmix' : 'obs')}>{obs ? 'Use vMix' : 'Use OBS'}</button>
      </div>
      <p className="mx-lead">{obs ? 'Air puts its graphics into OBS for you. You build nothing.' : 'Air gives you four pages. Add them to vMix once.'}</p>
      {obs ? <ObsSteps s={s} run={run} /> : <VmixSteps s={s} run={run} />}
    </section>
  );
}

// ── Tidy up ──

function TidyDialog({ close, run }: { close: () => void; run: Run }) {
  const ref = useEscape(close);
  const [plan, setPlan] = useState<TidyPlan | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState<TidyPlan | null>(null);
  useEffect(() => { void air.obsTidyPlan().then(setPlan, (e: Error) => setError(e.message)); }, []);
  const count = plan ? plan.scenes.length + plan.inputs.length : 0;
  const go = async () => {
    const ok = await run(async () => { setDone(await air.obsTidy()); return air.snapshot() as Promise<Snapshot>; });
    if (!ok) setError('Tidy up stopped. Nothing else was removed.');
  };
  const short = (n: string) => n.replace(/^(ESPORTRA|Esportra) · /, '');
  return (
    <div className="scrim center" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog sheet mx-tidy" role="dialog" aria-modal="true" aria-label="Tidy up old Air scenes" ref={ref}>
        <header className="sheet-head"><h2 className="title-lg">Tidy up old Air scenes</h2><span className="grow" /><button className="btn quiet small" onClick={close} aria-label="Close">✕</button></header>
        {error && <div className="notice bad t-sm" role="alert">{error}</div>}
        {!plan && !error && <p className="muted">Looking in OBS…</p>}
        {done && <p role="status"><b>Tidied.</b> Removed {done.scenes.length} {done.scenes.length === 1 ? 'scene' : 'scenes'} and {done.inputs.length} {done.inputs.length === 1 ? 'source' : 'sources'}.</p>}
        {plan && !done && (
          <>
            {count === 0 ? <p className="muted">Nothing old to remove.</p> : (
              <>
                <p className="muted t-sm">Earlier versions of Air added these. The three ESPORTRA scenes do not use them.</p>
                <ul className="mx-tidy-list">
                  {plan.scenes.map((n) => <li key={n}><span>{short(n)}</span><span className="faint">scene</span></li>)}
                  {plan.inputs.map((n) => <li key={n}><span>{short(n)}</span><span className="faint">source</span></li>)}
                </ul>
              </>
            )}
            {plan.kept.length > 0 && <div className="stack" style={{ gap: 4 }}><b className="t-sm">Kept</b>{plan.kept.map((k) => <p key={k.name} className="muted t-sm">{short(k.name)} · {k.why}</p>)}</div>}
            <p className="faint t-xs">Your own scenes and sources are never touched.</p>
            <div className="row-gap">
              <span className="grow" />
              <button className="btn quiet" onClick={close}>Cancel</button>
              <button className="btn primary" disabled={count === 0} onClick={() => void go()}>Remove {count}</button>
            </div>
          </>
        )}
        {done && <div className="row-gap"><span className="grow" /><button className="btn primary" onClick={close}>Done</button></div>}
      </div>
    </div>
  );
}

// ── More › OBS and vMix ──

const Diagram = ({ children }: { children: React.ReactNode }) => <div className="mx-diag">{children}</div>;

/** The quiet page: rebuild, tidy up, how the scenes look, and the vMix pages. */
export function ObsMore({ s, run }: { s: Snapshot; run: Run }) {
  const connected = s.obs.state === 'connected';
  const [tidy, setTidy] = useState(false);
  const old = s.obs.tidy.scenes.length + s.obs.tidy.inputs.length;
  const buffer = s.obs.replay.bufferActive;
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="mx-more">
        <div className="mrow">
          <div><b>Rebuild OBS scenes</b><small>Puts Air’s three scenes back.</small></div>
          <button type="button" className="btn small" disabled={!connected} onClick={() => void run(() => air.installGraphics())}>Rebuild</button>
        </div>
        <div className="mrow">
          <div><b>Tidy up old Air scenes {old > 0 && <span className="mx-count">{old}</span>}</b><small>Asks before it removes anything.</small></div>
          <button type="button" className="btn small quiet" disabled={!connected} onClick={() => setTidy(true)}>Tidy up</button>
        </div>
        <div className="mrow">
          <div><b>Replay buffer</b><small>{buffer === null ? 'Not set up in OBS.' : buffer ? 'Active. F3 on Live saves the last moments.' : 'Off. Start it in OBS; Air never starts it.'}</small></div>
          <St kind={buffer ? 'ok' : 'off'}>{buffer === null ? 'Not set up' : buffer ? 'Active' : 'Off'}</St>
        </div>
        <details className="mrow det">
          <summary><span className="chv">›</span><b>How the scenes look</b></summary>
          <div className="mx-looks">
            <div><h4>{STANDARD.live.name}</h4>
              <Diagram>
                <div className="ly cap" style={{ inset: 0, alignContent: 'end', paddingBottom: '8%' }}>Your game picture{s.obs.capture.picked ? ` · ${s.obs.capture.picked}` : ''}</div>
                <div className="ly hud" style={{ left: '35%', top: '4%', width: '30%', height: '10%' }}>Scorebug</div>
                <div className="ly hud" style={{ left: '3%', bottom: '5%', width: '19%', height: '34%' }}>Players</div>
                <div className="ly hud" style={{ right: '3%', bottom: '5%', width: '19%', height: '34%' }}>Players</div>
                <div className="ly over" style={{ right: '3%', top: '5%', width: '24%', height: '22%' }}>Over the game</div>
              </Diagram></div>
            <div><h4>{STANDARD.fullscreen.name}</h4><Diagram><div className="ly full" style={{ inset: '6%' }}>Full-screen graphics</div></Diagram></div>
            <div><h4>{STANDARD.break.name}</h4><Diagram><div className="ly full" style={{ left: '6%', top: '8%', right: '6%', height: '50%' }}>Starting soon · Break</div>{[0, 1, 2].map((i) => <div key={i} className="ly vid" style={{ left: `${6 + i * 30.6}%`, bottom: '8%', width: '28%', height: '24%' }}>Sponsor {i + 1}</div>)}</Diagram></div>
          </div>
        </details>
        <div className="mrow col">
          <div><b>Pages for vMix</b><small>Copy the address into a Web Browser input.</small></div>
          <div className="mx-vlist">
            {s.vmix.pages.length === 0 ? <small>Open a show first: the pages follow it.</small> : s.vmix.pages.map((p) => <div className="vrow" key={p.id}><span className="ell">{p.name}</span><CopyAddress url={p.url} /></div>)}
          </div>
        </div>
      </div>
      {tidy && <TidyDialog close={() => setTidy(false)} run={run} />}
    </div>
  );
}
