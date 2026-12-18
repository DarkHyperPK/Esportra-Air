import { BrThemeEditor } from '../components/BrThemeEditor.tsx';
import { useEffect, useState } from 'react';
import type { Snapshot } from '../../shared/api.ts';
import { gameOf } from '../../shared/games.ts';
import { LIBRARY, inShow } from '../../shared/library.ts';
import { HudStageDialog } from '../components/HudStage.tsx';
import { PackWindow } from '../components/PackWindow.tsx';
import { BrPackWindow } from '../components/BrPackWindow.tsx';
import { air } from '../bridge.ts';
import { overlayUrl, StillPreview, stillKey } from '../components/Preview.tsx';
import type { PageProps, Run } from '../App.tsx';
import { PageHeader } from '../components/Chrome.tsx';
import { BUILTIN_BR_HUD, GRAPHICS, graphicTitle, graphicsFor, type BrandKit, type Template } from '../../shared/templates.ts';
import { brandOfMatch, openTemplateEditor, templatePreviewUrl } from '../components/TemplateEditor.tsx';
import { OwnGraphicEditor, blankOwn } from '../components/OwnGraphicEditor.tsx';
import { OWN_PURPOSES, ownScreenId, type OwnGraphic } from '../../shared/own-graphics.ts';
import { ShowTemplateManager } from '../components/ShowTemplates.tsx';
import { GameAssets } from '../components/GameAssets.tsx';

/** A live thumbnail of a graphic with a template (or its default look). */
export function TemplateThumb({ s, graphic, template, label, brand: kit, mode }: { s: Snapshot; graphic: string; template: Template | null; label: string; brand?: BrandKit; mode?: string }) {
  const brand = kit ?? brandOfMatch(s);
  const extra: Record<string, string> = { ...(graphic.endsWith('|full') ? {} : { bg: '1' }), ...(mode ?? template?.layout ? { mode: (mode ?? template?.layout)! } : {}), ...(template ? { template: JSON.stringify(template) } : {}), ...(brand ? { brand: JSON.stringify(brand) } : {}) };
  return <StillPreview src={templatePreviewUrl(s, graphic, extra)} label={label} backdrop={false} stamp={stillKey(s)} />;
}

const SCENE = (g: string) => g.startsWith('holding|') || g.startsWith('casters|');
const GROUPS: Array<[string, string, (g: string) => boolean]> = [
  ['band', 'Overlay bar', (g) => g.endsWith('|band') && !SCENE(g)],
  ['full', 'Full screen', (g) => g.endsWith('|full') && !SCENE(g)],
  ['scene', 'Scene screens', SCENE],
  ['hud', 'In-game HUD', (g) => g === 'hud' || g === 'brhud'],
];

/** Graphics › Templates: your saved looks by graphic, the built-in looks to start from, and New template. */
/** Graphics › Your graphics: designs from Photoshop with data boxes (approved mock, 14 Nov). */
function OwnTab({ s, run }: { s: Snapshot; run: Run }) {
  const [editing, setEditing] = useState<OwnGraphic | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const purpose = (id: string) => OWN_PURPOSES.find(([p]) => p === id)?.[1] ?? id;
  const inRundown = (id: string) => s.rundown.some((r) => r.show === ownScreenId(id));
  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="between">
        <p className="muted t-sm" style={{ maxWidth: '72ch' }}>Design in Photoshop as you do now, export the finished graphic as a PNG, and place data boxes where the names, scores and stats go. Air fills them from the game, Esportra and what you keep in Air, and plays them like any built-in screen.</p>
        <button className="btn primary" onClick={() => setEditing(blankOwn())}>+ Import a design</button>
      </div>
      {s.ownGraphics.length === 0
        ? <div className="empty own-empty"><b>No graphics of your own yet</b><span className="muted t-sm">Import a 1920 × 1080 PNG to start.</span></div>
        : <div className="tpl-grid">
            {s.ownGraphics.map((g) => (
              <div key={g.id} className="card tpl-card">
                <StillPreview src={overlayUrl(s, 'own', { own: g.id })} label={g.name} stamp={`${stillKey(s)}·${JSON.stringify(g)}`} />
                <div className="tpl-meta">
                  <span className="between"><b>{g.name}</b>{inRundown(g.id) && <span className="tally ready">In this match</span>}</span>
                  <span className="faint t-xs">{purpose(g.purpose)} · {g.boxes.length} box{g.boxes.length === 1 ? '' : 'es'}</span>
                  <span className="row-gap" style={{ flexWrap: 'wrap' }}>
                    <button className="btn small" onClick={() => setEditing(g)}>Edit</button>
                    {s.match && <button className="btn small" disabled={inRundown(g.id)} onClick={() => void run(() => air.ownUse(g.id))}>Use in this match</button>}
                    {sure === g.id
                      ? <><button className="btn small danger-solid" onClick={() => { setSure(null); void run(() => air.ownDelete(g.id)); }}>Delete</button><button className="btn quiet small" onClick={() => setSure(null)}>Keep</button></>
                      : <button className="btn quiet small danger" onClick={() => setSure(g.id)}>Delete</button>}
                  </span>
                </div>
              </div>
            ))}
          </div>}
      {editing && <OwnGraphicEditor s={s} run={run} start={editing} close={() => setEditing(null)} />}
    </div>
  );
}

function TemplatesTab({ s }: { s: Snapshot }) {
  const shown = graphicsFor(gameOf(s.setup.game)?.shape ?? 'versus');
  const [graphic, setGraphic] = useState(() => shown[0] ?? 'map-veto|band');
  const [show, setShow] = useState<'all' | 'builtin' | 'yours'>('all');
  const uses = (id: string) => s.templateUse?.[id] ?? 0;
  // The stage (S5): any look opens as an interactive preview, windowed in a dialog with the full-window toggle.
  const [stage, setStage] = useState<{ title: string; graphic: string; template: Template | null; layout?: string } | null>(null);
  const kind = gameOf(s.setup.game)?.shape === 'lobby' ? 'br' : 'valorant';
  const open = (title: string, graphic: string, template: Template | null, layout?: string) => setStage({ title, graphic, template, ...(layout ? { layout } : {}) });
  return (
    <div className="stack" style={{ gap: 22 }}>
      {stage && (
        <HudStageDialog
          s={s} run={() => Promise.resolve(false)} kind={kind} title={stage.title} close={() => setStage(null)}
          url={templatePreviewUrl(s, stage.graphic, { ...(stage.layout ? { mode: stage.layout } : {}), ...(stage.template ? { template: JSON.stringify(stage.template) } : {}) })}
          controls={stage.graphic === 'brhud' ? ['backdrop', 'moments', 'sample'] : stage.graphic === 'hud' ? ['backdrop', 'moments'] : ['backdrop']}
          initialMoment={stage.graphic === 'brhud' ? 'first.blood' : null}
        />
      )}
      <div className="between">
        <p className="muted t-sm" style={{ maxWidth: '72ch' }}>Make your own look for any graphic: move, resize, recolour and re-font its parts, then pick the template in a match's Rundown. Colours can follow the event's brand kit (Events › Branding).</p>
        <span className="row g-2">
          <div className="seg" role="group" aria-label="Show templates">
            {([['all', 'All'], ['builtin', 'Built in'], ['yours', 'Yours']] as const).map(([v, l]) => <button key={v} aria-pressed={show === v} onClick={() => setShow(v)}>{l}</button>)}
          </div>
          <select className="cell" aria-label="Graphic for a new template" value={graphic} onChange={(e) => setGraphic(e.target.value)}>
            {GROUPS.map(([k, label, fits]) => <optgroup key={k} label={label}>{shown.filter(fits).map((g) => <option key={g} value={g}>{GRAPHICS[g]!.title}</option>)}</optgroup>)}
          </select>
          <button className="btn primary" onClick={() => openTemplateEditor({ graphic })}>+ New template</button>
        </span>
      </div>
      {GROUPS.map(([k, label, fits]) => {
        const mine = show === 'builtin' ? [] : s.templates.filter((t) => fits(t.graphic) && shown.includes(t.graphic));
        const builtin = show === 'yours' ? [] : shown.filter(fits);
        if (!mine.length && !builtin.length) return null;
        return (
          <section key={k} className="stack g-2" aria-label={label}>
            <span className="cap">{label}</span>
            <div className="tpl-grid">
              {mine.map((t) => (
                <div key={t.id} className="card tpl-card">
                  <TemplateThumb s={s} graphic={t.graphic} template={t} label={t.name} />
                  <div className="tpl-meta">
                    <span className="between"><b>{t.name}</b>{uses(t.id) > 0 && <span className="tally ready">Used in {uses(t.id)} {uses(t.id) === 1 ? 'match' : 'matches'}</span>}</span>
                    <span className="faint t-xs">{GRAPHICS[t.graphic]?.title} · {new Date(t.updatedAt).toLocaleDateString()}</span>
                    <span className="row g-1"><button className="btn small" onClick={() => openTemplateEditor({ id: t.id })}>Edit</button><button className="btn quiet small" onClick={() => open(t.name, t.graphic, t, t.layout)}>Preview</button><button className="btn quiet small" onClick={() => openTemplateEditor({ from: t })}>Duplicate</button></span>
                  </div>
                </div>
              ))}
              {k === 'hud' && builtin.includes('brhud') && BUILTIN_BR_HUD.map((b) => (
                <div key={b.id} className="card tpl-card builtin">
                  <TemplateThumb s={s} graphic="brhud" template={null} mode={b.layout} label={`${b.name}, built in`} />
                  <div className="tpl-meta">
                    <span className="between"><b>{b.name}</b><span className="tally off"><span aria-hidden="true">🔒 </span>Built in</span></span>
                    <span className="faint t-xs">{b.line}</span>
                    <span className="row g-1"><button className="btn quiet small" aria-label={`Preview ${b.name}`} onClick={() => open(b.name, 'brhud', null, b.layout)}>Preview</button><button className="btn small" aria-label={`Make a copy of ${b.name} to edit`} onClick={() => openTemplateEditor({ graphic: 'brhud', layout: b.layout })}>Make a copy to edit</button></span>
                  </div>
                </div>
              ))}
              {builtin.filter((g) => g !== 'brhud').map((g) => (
                <div key={g} className="card tpl-card builtin">
                  <TemplateThumb s={s} graphic={g} template={null} label={`${GRAPHICS[g]!.title}, built in`} />
                  <div className="tpl-meta">
                    <span className="between"><b>{GRAPHICS[g]!.title}</b><span className="tally off">Built in</span></span>
                    <span className="faint t-xs">{k === 'hud' ? 'Every in-game part' : label}</span>
                    <span className="row g-1"><button className="btn small" aria-label={`Start from this: ${graphicTitle(g)}`} onClick={() => openTemplateEditor({ graphic: g })}>Start from this</button><button className="btn quiet small" aria-label={`Preview ${graphicTitle(g)}`} onClick={() => open(GRAPHICS[g]!.title, g, null)}>Preview</button></span>
                  </div>
                </div>
              ))}
              {mine.length + builtin.length === 0 && <p className="muted t-sm tpl-empty">No templates yet. Choose a graphic above and press New template, or start from a built-in look.</p>}
            </div>
          </section>
        );
      })}
      <p className="faint t-xs">Built-in looks never change. A template only changes how parts look; the data still comes from the match.</p>
    </div>
  );
}

/** HUD library (16 Nov; one HUD card 17 Nov): show templates, and the ESPORTRA HUD card that opens the full preview.
 *  The banner style is chosen with the show (New match › Show, show templates, Rundown › In-game HUD). */
export function LibraryScreen({ s, run }: Pick<PageProps, 's' | 'run'>) {
  const [open, setOpen] = useState(false);
  const game = s.game;
  const items = LIBRARY[game?.id ?? 'valorant'];
  const chosen = items.filter((i) => inShow(s.setup, i)).length;
  const theme = s.match?.theme ?? s.setup.package;
  const lobbyGame = game?.shape === 'lobby';
  // The sample room follows the selected match's teams, players and banner style.
  useEffect(() => { void run(() => air.librarySeed()); }, [s.match?.id, theme, s.match?.teams.map((t) => t.name + t.logo + t.color).join()]);
  return (
    <div className="stack" style={{ gap: 26 }}>
      <PageHeader eyebrow={`HUD library · ${game?.name ?? 'no game chosen'}`} title="Choose what your shows use">
        {lobbyGame ? <>Open the HUD to preview each graphic and choose the HUD&rsquo;s layout for {s.lobbies.find((l) => l.id === s.selectedLobbyId)?.title ?? 'your lobby'}. Graphics go on air from Live; editing a look happens in Graphics studio.</> : <>Pick a show template for {s.match ? <b>{s.match.title}</b> : 'a match'}, or open the HUD to preview and choose graphic by graphic. Editing a look happens in Graphics studio.</>}
      </PageHeader>
      {!lobbyGame && <ShowTemplateManager s={s} run={run} />}
      <section className="stack" style={{ gap: 10 }}>
        <h2 className="title-sm">Graphics</h2>
        <div className="packs">
          {lobbyGame ? (
            <button className="pack-card" onClick={() => setOpen(true)} aria-label="Open ESPORTRA HUD: preview every graphic">
              <StillPreview src={templatePreviewUrl(s, 'brhud', { mode: s.lobbies.find((l) => l.id === s.selectedLobbyId)?.look?.hud ?? 'rail' })} label="ESPORTRA HUD" stamp="br" />
              <span className="between"><span><b>ESPORTRA HUD</b><br /><span className="muted t-sm">8 graphics · the HUD in three layouts and seven full screens · open to preview and choose</span></span><span className="state ok"><i className="dot ok" />In use</span></span>
            </button>
          ) : (
            <button className="pack-card" onClick={() => setOpen(true)} aria-label="Open ESPORTRA HUD: preview every graphic">
              <StillPreview src={overlayUrl(s, 'ingame')} label="ESPORTRA HUD" stamp={stillKey(s)} />
              <span className="between"><span><b>ESPORTRA HUD</b><br /><span className="muted t-sm">{items.length} graphics · {chosen} in this show · open to preview each one</span></span><span className="state ok"><i className="dot ok" />In use</span></span>
            </button>
          )}
        </div>
      </section>
      {open && (lobbyGame ? <BrPackWindow s={s} run={run} close={() => setOpen(false)} /> : <PackWindow s={s} run={run} close={() => setOpen(false)} />)}
    </div>
  );
}

/** Graphics studio (16 Nov): editing only. Looks for Air's graphics, and your own designs. */
export function StudioScreen({ s, run }: Pick<PageProps, 's' | 'run'>) {
  const lobbyGame = s.game?.shape === 'lobby';
  const [tab, setTab] = useState<'templates' | 'own' | 'assets' | 'theme'>(lobbyGame ? 'theme' : 'templates');
  useEffect(() => { void run(() => air.librarySeed()); }, [s.match?.id]);
  useEffect(() => { if (!lobbyGame && tab === 'theme') setTab('templates'); }, [lobbyGame]);
  return (
    <div className="stack" style={{ gap: 26 }}>
      <PageHeader eyebrow="Graphics studio" title={tab === 'theme' ? 'Event theme' : tab === 'own' ? 'Your designs' : tab === 'assets' ? 'Game assets' : 'Looks'}>
        {tab === 'theme' ? 'The colour world of a lobby’s graphics: a theme or your own colours, the background picture, the emblem and the props. Every graphic follows it.' : tab === 'own' ? 'Your own designs from Photoshop, filled with live data from the game, Esportra and Air.' : tab === 'assets' ? 'The game’s official pictures (characters, maps, vehicles, items, logos), ready to put on any graphic.' : 'Change how Air’s graphics look. A look is used wherever a show picks it; saving updates every match using it.'}
      </PageHeader>
      <div className="seg tabs-seg" role="tablist" aria-label="Graphics studio">
        {lobbyGame && <button role="tab" aria-selected={tab === 'theme'} onClick={() => setTab('theme')}>Event theme</button>}
        <button role="tab" aria-selected={tab === 'templates'} onClick={() => setTab('templates')}>Looks{s.templates.length ? ` · ${s.templates.length}` : ''}</button>
        <button role="tab" aria-selected={tab === 'own'} onClick={() => setTab('own')}>Your designs{s.ownGraphics.length ? ` · ${s.ownGraphics.length}` : ''}</button>
        <button role="tab" aria-selected={tab === 'assets'} onClick={() => setTab('assets')}>Game assets</button>
      </div>
      {tab === 'theme' ? <BrThemeEditor s={s} run={run} /> : tab === 'own' ? <OwnTab s={s} run={run} /> : tab === 'assets' ? <GameAssets s={s} run={run} /> : <TemplatesTab s={s} />}
    </div>
  );
}

/** Graphics (3 Dec): the HUD library (choosing) and the Graphics studio (editing) behind one menu item and a switch. */
export function GraphicsScreen({ page, go, ...rest }: Pick<PageProps, 's' | 'run' | 'go'> & { page: 'library' | 'studio' }) {
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="seg tabs-seg" role="tablist" aria-label="Graphics">
        <button role="tab" aria-selected={page === 'library'} onClick={() => go('library')}>HUD library</button>
        <button role="tab" aria-selected={page === 'studio'} onClick={() => go('studio')}>Graphics studio</button>
      </div>
      {page === 'library' ? <LibraryScreen s={rest.s} run={rest.run} /> : <StudioScreen s={rest.s} run={rest.run} />}
    </div>
  );
}
