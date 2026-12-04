// The OBS scenes Air builds (3 Dec redesign, stage S4): the Standard template, the same for both games, always three
// scenes. Live = your game picture at the bottom, then the in-game HUD, then the graphics that go over the game.
// Full screen = the full-screen graphics. Break = Starting soon / Break and the event's sponsor videos.
// The scenes Air built before (Gameplay, Desk, Replay, Game feed, Break windows, Desk cameras) are `OLD_SCENES`: Air
// only knows them to tidy them up, never to build them.

/** Every scene and source Air adds to OBS starts with this, so a crew can tell them apart at a glance. */
export const PREFIX = 'ESPORTRA · ';
/** The prefix before 12 November 2026. Air renames its own scenes and sources from it in place. */
export const LEGACY_PREFIX = 'Esportra · ';

// ── the Standard template ──

export const STANDARD_KEYS = ['live', 'fullscreen', 'break'] as const;
export type StandardKey = (typeof STANDARD_KEYS)[number];

export interface StandardDef {
  key: StandardKey;
  name: string;
  /** Its name before the Standard template, renamed in place when Air finds it (its crew-free contents come along). */
  formerly?: string;
  label: string;
  /** When the producer switches to it, in plain words (Go live's list). */
  use: string;
}

export const STANDARD: Record<StandardKey, StandardDef> = {
  live: { key: 'live', name: `${PREFIX}Live`, label: 'Live', use: 'the match' },
  fullscreen: { key: 'fullscreen', name: `${PREFIX}Full screen`, formerly: `${LEGACY_PREFIX}Fullscreen`, label: 'Full screen', use: 'intro, results, standings' },
  break: { key: 'break', name: `${PREFIX}Break`, formerly: `${LEGACY_PREFIX}Holding`, label: 'Break', use: 'between games' },
};

export const standardNames = (): string[] => STANDARD_KEYS.map((k) => STANDARD[k].name);

/** The browser sources and their ids in the Standard template (ids keep the names Air has always used, so a rebuild reuses them). */
export const SOURCE_IDS = { hud: 'in-game', over: 'fullscreen-over-game', host: 'fullscreen', breakPage: 'holding' } as const;
export const SOURCE_TITLES: Record<string, string> = {
  [SOURCE_IDS.hud]: 'In-game HUD',
  [SOURCE_IDS.over]: 'Full screen over game',
  [SOURCE_IDS.host]: 'Full screen graphics',
  [SOURCE_IDS.breakPage]: 'Holding',
};

export const sourceName = (title: string) => `${PREFIX}${title}`;
export const legacySourceName = (title: string) => `${LEGACY_PREFIX}${title}`;
/** The browser-source names of the Standard template, whichever prefix they have. */
export const STANDARD_INPUTS = new Set(Object.values(SOURCE_TITLES));

/** True for anything Air named, now or before the rename. */
export const isAirName = (name: string) => name.startsWith(PREFIX) || name.startsWith(LEGACY_PREFIX);
/** The part after the prefix, for labels. */
export const shortName = (name: string) => name.replace(PREFIX, '').replace(LEGACY_PREFIX, '');

// ── what Air built before ──

export type OldSceneKey = 'holding' | 'gameplay' | 'fullscreen' | 'replay' | 'casters';
/** The scene a graphic belonged to in the earlier layouts. `Screen.scene` still carries it in saved shows (additive; it builds nothing now). */
export type SceneKey = OldSceneKey;

interface OldScene { key: OldSceneKey; name: string; label: string }
/** Scenes Air created in earlier layouts, by key (both prefixes are matched by `isOldScene`). */
export const OLD_SCENES: Record<OldSceneKey, OldScene> = {
  holding: { key: 'holding', name: `${PREFIX}Break`, label: 'Break' },
  gameplay: { key: 'gameplay', name: `${PREFIX}Gameplay`, label: 'Gameplay' },
  fullscreen: { key: 'fullscreen', name: `${PREFIX}Full screen`, label: 'Full screen' },
  replay: { key: 'replay', name: `${PREFIX}Replay`, label: 'Replay' },
  casters: { key: 'casters', name: `${PREFIX}Desk`, label: 'Desk' },
};

/** Titles of the scenes that no longer exist in the Standard template (matched under both prefixes). */
const OLD_SCENE_TITLES = ['Gameplay', 'Desk', 'Replay', 'Game feed', 'Break window 1', 'Break window 2', 'Desk camera 1', 'Desk camera 2', 'Casters', 'Caster cam 1', 'Caster cam 2'];
export const isOldScene = (name: string) => isAirName(name) && OLD_SCENE_TITLES.includes(shortName(name));

/** Titles of browser sources Air made in earlier layouts and the Standard template no longer uses. */
const OLD_INPUT_TITLES = ['Ticker', 'Stinger (live)', 'Replay bug', 'Casters', 'Full screen over desk'];
export const isOldInput = (name: string) => isAirName(name) && (OLD_INPUT_TITLES.includes(shortName(name)) || shortName(name).startsWith('Camera · '));

// ── the program monitor ──

/** A page drawn in a preview of a scene; `over` = the full-screen host showing only overlay bar versions. */
export interface ScenePage { overlay: string; over?: boolean }

/**
 * The Air pages that are in an OBS scene (see `planStandard` in `src/main/scene-plan.ts`), so a preview of OBS program
 * draws only what that scene really shows. `null` for a scene that is not Air's (the crew's own); without OBS (no
 * scene) the sample is the HUD with overlay bars over the game. A scene from an earlier layout still counts as Air's.
 */
export function pagesForScene(sceneName: string | null, screens: Array<{ id: string; overlay: string; scene: SceneKey; enabled: boolean; hosted?: boolean }>): ScenePage[] | null {
  const host = screens.find((x) => x.id === 'fullscreen' && x.enabled);
  if (sceneName === null) return [{ overlay: 'ingame' }, { overlay: 'fullscreen', over: true }];
  const title = isAirName(sceneName) ? shortName(sceneName) : '';
  if (title === 'Live') return [{ overlay: 'ingame' }, ...(host ? [{ overlay: 'fullscreen', over: true }] : [])];
  if (title === 'Full screen' || title === 'Fullscreen') return [{ overlay: 'fullscreen' }];
  if (title === 'Break' || title === 'Holding') return [{ overlay: 'holding' }];
  // Earlier layouts: the scene's own graphics, the host over the game or the desk.
  const key = (Object.keys(OLD_SCENES) as OldSceneKey[]).find((k) => shortName(OLD_SCENES[k].name) === title || (k === 'casters' && title === 'Casters'));
  if (!key) return null;
  const pages: ScenePage[] = screens.filter((x) => x.scene === key && x.enabled && !x.hosted).map((x) => ({ overlay: x.overlay }));
  if (host && (key === 'gameplay' || key === 'casters')) pages.push({ overlay: 'fullscreen', over: true });
  return pages;
}
