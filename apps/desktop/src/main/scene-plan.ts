// What Air builds in OBS, as plain data (Standard template, 3 Dec): the same three scenes for a match and for a lobby.
//   ESPORTRA · Live        your game picture (the producer's pick), the in-game HUD, the graphics over the game
//   ESPORTRA · Full screen the full-screen host
//   ESPORTRA · Break       Starting soon / Break, and the event's sponsor videos (hidden, looping)
// A pure function of four page addresses, the sponsors and the pick, so it can be checked without OBS.
import { SOURCE_IDS, SOURCE_TITLES, STANDARD, legacySourceName, sourceName } from '../shared/scenes.ts';
import { lobbyPage } from '../shared/br-screens.ts';
import type { OnAir } from '../shared/model.ts';
import type { Screen } from '../shared/api.ts';
import type { BuildScene } from './scene-build.ts';
import type { VmixPage } from '../shared/vmix.ts';

/** The four Air pages the Standard template needs. */
export interface StandardPages {
  /** The in-game HUD. */
  hud: string;
  /** The full-screen host, showing every full-screen graphic as it is taken. */
  host: string;
  /** The same host over the game: only the over-the-game (overlay bar) versions show. */
  over: string;
  /** Starting soon, Break and Ending. */
  breakPage: string;
}

export interface StandardInput {
  pages: StandardPages;
  /** The event's sponsors; those with a video get a hidden loop in Break. */
  sponsors: OnAir['sponsors'];
  /** The existing OBS input the producer picked as the game picture (null: none yet; the scene is built without it). */
  capture: string | null;
}

const FULL = { x: 0, y: 0, width: 1920, height: 1080 };

export function planStandard({ pages, sponsors, capture }: StandardInput): BuildScene[] {
  const src = (id: string, url: string) => {
    const title = SOURCE_TITLES[id]!;
    return { id, inputName: sourceName(title), formerly: legacySourceName(title), url, frame: FULL, enabled: true };
  };
  return [
    {
      name: STANDARD.live.name,
      sources: [src(SOURCE_IDS.hud, pages.hud), src(SOURCE_IDS.over, pages.over)],
      capture: { inputName: capture },
    },
    { name: STANDARD.fullscreen.name, formerly: STANDARD.fullscreen.formerly, sources: [src(SOURCE_IDS.host, pages.host)] },
    {
      name: STANDARD.break.name,
      formerly: STANDARD.break.formerly,
      sources: [
        src(SOURCE_IDS.breakPage, pages.breakPage),
        ...sponsors.filter((x) => x.video).map((x) => ({ id: `sponsor:${x.id}`, inputName: sourceName(`Sponsor video · ${x.name}`), kind: 'media' as const, url: x.video, frame: FULL, enabled: false })),
      ],
    },
  ];
}

/** A match's pages: each is the output of its Air screen (`/o/<uuid>`), so they follow the selected match. */
export function matchPages(port: number, host: string, screens: Screen[]): StandardPages {
  const at = (id: string) => `http://${host}:${port}/o/${screens.find((x) => x.id === id)?.outputId ?? ''}`;
  return { hud: at('in-game'), host: at('fullscreen'), over: `${at('fullscreen')}?over=1`, breakPage: at('holding') };
}

/** A lobby's pages, from `lobbyPage`, the function Live's Sources drawer uses, so they follow the lobby. */
export function lobbyPages(port: number, code: string, host?: string): StandardPages {
  return {
    hud: lobbyPage(port, code, 'br-hud', '', host),
    host: lobbyPage(port, code, 'fullscreen', '', host),
    over: lobbyPage(port, code, 'fullscreen', '&over=1', host),
    breakPage: lobbyPage(port, code, 'fullscreen', '&only=br-lobby&always=1&style=full', host),
  };
}

/** Drift: what Air put in its own scenes that is no longer there (deleted or renamed in OBS since). Scenes not in OBS are left to the missing-scenes check. */
export function sourcesMissing(plan: BuildScene[], items: Record<string, string[]>): string[] {
  return plan.flatMap((scene) => {
    const have = items[scene.name];
    if (!have) return [];
    return [...scene.sources.map((x) => x.inputName), ...(scene.capture?.inputName ? [scene.capture.inputName] : [])].filter((n) => !have.includes(n));
  });
}

/** What each page is called in vMix: the same four as the OBS sources, in the producer's words. */
const VMIX_TITLES: Record<string, { label: string; title: string }> = {
  [SOURCE_IDS.hud]: { label: 'In-game HUD', title: 'HUD' },
  [SOURCE_IDS.over]: { label: 'Over the game', title: 'Over' },
  [SOURCE_IDS.host]: { label: 'Full screen', title: 'Full screen' },
  [SOURCE_IDS.breakPage]: { label: 'Break', title: 'Break' },
};

/**
 * The four Air pages a vMix show needs: the HUD, the graphics over the game, the full-screen host and Break (the
 * browser sources of the Standard template; sponsor video files are not pages). The input is titled `ESPORTRA · <name>`.
 */
export function vmixPages(plan: BuildScene[]): VmixPage[] {
  const seen = new Set<string>();
  return plan.flatMap((scene) => scene.sources
    .filter((x) => x.kind !== 'media' && !seen.has(x.id) && !!seen.add(x.id))
    .map((x) => ({ id: x.id, label: VMIX_TITLES[x.id]?.label ?? x.inputName, name: sourceName(VMIX_TITLES[x.id]?.title ?? x.inputName), url: x.url })));
}
