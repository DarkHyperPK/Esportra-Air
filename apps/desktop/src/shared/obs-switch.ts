// Autopilot switches Air's scenes (17 Dec, redesign stage S6): opt-in, off by default, saved per show (by event id).
// Pure decisions only; src/main/obs-switch.ts does the OBS calls. Air uses SetCurrentProgramScene for its own three
// scenes and for nothing else: it never switches while OBS is on a scene Air does not own, never during a producer's
// Take (only autopilot steps call it), and it never streams or records.
import { STANDARD, standardNames } from './scenes.ts';

export type SwitchTarget = 'live' | 'fullscreen' | 'break';

/** Which scene an autopilot step needs. `null` = no cut (an overlay bar version shows over the game in Live). */
export function targetOf(screen: string | null, style: 'full' | 'band' | undefined, game: 'valorant' | 'lobby'): SwitchTarget | null {
  if (!screen) return 'live';
  // Starting soon and Break are Break's own page (Valorant's `holding`, a lobby's `br-lobby`).
  if (screen === 'holding' || (game === 'lobby' && screen === 'br-lobby')) return 'break';
  if (game === 'valorant' && style === 'band') return null;
  return 'fullscreen';
}

export interface SwitchInput {
  /** The show's switch (off by default). */
  on: boolean;
  /** Where OBS is now, read from OBS just before (null: unknown or not connected). */
  program: string | null;
  /** The scenes OBS has. */
  scenes: string[];
  target: SwitchTarget;
  /** `back` returns to Live, but only from the scene Air itself cut to (`cutTo`): a cut by the crew is never undone. */
  back: boolean;
  cutTo: string | null;
}

export type SwitchSkip = 'off' | 'unknown' | 'crew' | 'already' | 'moved' | 'missing';
export type SwitchDecision = { do: 'switch'; scene: string } | { do: 'skip'; why: SwitchSkip };

export function decideSwitch(i: SwitchInput): SwitchDecision {
  if (!i.on) return { do: 'skip', why: 'off' };
  if (!i.program) return { do: 'skip', why: 'unknown' };
  const own = standardNames();
  // A crew scene is never touched, however long autopilot has been waiting.
  if (!own.includes(i.program)) return { do: 'skip', why: 'crew' };
  const scene = STANDARD[i.target].name;
  if (!i.scenes.includes(scene)) return { do: 'skip', why: 'missing' };
  if (i.back && i.cutTo !== i.program) return { do: 'skip', why: 'moved' };
  if (scene === i.program) return { do: 'skip', why: 'already' };
  return { do: 'switch', scene };
}

export const SKIP_TEXT: Record<SwitchSkip, string> = {
  off: '',
  unknown: '',
  crew: 'OBS is on a scene that is not Air’s, so autopilot left the scene alone',
  already: '',
  moved: '',
  missing: 'That scene is not in OBS (Set up OBS), so autopilot did not switch',
};

/** Reads what was saved: event ids with a true switch; anything odd is dropped (older saves have none). */
export function validSceneSwitch(raw: unknown): Record<string, true> {
  const out: Record<string, true> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) if (v === true && id.length > 0 && id.length <= 80) out[id] = true;
  return out;
}
