import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Page, Snapshot } from '../shared/api.ts';
import { air } from './bridge.ts';
import { PAGE_NAME, Rail, TopBar, railOf } from './components/Chrome.tsx';
import { CommandPalette, ShortcutsDialog, Toasts, type PaletteActions, type Toast } from './components/Global.tsx';
import { LOGO } from './components/ui.tsx';
import { ConsentDialog, Drawer, SignInDialog, StatusDrawer, type StatusId } from './components/Dialogs.tsx';
import { FixData } from './components/FixData.tsx';
import { ConsoleScreen } from './screens/ConsoleScreen.tsx';
import { LobbyLive } from './components/LobbyLive.tsx';
import { SettingsScreen } from './screens/SettingsScreen.tsx';
import { GraphicsScreen } from './screens/LibraryScreen.tsx';
import { TemplateEditor, type EditorStart } from './components/TemplateEditor.tsx';
import { EventsScreen, type EventView } from './screens/EventsScreen.tsx';
import { isOnAir, subjectOf } from '../shared/show-status.ts';
import { NewShowDialog } from './components/NewShow.tsx';
import { GoLiveSheet } from './components/GoLive.tsx';
import type { ShowCommand, ShowPanel } from './screens/ShowScreen.tsx';
import type { EsportraMatch } from '../shared/esportra.ts';
import { HelpScreen } from './screens/HelpScreen.tsx';
import { TeamsScreen } from './screens/TeamsScreen.tsx';
import { CaptureOnlyScreen } from './components/Join.tsx';
import { FirstRun } from './components/FirstRun.tsx';
import { RecoveredNotice } from './components/EventFileUi.tsx';

export type Run = (action: () => Promise<Snapshot | void>) => Promise<boolean>;


export interface PageProps {
  s: Snapshot;
  run: Run;
  go: (page: Page) => void;
  askCapture: () => void;
  openFix: () => void;
  openCasters: () => void;
  openSignIn: () => void;
}

export function App() {
  const [s, setLatest] = useState<Snapshot | null>(null);
  // A call's reply can arrive after a newer snapshot from the stream: keep whichever is newer.
  const setSnapshot = useCallback((next: Snapshot) => setLatest((cur) => (cur && cur.seq !== undefined && next.seq !== undefined && next.seq < cur.seq ? cur : next)), []);
  const [page, setPage] = useState<Page>('event');
  // Which event is open on Events (none: the list of events).
  const [eventView, setEventView] = useState<EventView>({ id: null, tab: 'matches' });
  // Until the producer chooses Run manually, Console opens the readiness check.
  const [started, setStarted] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [command, setCommand] = useState<ShowCommand>(null);
  const [newShowOpen, setNewShowOpen] = useState(false);
  const [goLiveOpen, setGoLiveOpen] = useState(false);
  // Back (top bar, Alt ←, the mouse's back button): where you were before, by page, event and match.
  type Nav = { page: Page; event: string | null; tab: EventView['tab'] };
  const here: Nav = { page, event: eventView.id, tab: eventView.tab };
  const trail = useRef<Nav[]>([]);
  const last = useRef<Nav>(here);
  const goingBack = useRef(false);
  const [, setDepth] = useState(0);
  useEffect(() => {
    const prev = last.current;
    const moved = prev.page !== page || prev.event !== eventView.id;
    last.current = here;
    if (!moved) return;
    if (goingBack.current) { goingBack.current = false; return; }
    trail.current = [...trail.current, prev].slice(-30);
    setDepth(trail.current.length);
  }, [page, eventView.id, eventView.tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const goBack = useCallback(() => {
    const to = trail.current.at(-1);
    if (!to) return;
    trail.current = trail.current.slice(0, -1);
    setDepth(trail.current.length);
    goingBack.current = true;
    setPage(to.page);
    setEventView({ id: to.event, tab: to.tab });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); goBack(); } };
    const onMouse = (e: MouseEvent) => { if (e.button === 3) { e.preventDefault(); goBack(); } };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mouseup', onMouse);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mouseup', onMouse); };
  }, [goBack]);
  const pageRef = useRef(page);
  pageRef.current = page;
  const sRef = useRef<Snapshot | null>(null);
  sRef.current = s;
  // A Show screen panel opens in place (old links to OBS, devices, rehearse, talent, the rundown land here).
  const openPanel = useCallback((panel: ShowPanel, screen?: string) => {
    const ev = subjectOf(sRef.current as Snapshot)?.event?.id ?? null;
    setPage('event');
    setEventView((v) => ({ id: v.id ?? ev, tab: 'matches' }));
    setCommand({ panel, n: Date.now(), screen });
  }, []);
  const [status, setStatus] = useState<StatusId | null>(null);
  const [consent, setConsent] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [fix, setFix] = useState(false);
  // Graphics › Templates editor, opened from Graphics or a Rundown row (openTemplateEditor).
  const [tplEdit, setTplEdit] = useState<EditorStart | null>(null);
  useEffect(() => {
    const on = (e: Event) => setTplEdit((e as CustomEvent<EditorStart>).detail);
    window.addEventListener('air:edit-template', on);
    return () => window.removeEventListener('air:edit-template', on);
  }, []);
  // Graphics › Rehearse this: the match's Rehearse step, playing that screen.
  useEffect(() => {
    const on = (e: Event) => openPanel('rehearse', (e as CustomEvent<string>).detail);
    window.addEventListener('air:rehearse', on);
    return () => window.removeEventListener('air:rehearse', on);
  }, []);

  useEffect(() => {
    void air.snapshot().then((snap) => snap && setSnapshot(snap as Snapshot));
    return air.onSnapshot(setSnapshot);
  }, []);

  const toast = useCallback((t: Omit<Toast, 'id'>) => setToasts((list) => [...list.filter((x) => x.text !== t.text), { ...t, id: Date.now() + Math.random() }].slice(-3)), []);
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const run: Run = useCallback(async (action) => {
    try {
      const result = await action();
      if (result) setSnapshot(result);
      return true;
    } catch (e) {
      toast({ kind: 'error', title: 'Not done', text: (e as Error).message });
      return false;
    }
  }, [toast]);

  // Ctrl+K anywhere opens search; ? opens keyboard help when not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(el?.tagName ?? '');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      } else if (e.key === '?' && !typing && !palette) {
        e.preventDefault();
        setHelp((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [palette]);

  // OBS and devices are panels of the Show screen now; old links open that panel. Old page ids map to the new places.
  const go = useCallback((next: Page) => {
    setStatus(null);
    if (next === 'event') setEventView({ id: null, tab: 'matches' });
    if (next === 'scenes' || next === 'outputs' || next === 'capture') return openPanel(next === 'capture' ? 'devices' : 'obs');
    if (next === 'ready') return openPanel('teams');
    setPage(next);
  }, [openPanel]);

  const actions: PaletteActions = useMemo(() => ({
    go: (p) => go(p),
    command: (name) => {
      if (name === 'new-match') { setPage('event'); setNewShowOpen(true); return; }
      openPanel(name === 'rehearse' ? 'rehearse' : name === 'teams' ? 'teams' : name === 'talent' ? 'talent' : 'rundown');
    },
    askCapture: () => setConsent(true), openFix: () => setFix(true), openCasters: () => openPanel('talent'), openSignIn: () => setSignIn(true), help: () => setHelp(true),
  }), [go, openPanel]);

  if (!s) return <div className="win"><TopBar s={null} /><div className="splash" role="status"><div>{LOGO}<span>Starting Esportra Air…</span></div></div></div>;

  if (s.mode === 'capture') {
    return (
      <div className="win">
        <TopBar s={s} />
        <div className="body"><div className="main"><main className="page"><CaptureOnlyScreen s={s} run={run} askCapture={() => setConsent(true)} /></main></div></div>
        {consent && <ConsentDialog close={() => setConsent(false)} accept={async () => { setConsent(false); await run(() => air.startCapture({ consent: true })); }} />}
        <Toasts list={toasts} dismiss={dismiss} />
      </div>
    );
  }

  if (!s.onboarding.done) {
    return (
      <>
        <FirstRun s={s} run={run} />
        <Toasts list={toasts} dismiss={dismiss} />
      </>
    );
  }

  const props: PageProps = { s, run, go, askCapture: () => setConsent(true), openFix: () => setFix(true), openCasters: () => openPanel('talent'), openSignIn: () => setSignIn(true) };
  // Opening a show makes it the open one (the game switches when nothing is live; otherwise Air says why not).
  const openShow = async (eventId: string) => {
    if (await run(() => air.openShow(eventId))) { setPage('event'); setEventView({ id: eventId, tab: 'matches' }); }
  };
  const openRemote = async (e: EsportraMatch) => { if (await run(() => air.useEsportraMatch(e.id))) { setPage('event'); const ev = subjectOf(sRef.current as Snapshot)?.event?.id; if (ev) setEventView({ id: ev, tab: 'matches' }); } };
  const showName = railOf(page) === 'event' && eventView.id ? s.events.find((e) => e.id === eventView.id)?.name ?? null : null;

  return (
    <div className="win">
      <TopBar s={s} page={page} show={showName} goLive={() => setGoLiveOpen(true)} open={(id) => setStatus(id)} search={() => setPalette(true)} help={() => setHelp(true)} run={run}
        back={{ can: trail.current.length > 0, go: goBack, to: (() => { const to = trail.current.at(-1); if (!to) return ''; if (to.event) return s.events.find((e) => e.id === to.event)?.name ?? 'the event'; return PAGE_NAME[to.page] ?? 'the last page'; })() }} />
      <div className="body">
        <Rail page={page} go={(p) => go(p)} onAir={isOnAir(s)} />
        <div className="main">
          {s.engine.state !== 'running' && (
            <div className={`notice ${s.engine.state === 'failed' ? 'bad' : ''}`} role="status" style={{ margin: '12px 24px 0' }}>
              {s.engine.state === 'starting' ? 'Starting the graphics engine…' : s.engine.error}
            </div>
          )}
          <RecoveredNotice s={s} run={run} />
          {s.recovery && (
            <div className="notice info" role="status" style={{ margin: '12px 24px 0' }}>
              <span className="grow">{s.recovery}</span>
              <button className="btn quiet small" onClick={() => void run(() => air.recoveryDismiss())}>Dismiss</button>
            </div>
          )}
          <main className="page">
            {(page === 'event' || page === 'ready') && <EventsScreen {...props} view={eventView} setView={setEventView} openShow={(id) => void openShow(id)} openRemote={(e) => void openRemote(e)} newShow={() => setNewShowOpen(true)} command={command} goLive={() => setGoLiveOpen(true)} />}
            {page === 'help' && <HelpScreen s={s} run={run} />}
            {page === 'console' && (s.game?.shape === 'lobby' ? <LobbyLive {...props} /> : <ConsoleScreen {...props} />)}
            {page === 'teams' && <TeamsScreen s={s} run={run} />}
            {(page === 'library' || page === 'studio') && <GraphicsScreen {...props} page={page} />}
            {page === 'settings' && <SettingsScreen {...props} />}
          </main>
        </div>
      </div>

      {status && <StatusDrawer id={status} s={s} close={() => setStatus(null)} go={go} run={run} askCapture={() => setConsent(true)} openSignIn={() => setSignIn(true)} />}
      {signIn && <SignInDialog s={s} run={run} close={() => setSignIn(false)} />}
      {fix && <Drawer title="Fix data" close={() => setFix(false)} wide><FixData s={s} run={run} close={() => setFix(false)} /></Drawer>}
      {consent && <ConsentDialog close={() => setConsent(false)} accept={async () => { setConsent(false); await run(() => air.startCapture({ consent: true })); }} />}
      {palette && <CommandPalette s={s} run={run} actions={actions} close={() => setPalette(false)} />}
      {help && <ShortcutsDialog s={s} close={() => setHelp(false)} manual={() => { setHelp(false); go('help'); }} />}
      {tplEdit && <TemplateEditor key={JSON.stringify(tplEdit)} s={s} run={run} start={tplEdit} close={() => setTplEdit(null)} />}
      {newShowOpen && <NewShowDialog s={s} run={run} close={() => setNewShowOpen(false)} opened={(id) => { if (id) { setPage('event'); setEventView({ id, tab: 'matches' }); } }} />}
      {goLiveOpen && <GoLiveSheet s={s} run={run} close={() => setGoLiveOpen(false)} openCard={(card) => { setGoLiveOpen(false); openPanel(card); }} openLive={() => { setGoLiveOpen(false); setPage('console'); /* focus goes back to the top bar button on close; Space must Take on Live, not press it again */ setTimeout(() => (document.activeElement as HTMLElement | null)?.blur?.(), 0); }} />}
      <Toasts list={toasts} dismiss={dismiss} />
    </div>
  );
}
