// Tidy up old Air scenes (3 Dec, S4): earlier layouts of Air put more in OBS (Gameplay, Desk, Replay, Game feed, Break
// windows, Desk cameras, the graphics only they used). The Standard template does not use them. Tidy up lists what Air
// made, the producer confirms, and only those go. It never touches a crew scene or input, a scene that holds the crew's
// own sources (a game picture they put in Game feed, a camera in a Desk camera scene), or an input another scene uses.
import { STANDARD_INPUTS, isAirName, isOldInput, isOldScene, shortName } from '../shared/scenes.ts';
import type { Owned } from './scene-build.ts';
import type { ObsSocket } from './obs-types.ts';

/** What is in OBS now: each scene's items (by source name) and each input's kind. */
export interface ObsInventory { scenes: Record<string, string[]>; inputs: Record<string, string> }

export interface TidyPlan {
  /** Air-made scenes of an earlier layout that hold nothing of the crew's. */
  scenes: string[];
  /** Air-made browser sources of an earlier layout that nothing else uses. */
  inputs: string[];
  /** Left alone, and why. */
  kept: Array<{ name: string; why: string }>;
}

/** What is old in this OBS and safe to remove. Pure: `owned` says which scenes Air itself created. */
export function planTidy(inv: ObsInventory, owned: Owned): TidyPlan {
  const kept: TidyPlan['kept'] = [];
  const scenes: string[] = [];
  for (const name of Object.keys(inv.scenes)) {
    if (!isOldScene(name) || !owned.scenes[name]) continue; // not Air's: never listed, never touched
    if (inv.scenes[name]!.every((item) => isAirName(item))) scenes.push(name);
    else kept.push({ name, why: 'It holds your own sources.' });
  }
  const going = new Set(scenes);
  const used = new Set(Object.entries(inv.scenes).filter(([name]) => !going.has(name)).flatMap(([, items]) => items));
  const inputs: string[] = [];
  for (const [name, kind] of Object.entries(inv.inputs)) {
    if (!isOldInput(name) || kind !== 'browser_source' || STANDARD_INPUTS.has(shortName(name))) continue;
    if (used.has(name)) kept.push({ name, why: 'Another scene still uses it.' });
    else inputs.push(name);
  }
  return { scenes, inputs, kept };
}

/** How many things Tidy up would remove, for the chip on the OBS page. */
export const tidyCount = (p: TidyPlan) => p.scenes.length + p.inputs.length;

/** Reads every scene's items and every input's kind. */
export async function readInventory(socket: ObsSocket): Promise<ObsInventory> {
  const call = (name: string, data?: Record<string, unknown>) => socket.call(name, data);
  const [sceneList, inputList] = await Promise.all([call('GetSceneList'), call('GetInputList')]);
  const scenes: Record<string, string[]> = {};
  await Promise.all((sceneList.scenes ?? []).map(async (s: { sceneName: string }) => {
    const list = await call('GetSceneItemList', { sceneName: s.sceneName }).catch(() => null);
    scenes[s.sceneName] = (list?.sceneItems ?? []).map((i: { sourceName: string }) => i.sourceName);
  }));
  const inputs: Record<string, string> = {};
  for (const i of inputList.inputs ?? []) inputs[i.inputName] = i.inputKind;
  return { scenes, inputs };
}

/** The plan for the OBS that is connected now (read fresh: what the producer confirms is what goes). */
export async function tidyPlanOf(socket: ObsSocket, owned: Owned): Promise<TidyPlan> {
  return planTidy(await readInventory(socket), owned);
}

/** Removes what the plan lists, planned again from OBS as it is now. Refuses while OBS streams or records. */
export async function tidyUp(options: { socket: ObsSocket; owned: Owned; saveOwned: (owned: Owned) => void }): Promise<TidyPlan> {
  const { socket } = options;
  const [stream, record] = await Promise.all([socket.call('GetStreamStatus'), socket.call('GetRecordStatus')]);
  if (stream.outputActive !== false || record.outputActive !== false) throw new Error('Stop streaming and recording in OBS before tidying up, so nothing on air changes.');
  const plan = await tidyPlanOf(socket, options.owned);
  const owned: Owned = { scenes: { ...options.owned.scenes } };
  for (const sceneName of plan.scenes) {
    await socket.call('RemoveScene', { sceneName });
    delete owned.scenes[sceneName];
    options.saveOwned({ scenes: { ...owned.scenes } });
  }
  for (const inputName of plan.inputs) await socket.call('RemoveInput', { inputName });
  return plan;
}
