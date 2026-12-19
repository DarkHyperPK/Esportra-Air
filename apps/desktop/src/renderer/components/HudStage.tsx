// The HUD stage (3 Dec redesign, S5, approved mocks 08–10): one preview for every place that shows a graphic, in two modes.
// Windowed is the card; Theatre is the full window (F toggles, Esc closes). One compact bar drives the page: layout
// (PUBG MOBILE), look, backdrop, event brand, a moment to show, and the sample game with Play, a scrubber and speed.
// The page takes control through AIR_PREVIEW_* messages checked against a one-off key (core/hud.js); it is always a
// preview page, never an OBS output. The theatre is the same element made fixed, so the page is not reloaded.
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import type { Snapshot } from '../../shared/api.ts';
import type { HudLayout } from '../../shared/br-screens.ts';
import {
  BR_SAMPLE_MS, BR_SAMPLE_START, STAGE_BACKDROPS, STAGE_LAYOUTS, STAGE_LOOKS, STAGE_MOMENTS, STAGE_SPEEDS, VALORANT_SAMPLE_MS,
  barControls, clockText, newStageKey, nextMoment, parseStagePos, parseStageRound, stagePlay, stageSeek, stageSet, stageUrl,
  type StageBackdrop, type StageBrand, type StageControl, type StageKind, type StageLook,
} from '../../shared/hud-stage.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { Help } from './Help.tsx';
import { Switch } from './Editors.tsx';

export interface HudStageProps {
  s: Snapshot;
  run: Run;
  title: string;
  kind: StageKind;
  /** The graphic's page (an overlay address: templatePreviewUrl, overlayUrl, lobbyPage). */
  url: string;
  /** Its Overlay bar page, when it has one; the Look control appears only then. */
  bandUrl?: string | null;
  look?: StageLook;
  onLook?: (look: StageLook) => void;
  /** The page follows the room named in `url` (read only), instead of showing its own sample. */
  follow?: boolean;
  controls: readonly StageControl[];
  layout?: HudLayout;
  onLayout?: (layout: HudLayout) => void;
  /** The event's brand, when the show has one. */
  brand?: StageBrand | null;
  initialMoment?: string | null;
  /** Extra buttons at the end of the bar (for example Copy browser source). */
  actions?: ReactNode;
  className?: string;
  /** A host that sends its own messages to the page (the theme editor) shares the stage's key and frame. */
  stageKey?: string;
  frameRef?: MutableRefObject<HTMLIFrameElement | null>;
  onLoaded?: () => void;
}

const Expand = ({ on }: { on: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {on ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" /> : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}
  </svg>
);

export function HudStage(p: HudStageProps) {
  const { s, run, kind } = p;
  const key = useMemo(() => p.stageKey ?? newStageKey(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const frame = useRef<HTMLIFrameElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [theatre, setTheatre] = useState(false);
  const [near, setNear] = useState(false);
  const [moment, setMoment] = useState<string | null>(p.initialMoment ?? null);
  const [backdrop, setBackdrop] = useState<StageBackdrop>('game');
  const [brandOn, setBrandOn] = useState(false);
  const [lookIn, setLookIn] = useState<StageLook>('full');
  const [layIn, setLayIn] = useState<HudLayout>('rail');
  const [speed, setSpeed] = useState<number>(1);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(kind === 'br' ? BR_SAMPLE_START : 0);
  const [drag, setDrag] = useState<number | null>(null);
  const [round, setRound] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [hot, setHot] = useState(false);
  const startedLibrary = useRef(false);

  const look = p.look ?? lookIn;
  const layout = p.layout ?? layIn;
  const hasBand = !!p.bandUrl;
  const bar = barControls(kind, p.controls, { hasBand, hasBrand: !!p.brand, hasLayouts: true });
  const has = (c: StageControl) => bar.includes(c);
  const libSample = kind === 'valorant' && p.follow && has('sample');
  const base = look === 'band' && p.bandUrl ? p.bandUrl : p.url;
  const src = useMemo(() => stageUrl(base, { key, follow: p.follow }), [base, key, p.follow]);

  // ── the page: scale to the box, load once the card is near the screen ──
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale((e?.contentRect.width ?? 768) / 1920));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  const post = useCallback((msg: object) => frame.current?.contentWindow?.postMessage(msg, '*'), []);

  // The settings the page keeps, sent after every change and when it has loaded.
  const brandMsg = brandOn && p.brand ? p.brand : null;
  const send = useCallback(() => {
    post(stageSet(key, { moment, brand: brandMsg, ...(kind === 'br' && has('layout') ? { layout } : {}) }));
    if (kind === 'br' && has('sample')) { post(stageSet(key, { sample: true, speed })); post(stageSeek(key, pos)); }
  }, [post, key, moment, brandMsg, layout, kind, speed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { send(); }, [moment, brandMsg, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  // What the page tells us: its sample clock (PUBG MOBILE) and the round (Valorant's sample round).
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const at = parseStagePos(e.data);
      if (at) { setPos(at.pos); setPlaying(at.playing); return; }
      const r = parseStageRound(e.data);
      if (r) setRound(r);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // ── Valorant: the library's sample round, played by the engine ──
  const lr = s.libraryRound;
  const dur = libSample ? (lr.durationMs || VALORANT_SAMPLE_MS) : BR_SAMPLE_MS;
  const running = libSample && lr.running;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (libSample && !running && playing) { setPlaying(false); setPos(0); } }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownPos = drag ?? (libSample ? (running && lr.startedAt ? Math.min(dur, lr.fromMs + (now - lr.startedAt) * lr.speed) : pos) : pos);
  const playingNow = libSample ? running || playing : playing;
  useEffect(() => () => { if (startedLibrary.current) void air.libraryPlay(false).catch(() => {}); }, []);

  const play = () => {
    if (libSample) {
      startedLibrary.current = true;
      const on = !playingNow;
      setPlaying(on);
      void run(() => air.libraryPlay(on, { speed, from: on ? (shownPos >= dur ? 0 : shownPos) : 0 }));
    } else post(stagePlay(key, !playingNow, speed));
  };
  const commit = (ms: number) => {
    setDrag(null);
    setPos(ms);
    if (libSample) { startedLibrary.current = true; setPlaying(true); void run(() => air.libraryPlay(true, { speed, from: ms })); } else post(stageSeek(key, ms));
  };
  const pickSpeed = (x: number) => {
    setSpeed(x);
    if (libSample) { if (playingNow) void run(() => air.libraryPlay(true, { speed: x, from: shownPos })); } else post(stageSet(key, { speed: x }));
  };

  // ── theatre: F toggles, Esc closes (and does not close the window behind it) ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && (el as HTMLInputElement).type !== 'range');
      if (e.key === 'Escape' && theatre) { e.stopImmediatePropagation(); e.preventDefault(); setTheatre(false); return; }
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && (theatre || hot)) { e.preventDefault(); setTheatre((v) => !v); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [theatre, hot]);

  const moments = STAGE_MOMENTS[kind];
  const sampleLabel = kind === 'valorant' ? 'Sample round' : 'Sample game';
  const readout = libSample && round && !drag ? `R${round}` : clockText(shownPos);
  return (
    <div
      ref={root} className={`hs ${theatre ? 'hs-theatre' : ''} ${p.className ?? ''}`} role="group" aria-label={`${p.title} stage`}
      onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={(e) => { if (!root.current?.contains(e.relatedTarget as Node)) setHot(false); }}
    >
      <div className="hs-frame">
        <div ref={box} className={`pv hs-pv ${backdrop === 'game' ? 'pv-bg' : 'hs-clear'}`} role="img" aria-label={`Preview: ${p.title}`}>
          {near && <iframe key={src} ref={(el) => { frame.current = el; if (p.frameRef) p.frameRef.current = el; }} title={p.title} src={src} tabIndex={-1} style={{ transform: `scale(${scale})` }} onLoad={() => setTimeout(() => { send(); p.onLoaded?.(); }, 150)} />}
        </div>
      </div>
      <div className="hs-bar">
        <div className="hs-row">
          {has('layout') && (
            <div className="hs-g"><span className="hs-l">Layout</span>
              <div className="seg" role="group" aria-label="Layout">
                {STAGE_LAYOUTS.map(([id, name]) => <button key={id} type="button" aria-pressed={layout === id} onClick={() => (p.onLayout ? p.onLayout(id) : setLayIn(id))}>{name}</button>)}
              </div>
            </div>
          )}
          {has('look') && (
            <div className="hs-g"><span className="hs-l">Look</span>
              <div className="seg" role="group" aria-label="Look">
                {STAGE_LOOKS.map(([id, name]) => <button key={id} type="button" aria-pressed={look === id} onClick={() => (p.onLook ? p.onLook(id) : setLookIn(id))}>{name}</button>)}
              </div>
            </div>
          )}
          {has('backdrop') && (
            <div className="hs-g"><span className="hs-l">Backdrop</span>
              <div className="seg" role="group" aria-label="Backdrop">
                {STAGE_BACKDROPS.map(([id, name]) => <button key={id} type="button" aria-pressed={backdrop === id} onClick={() => setBackdrop(id)}>{name}</button>)}
              </div>
            </div>
          )}
          {has('brand') && (
            <div className="hs-g"><span className="hs-l">Brand</span>
              <Switch on={brandOn && !!p.brand} label="Event brand" disabled={!p.brand} onChange={setBrandOn} />
            </div>
          )}
          <span className="spacer" />
          {p.actions}
          {theatre && <span className="hs-keys faint t-xs"><kbd>F</kbd> toggle · <kbd>Esc</kbd> close</span>}
          <button type="button" className="btn quiet small hs-x" aria-label={theatre ? 'Close full window' : 'Full window'} title={theatre ? 'Close (Esc)' : 'Full window (F)'} onClick={() => setTheatre((v) => !v)}><Expand on={theatre} /></button>
        </div>
        {(has('moments') || has('sample')) && (
          <div className="hs-row">
            {has('moments') && (
              <div className="hs-g"><span className="hs-l">Moments</span>
                <div className="chips-row" role="group" aria-label="Moments">
                  {moments.map(([id, name]) => <button key={id} type="button" className="chipbtn" aria-pressed={moment === id} onClick={() => setMoment(nextMoment(moment, id))}>{name}</button>)}
                </div>
              </div>
            )}
            {has('sample') && (
              <div className="hs-g hs-sample"><span className="hs-l">{sampleLabel}</span>
                <button type="button" className="btn small hs-play" aria-label={playingNow ? 'Stop the sample' : 'Play the sample'} onClick={play}>{playingNow ? '■ Stop' : '▶ Play'}</button>
                <input
                  className="hs-scrub" type="range" aria-label="Position in the sample" min={0} max={dur} step={kind === 'br' ? 1000 : 500} value={shownPos}
                  onChange={(e) => { const v = Number(e.target.value); setDrag(v); if (!libSample) post(stageSeek(key, v)); }}
                  onPointerUp={() => { if (drag !== null) commit(drag); }} onKeyUp={() => { if (drag !== null) commit(drag); }}
                />
                <span className="hs-time mono" aria-live="off">{readout}</span>
                <div className="seg" role="group" aria-label="Speed">
                  {STAGE_SPEEDS.map((x) => <button key={x} type="button" aria-pressed={speed === x} onClick={() => pickSpeed(x)}>{x}×</button>)}
                </div>
                <Help label="the sample" align="right">Made-up teams and a made-up game, so you can check how a graphic moves. It never reaches OBS or your outputs.</Help>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The stage as a dialog over the window, for places that only list pictures (Rundown rows, Graphics studio's looks). */
export function HudStageDialog({ close, ...p }: HudStageProps & { close: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);
  return (
    <div className="pick-big" role="dialog" aria-label={`Preview: ${p.title}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="pick-big-in hs-dialog">
        <div className="between"><b>{p.title}</b><button type="button" className="btn quiet small" onClick={close}>Esc · Close</button></div>
        <HudStage {...p} />
      </div>
    </div>
  );
}
