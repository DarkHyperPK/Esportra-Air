// The HUD stage (3 Dec redesign, S5): the pure parts of `components/HudStage.tsx`. What each control offers, the
// messages the stage sends a preview page, the page's own clock, and how a stage's page address is built. The page
// side is `core/hud.js` (`previewControl`) and `core/br.js` (`timeline`); both only listen on preview pages that carry
// Air's one-off `editorKey`, and never on an OBS output.

import { HUD_LAYOUTS, type HudLayout } from './br-screens.ts';
import type { BrandKit } from './templates.ts';

export type StageKind = 'valorant' | 'br';
/** The controls a stage can show; each place that uses a stage lists the ones that make sense there. */
export type StageControl = 'layout' | 'look' | 'backdrop' | 'moments' | 'sample' | 'brand';
export type StageLook = 'full' | 'band';
export type StageBackdrop = 'game' | 'clear';

export const STAGE_LAYOUTS: Array<[HudLayout, string]> = HUD_LAYOUTS.map((l) => [l, l[0]!.toUpperCase() + l.slice(1)]);
export const STAGE_LOOKS: Array<[StageLook, string]> = [['full', 'Full screen'], ['band', 'Overlay bar']];
export const STAGE_BACKDROPS: Array<[StageBackdrop, string]> = [['game', 'Game'], ['clear', 'Clear']];
export const STAGE_SPEEDS = [1, 2, 4] as const;

/** Moments the sample can show. PUBG MOBILE's are the HUD's own; Valorant's are the sample-state helpers in `core/hud.js`. */
export const STAGE_MOMENTS: Record<StageKind, Array<[string, string]>> = {
  br: [['elim', 'Team eliminated'], ['first.blood', 'First blood'], ['final.teams', 'Final teams']],
  valorant: [['fb', 'First blood'], ['spike', 'Spike planted'], ['ace', 'Ace']],
};

/** A PUBG MOBILE sample game is 20 minutes of made-up play (core/br.js `SAMPLE_MS`); the stage opens at 11:24. */
export const BR_SAMPLE_MS = 20 * 60 * 1000;
export const BR_SAMPLE_START = 684_000;
/** The Valorant sample round (engine `test-round.json`) is 38 s when the engine has not said. */
export const VALORANT_SAMPLE_MS = 38_140;

export function clockText(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Controls that make sense for a stage, in the order the bar shows them. */
export function barControls(kind: StageKind, wanted: readonly StageControl[], o: { hasBand: boolean; hasBrand: boolean; hasLayouts: boolean }): StageControl[] {
  return (['layout', 'look', 'backdrop', 'brand', 'moments', 'sample'] as StageControl[]).filter((c) => {
    if (!wanted.includes(c)) return false;
    if (c === 'layout') return kind === 'br' && o.hasLayouts;
    if (c === 'look') return o.hasBand;
    return true;
  });
}

// ── messages to the page ──

export interface StageBrand extends Partial<BrandKit> { primary: string; emblem?: string }
export type StageSet = { layout?: HudLayout; moment?: string | null; brand?: StageBrand | null; sample?: boolean; speed?: number };
export const stageSet = (key: string, set: StageSet) => ({ type: 'AIR_PREVIEW_SET' as const, key, set });
export const stagePlay = (key: string, playing: boolean, speed: number) => ({ type: 'AIR_PREVIEW_PLAY' as const, key, playing, speed });
export const stageSeek = (key: string, ms: number) => ({ type: 'AIR_PREVIEW_SEEK' as const, key, ms });

/** The event's brand as the page takes it (`previewControl`): the kit, and the event logo as an Air upload. */
export function stageBrand(kit: BrandKit | null | undefined, logo: string | null | undefined): StageBrand | null {
  if (!kit) return null;
  return { ...kit, ...(logo && /^\/air-assets\/[0-9a-f-]{36}$/i.test(logo) ? { emblem: logo } : {}) };
}

/** What a page tells the stage about its clock (`AIR_PREVIEW_POS`). */
export interface StagePos { pos: number; dur: number; playing: boolean; speed: number }
export function parseStagePos(data: unknown): StagePos | null {
  const d = data as Record<string, unknown> | null;
  if (!d || d.type !== 'AIR_PREVIEW_POS') return null;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const pos = n(d.pos), dur = n(d.dur);
  if (pos === null || dur === null || dur <= 0) return null;
  return { pos: Math.max(0, Math.min(dur, pos)), dur, playing: d.playing === true, speed: n(d.speed) ?? 1 };
}

/** A page's round number, sent while it follows a room (`AIR_PREVIEW_INFO`). */
export function parseStageRound(data: unknown): number | null {
  const d = data as Record<string, unknown> | null;
  return d && d.type === 'AIR_PREVIEW_INFO' && typeof d.round === 'number' && Number.isFinite(d.round) && d.round > 0 ? Math.floor(d.round) : null;
}

/** The key that lets this stage drive its page: one random value per stage, put in the page address and every message. */
export const newStageKey = () => `st${Math.random().toString(36).slice(2, 12)}`;

/**
 * A stage's page address: the page Air would preview anyway, with the stage's key, a transparent page (the stage draws the
 * backdrop) and, for a graphic fed by a room, `follow=1` so the page follows that room read only. Preview pages only.
 */
export function stageUrl(base: string, o: { key: string; follow?: boolean }): string {
  const u = new URL(base);
  u.searchParams.set('preview', '1');
  u.searchParams.set('editorKey', o.key);
  u.searchParams.set('clear', '1');
  if (o.follow) u.searchParams.set('follow', '1'); else u.searchParams.delete('follow');
  return u.toString();
}

/** What a toggled moment button asks the page for: pressing the chosen one again clears it. */
export const nextMoment = (current: string | null, pressed: string): string | null => (current === pressed ? null : pressed);
