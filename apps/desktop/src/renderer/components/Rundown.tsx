// The Rundown (approved mock, 12 Nov): this match's screens in show order, in Pre-show, Game, Between
// maps and Post-show. Only what is here goes to OBS. Full-screen rows come up when you press Take or by
// themselves; scene rows (Starting soon, Break, Desk, Ending) are switched in OBS; the in-game HUD is
// one row with its parts as switches.
import { useState } from 'react';
import { BANNER_THEMES, type Snapshot } from '../../shared/api.ts';
import { HUD_ROW, PRESETS, SECTIONS, SECTION_LABEL, WHEN_LABEL, rowTitle, takesItself, type Preset, type RundownRow, type Section } from '../../shared/autopilot.ts';
import { STANDARD } from '../../shared/scenes.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { overlayUrl, screenUrl, StillPreview, stillKey } from './Preview.tsx';
import { HudStage } from './HudStage.tsx';
import { brandOfMatch } from './TemplateEditor.tsx';
import { stageBrand } from '../../shared/hud-stage.ts';
import { lookOf, lookOverlay } from '../../shared/look.ts';
import { LookPicker } from './LookPicker.tsx';
import { TemplateThumb } from '../screens/LibraryScreen.tsx';
import { ScreenRule, holdText, mapText, onScreenText } from './ScreenRule.tsx';
import { CopySourceButton, CopySourcePanel } from './CopySource.tsx';
import { Switch } from './Editors.tsx';
import { Help } from './Help.tsx';
import { browserSource } from '../../shared/browser-source.ts';
import { FullLookPicker } from './FullLookPicker.tsx';

/** The parts of the in-game HUD the producer can switch (the HUD's own `show` flags). */
const HUD_PARTS: Array<[string, string]> = [
  ['scorebug', 'Scorebug'], ['players', 'Player cards'], ['moments', 'Round banners'], ['spikeTimer', 'Spike timer'],
  ['sponsor', 'Sponsor bug'], ['eventBug', 'Event bug'], ['winProb', 'Win probability'], ['roundHistory', 'Round history'], ['ticker', 'Ticker'],
];

const TEMPLATE_TEXT: Record<Exclude<Preset, 'empty'>, string> = {
  standard: 'Standard show: intro, back to the game, halftime, map result, series and champion, the results by themselves.',
  minimal: 'Results only: the same screens; only the map result and back to the game come up by themselves.',
  manual: 'Manual: the same screens, each waiting for your Take.',
};

const WHEN_TEXT: Partial<Record<RundownRow['trigger'], string>> = {
  match_start: 'the map starts', round_live: 'a round goes live', round_end: 'a round ends', halftime: 'it is halftime', map_end: 'the map ends',
};

function comesUp(r: RundownRow): string {
  if (r.show === HUD_ROW) return 'In-game, all match long';
  if (!takesItself(r.show)) return (r.show === 'casters' ? 'In OBS: switch to your own desk scene when you are ready' : `In OBS: switch to ${STANDARD.break.name} when you are ready`);
  const when = r.trigger === 'manual' ? 'When I press Take' : r.trigger === 'delay' ? `By itself ${r.delaySeconds} s after the previous one` : `By itself when ${WHEN_TEXT[r.trigger] ?? WHEN_LABEL[r.trigger].toLowerCase()}`;
  const parts = [when, r.map === 'every' ? '' : mapText(r.map).toLowerCase(), r.show ? onScreenText(r.forSeconds).toLowerCase() : '', r.transition === 'stinger' ? 'stinger' : 'cut', r.trigger === 'manual' ? '' : holdText(r).toLowerCase()];
  return parts.filter(Boolean).join(' · ');
}

/** The trigger as one short chip; the full sentence is its tooltip (`comesUp`). */
function triggerChip(r: RundownRow): string {
  if (r.show === HUD_ROW) return 'Always on';
  if (!takesItself(r.show)) return 'In OBS';
  return r.trigger === 'manual' ? 'Take' : r.trigger === 'delay' ? 'After previous' : WHEN_LABEL[r.trigger];
}

/** The small line under a row's name: map, time on screen, cut or stinger, hold. */
function rowMeta(r: RundownRow): string {
  if (r.show === HUD_ROW) return 'Over the game';
  if (!takesItself(r.show)) return 'Switch in OBS';
  const hold = r.trigger === 'manual' ? '' : holdText(r);
  return [r.map === 'every' ? '' : mapText(r.map), r.show ? onScreenText(r.forSeconds) : '', r.transition === 'stinger' ? 'Stinger' : 'Cut', hold === 'No hold' ? '' : hold].filter(Boolean).join(' · ');
}

/** Line the scorebug up with the game's own timer, match its plate, and pick the pause style. */
/** The in-game HUD's look (a HUD template) and the pause style. The timer window is part of a HUD template. */
function HudLook({ s, run, row }: { s: Snapshot; run: Run; row: RundownRow }) {
  const look = lookOf(s.setup.look);
  return (
    <details className="hud-adjust">
      <summary className="muted t-sm">Look of the HUD, banners and the pause</summary>
      <div className="stack" style={{ gap: 10, marginTop: 10 }}>
        <LookPicker s={s} screen={HUD_ROW} label="Look of the in-game HUD" value={{ style: 'full', ...(row.template ? { template: row.template } : {}) }} onPick={(l) => void run(() => air.rundownSave({ ...row, template: l.template }))} />
        <span className="row-gap faint t-xs">One look for the whole HUD<Help label="HUD looks">A HUD template restyles the scorebug, player cards, killfeed and the rest together, and lines the scorebug's window up with the game's timer.</Help></span>
        {s.match && (
          <div className="hud-adjust-body">
            <span className="t-sm">Banner style</span>
            <span className="rb-chips" role="radiogroup" aria-label="Banner style">
              {BANNER_THEMES.map((t) => <button key={t} type="button" role="radio" aria-checked={(s.match!.theme ?? s.setup.package) === t} className="rb-chip" onClick={() => void run(() => air.updateMatch(s.match!.id, { theme: t }))}>{t[0]!.toUpperCase() + t.slice(1)}</button>)}
            </span>
          </div>
        )}
        <div className="hud-adjust-body">
          <span className="t-sm">Pause and timeout</span>
          <span className="rb-chips" role="radiogroup" aria-label="Pause style">
            {([['box', 'Box at the top left'], ['panel', 'Centred panel'], ['bar', 'Bar with countdown']] as const).map(([v, label]) => <button key={v} type="button" role="radio" aria-checked={look.pause === v} className="rb-chip" onClick={() => void run(() => air.updateSetup({ look: { pause: v } }))}>{label}</button>)}
          </span>
        </div>
      </div>
    </details>
  );
}

export function Rundown({ s, run }: { s: Snapshot; run: Run }) {
  const [adding, setAdding] = useState<Section | null>(null);
  const [editing, setEditing] = useState<RundownRow | null>(null);
  const [template, setTemplate] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pickedRow, setPickedRow] = useState<string | null>(null);
  const rows = s.rundown;
  const locked = s.autopilot.enabled;
  const title = (id: string) => s.setup.screens.find((x) => x.id === id)?.title ?? id;
  const overlay = (id: string | null) => (id ? s.setup.screens.find((x) => x.id === id)?.overlay ?? null : null);
  // The stage (S5, approved mock 10): the picked row's graphic beside the list; the in-game HUD is the first one shown.
  const stageRows = rows.flatMap((r) => {
    const ov = r.show === HUD_ROW ? 'ingame' : overlay(r.show);
    return ov && r.show ? [{ r, ov, name: rowTitle(r.show, r.section, title) }] : [];
  });
  const staged = stageRows.find((x) => x.r.id === pickedRow) ?? stageRows.find((x) => x.r.show === HUD_ROW) ?? stageRows[0] ?? null;
  const bandOf = (show: string, ov: string) => (show === HUD_ROW ? ov : lookOverlay(show, ov, 'band'));
  return (
    <div className="rd-layout">
    <div className="stack" style={{ gap: 18, minWidth: 0 }}>
      <div className="between">
        <div><div className="title-row"><h2 className="title-md">Rundown</h2><Help label="the Rundown"><b>Take</b> waits in Next on Live. <b>By itself</b> comes up on its own after a short hold you can stop. Economy, round recap and kill callouts are part of the in-game HUD and come up by themselves. Only what is here goes to OBS.</Help></div><p className="muted t-sm">Your screens, in show order.</p></div>
        <span className="row-gap" style={{ position: 'relative' }}>
          <button className="btn quiet small" disabled={locked} aria-expanded={template} onClick={() => setTemplate(!template)}>Use a starting template</button>
          {template && (
            <div className="menu-pop" role="menu" aria-label="Starting templates">
              {PRESETS.filter((p): p is Exclude<Preset, 'empty'> => p !== 'empty').map((p) => (
                <button key={p} role="menuitem" onClick={() => { setTemplate(false); void run(() => air.rundownStartFrom(p)); }}><b>{TEMPLATE_TEXT[p].split(':')[0]}</b><span className="faint t-xs">{TEMPLATE_TEXT[p].split(': ')[1]}</span></button>
              ))}
              <p className="faint t-xs">Replaces the rows below.</p>
            </div>
          )}
        </span>
      </div>
      <FullLookPicker s={s} run={run} />
      {locked && <p className="notice">Autopilot is running. Choose Run manually on Live to change the Rundown.</p>}
      {SECTIONS.map((sec) => {
        const list = rows.filter((r) => r.section === sec);
        return (
          <section key={sec} className="rd-sec" aria-label={SECTION_LABEL[sec]}>
            <div className="between rd-sec-head"><h3>{SECTION_LABEL[sec]}</h3><button className="btn small" disabled={locked} onClick={() => setAdding(sec)}>Add screen</button></div>
            {list.length === 0 && <p className="faint t-sm rd-empty">Nothing yet.</p>}
            {list.map((r, i) => {
              const name = rowTitle(r.show, r.section, title);
              const ov = overlay(r.show);
              const tpl = r.template ? s.templates.find((x) => x.id === r.template) : undefined;
              const src = ov && r.show ? screenUrl(s, r.show, lookOverlay(r.show, ov, r.style)) : null;
              const isHud = r.show === HUD_ROW;
              const expanded = open === r.id;
              return (
                <div key={r.id} className={`rd-row ${r.enabled ? '' : 'off'} ${expanded ? 'open' : ''}`}>
                  {src || isHud ? (
                    <button type="button" className={`rd-thumb ${staged?.r.id === r.id ? 'sel' : ''}`} aria-label={`Preview ${name}`} aria-pressed={staged?.r.id === r.id} title="Show it on the stage" onClick={() => setPickedRow(r.id)}>
                      {tpl ? <TemplateThumb s={s} graphic={tpl.graphic} template={tpl} label={name} /> : src ? <StillPreview key={`${r.show}:${r.style ?? 'full'}`} src={src} label={name} stamp={stillKey(s)} /> : <span className="sr-thumb">GAME</span>}
                    </button>
                  ) : <span className="rd-thumb">{tpl ? <TemplateThumb s={s} graphic={tpl.graphic} template={tpl} label={name} /> : <span className="sr-thumb">GAME</span>}</span>}
                  <span className="rd-name"><b>{name}</b><span className="faint t-xs">{rowMeta(r)}</span></span>
                  <span className="tag rd-trigger" title={comesUp(r)}>{triggerChip(r)}</span>
                  <Switch on={r.enabled} label={`Use ${name}`} disabled={locked} onChange={(on) => void run(() => air.rundownEnable(r.id, on))} />
                  <button type="button" className="rd-more" aria-expanded={expanded} aria-label={`Details for ${name}`} title="Edit, move or remove" onClick={() => setOpen(expanded ? null : r.id)}><i aria-hidden="true" /></button>
                  {expanded && (
                    <div className="rd-actions">
                      {takesItself(r.show) && <button className="btn quiet small" disabled={locked} onClick={() => setEditing(r)} aria-label={`Edit ${name}`}>Edit rule</button>}
                      <button className="btn quiet small" disabled={locked || i === 0} aria-label={`Move ${name} up`} onClick={() => void run(() => air.rundownMove(r.id, -1))}>Move up</button>
                      <button className="btn quiet small" disabled={locked || i === list.length - 1} aria-label={`Move ${name} down`} onClick={() => void run(() => air.rundownMove(r.id, 1))}>Move down</button>
                      {browserSource(s.engine.port ?? 0, s.setup.screens, r) && <CopySourceButton open={source === r.id} toggle={() => setSource(source === r.id ? null : r.id)} name={name} />}
                      <button className="btn quiet small" disabled={locked} onClick={() => void run(() => air.rundownRemove(r.id))} aria-label={`Remove ${name}`}>Remove</button>
                    </div>
                  )}
                  {source === r.id && <CopySourcePanel s={s} row={r} />}
                  {r.show === HUD_ROW && (
                    <div className="hud-parts" role="group" aria-label="Parts of the in-game HUD">
                      {HUD_PARTS.map(([key, label]) => {
                        const on = s.setup.hud[key] !== false;
                        return <button key={key} type="button" aria-pressed={on} className="rb-chip" onClick={() => void run(() => air.updateSetup({ hud: { ...s.setup.hud, [key]: !on } }))}>{label}</button>;
                      })}
                    </div>
                  )}
                  {r.show === HUD_ROW && <HudLook s={s} run={run} row={r} />}
                  {(r.show === 'holding' || r.show === 'casters') && (
                    <details className="hud-adjust">
                      <summary className="muted t-sm">Look of {r.show === 'holding' ? 'Starting soon, Break and Ending' : 'the Desk'}</summary>
                      <div className="stack" style={{ gap: 8, marginTop: 10 }}>
                        <LookPicker s={s} screen={r.show} label={`Look of ${name}`} value={{ style: r.style ?? 'full', ...(r.template ? { template: r.template } : {}) }} onPick={(l) => void run(() => air.rundownSave({ ...r, style: l.style, template: l.template }))} />
                        {r.show === 'holding' && r.style === 'band' && <span className="faint t-xs">The two see-through windows show whatever you put behind ESPORTRA · Break in OBS (a sponsor video, a camera).</span>}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
      {(adding || editing) && <ScreenRule s={s} run={run} row={editing} section={adding ?? undefined} close={() => { setAdding(null); setEditing(null); }} />}
    </div>
    {staged && (
      <aside className="rd-stage" aria-label="Stage">
        <div className="between"><span className="cap">Stage</span><b className="t-sm">{staged.name}</b></div>
        <HudStage
          key={`${staged.r.id}:${staged.r.style ?? 'full'}`} s={s} run={run} kind="valorant" follow title={staged.name} className="rd-hs"
          url={staged.r.show === HUD_ROW ? overlayUrl(s, 'ingame') : screenUrl(s, staged.r.show!, staged.ov)}
          bandUrl={bandOf(staged.r.show!, staged.ov) !== staged.ov ? screenUrl(s, staged.r.show!, bandOf(staged.r.show!, staged.ov)) : null}
          look={staged.r.style === 'band' && bandOf(staged.r.show!, staged.ov) !== staged.ov ? 'band' : 'full'}
          controls={staged.ov === 'ingame' ? ['look', 'backdrop', 'brand', 'moments', 'sample'] : ['look', 'backdrop', 'brand', 'sample']}
          brand={stageBrand(brandOfMatch(s), s.event?.logoLight || s.event?.logo)}
        />
        <span className="faint t-xs">Click a picture to show it here. Sample data, with this match&rsquo;s teams once it exists.</span>
      </aside>
    )}
    </div>
  );
}
