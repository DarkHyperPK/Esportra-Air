// Builds Air's scenes in OBS (Standard template, 3 Dec): Live, Full screen and Break.
//
// Air only ever creates and updates what it owns: its three scenes and the browser sources in them. The producer's own
// game picture is an input that already exists in OBS: Air puts that input into Live as a scene item and never creates,
// renames, edits or removes the input. It never switches, streams or records.
// Ported and extended from src/obs-template-push.js (collision and live-output checks).

import type { ObsSocket } from './obs-types.ts';

export interface BuildSource {
  /** Stable key (the screen id). */
  id: string;
  inputName: string;
  /** The input's name before a rename; Air renames its own input in place. */
  formerly?: string;
  /** A graphic page (browser source, the default) or a video file on this PC (media source, looping). */
  kind?: 'browser' | 'media';
  /** browser: the page; media: the file path. */
  url: string;
  frame: { x: number; y: number; width: number; height: number };
  enabled: boolean;
}

export interface BuildScene {
  name: string;
  formerly?: string;
  sources: BuildSource[];
  /** The producer's game picture: an existing OBS input put at the bottom of this scene (Live only). `inputName` null = none picked. */
  capture?: { inputName: string | null };
}

/** What Air has created in OBS, so re-installing only touches its own things. */
export interface Owned {
  scenes: Record<string, { items: Record<string, { sceneItemId: number; geometry: string; /** capture: the input this item shows */ source?: string }> }>;
}

export const emptyOwned = (): Owned => ({ scenes: {} });

const FULL = { x: 0, y: 0, width: 1920, height: 1080 };
const geometry = (f: { x: number; y: number; width: number; height: number }) => JSON.stringify([f.x, f.y, f.width, f.height]);
const transform = (f: { x: number; y: number; width: number; height: number }, bounds: string) => ({
  positionX: f.x, positionY: f.y, alignment: 5, boundsAlignment: 5, boundsType: bounds, boundsWidth: f.width, boundsHeight: f.height,
});
/** The game picture fits the 1920×1080 canvas whole, centred (a 4:3 picture keeps its shape). */
const fitTransform = () => ({ positionX: 0, positionY: 0, alignment: 5, boundsAlignment: 0, boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsWidth: FULL.width, boundsHeight: FULL.height });

const kindOf = (source: BuildSource) => (source.kind === 'media' ? 'ffmpeg_source' : 'browser_source');
const settingsOf = (source: BuildSource) => (source.kind === 'media'
  // A sponsor loop: plays from the start whenever the producer shows it, and loops until hidden.
  ? { local_file: source.url, looping: true, restart_on_activate: true, close_when_inactive: true }
  : { url: source.url, width: 1920, height: 1080, fps: 60, reroute_audio: false, shutdown: false });

/** Air made this graphic source if it recorded a scene item for that id in any of its scenes (a rebuild may move it between scenes). */
const ownsSource = (owned: Owned, id: string) => Object.values(owned.scenes).some((s) => s.items[`src:${id}`]);

type Call = (name: string, data?: Record<string, unknown>) => Promise<any>;

/** Puts the picked game picture at the bottom of its scene, or takes Air's earlier one out. Only the scene item; never the input. */
async function placeCapture(call: Call, scene: BuildScene, inputs: Map<string, { inputKind: string }>, mine: Owned['scenes'][string]): Promise<string | null> {
  if (!scene.capture) return null;
  const wanted = scene.capture.inputName && inputs.has(scene.capture.inputName) ? scene.capture.inputName : null;
  const prev = mine.items.capture;
  if (prev && prev.source !== wanted) {
    await call('RemoveSceneItem', { sceneName: scene.name, sceneItemId: prev.sceneItemId }).catch(() => {});
    delete mine.items.capture;
  }
  if (!wanted) return scene.capture.inputName;
  const items: Array<{ sourceName: string; sceneItemId: number }> = (await call('GetSceneItemList', { sceneName: scene.name })).sceneItems ?? [];
  // Already in the scene (Air's earlier item, or one the producer placed): leave it where it is.
  const present = items.find((i) => i.sourceName === wanted);
  if (present) {
    if (prev?.source === wanted) mine.items.capture = { ...prev, sceneItemId: present.sceneItemId };
    return null;
  }
  const made = await call('CreateSceneItem', { sceneName: scene.name, sourceName: wanted, sceneItemEnabled: true });
  if (!Number.isInteger(made.sceneItemId)) throw new Error('OBS did not confirm the game picture. Try again.');
  await call('SetSceneItemIndex', { sceneName: scene.name, sceneItemId: made.sceneItemId, sceneItemIndex: 0 });
  await call('SetSceneItemTransform', { sceneName: scene.name, sceneItemId: made.sceneItemId, sceneItemTransform: fitTransform() });
  mine.items.capture = { sceneItemId: made.sceneItemId, geometry: geometry(FULL), source: wanted };
  return null;
}

export async function buildScenes(options: { socket: ObsSocket; scenes: BuildScene[]; owned: Owned; saveOwned: (owned: Owned) => void }) {
  const { socket, saveOwned } = options;
  const call: Call = (name, data) => socket.call(name, data);
  const [stream, record, sceneList, inputList] = await Promise.all(['GetStreamStatus', 'GetRecordStatus', 'GetSceneList', 'GetInputList'].map((n) => call(n)));
  if (stream.outputActive !== false || record.outputActive !== false) {
    throw new Error('Stop streaming and recording in OBS before adding or updating Esportra scenes, so nothing on air reloads.');
  }
  const existing = new Set<string>((sceneList.scenes ?? []).map((s: { sceneName: string }) => s.sceneName));
  const inputs = new Map<string, { inputKind: string }>((inputList.inputs ?? []).map((i: { inputName: string; inputKind: string }) => [i.inputName, i]));
  const owned: Owned = { scenes: { ...options.owned.scenes } };

  // Names Air used before: rename its own scenes and inputs in place, so nothing is duplicated and
  // anything the crew placed inside them stays. Only things Air created are touched.
  for (const scene of options.scenes) {
    const before = scene.formerly;
    if (before && !existing.has(scene.name) && existing.has(before) && owned.scenes[before]) {
      await call('SetSceneName', { sceneName: before, newSceneName: scene.name });
      existing.delete(before);
      existing.add(scene.name);
      owned.scenes[scene.name] = owned.scenes[before]!;
      delete owned.scenes[before];
      options.saveOwned({ scenes: { ...owned.scenes } });
    }
    for (const source of scene.sources) {
      const old = source.formerly;
      if (!old || inputs.has(source.inputName) || !inputs.has(old) || !ownsSource(owned, source.id)) continue;
      await call('SetInputName', { inputName: old, newInputName: source.inputName });
      inputs.set(source.inputName, inputs.get(old)!);
      inputs.delete(old);
    }
  }

  // Preflight every collision before creating anything. OBS keeps scenes and inputs in one list of
  // names, so a scene can't take an input's name and an input can't take a scene's.
  const planned = new Set(options.scenes.map((scene) => scene.name));
  for (const name of planned) {
    if (!existing.has(name) && inputs.has(name)) throw new Error(`OBS already has a source called “${name}”. Rename it in OBS, then set up the scenes again.`);
  }
  for (const scene of options.scenes) {
    for (const source of scene.sources) {
      if (planned.has(source.inputName) || existing.has(source.inputName)) throw new Error(`The graphic “${source.inputName}” has the same name as a scene. Rename that scene in OBS.`);
    }
  }
  for (const scene of options.scenes) {
    if (existing.has(scene.name) && !owned.scenes[scene.name]) throw new Error(`OBS already has a scene called “${scene.name}” that Air did not create. Rename it in OBS.`);
    for (const source of scene.sources) {
      const input = inputs.get(source.inputName);
      if (input && (!ownsSource(owned, source.id) || input.inputKind !== kindOf(source))) throw new Error(`The OBS source “${source.inputName}” already exists. Rename it in OBS.`);
    }
  }

  const created: string[] = [];
  const own = (sceneName: string) => (owned.scenes[sceneName] ??= { items: {} });
  const save = () => saveOwned({ scenes: { ...owned.scenes } });
  let captureMissing: string | null = null;

  for (const scene of options.scenes) {
    if (!existing.has(scene.name)) {
      await call('CreateScene', { sceneName: scene.name });
      created.push(scene.name);
    }
    own(scene.name);
    save();

    for (const source of scene.sources) {
      const key = `src:${source.id}`;
      const mine = own(scene.name).items[key];
      let sceneItemId: number | undefined = mine?.sceneItemId;
      const items = (await call('GetSceneItemList', { sceneName: scene.name })).sceneItems ?? [];
      const present = items.find((i: { sourceName: string }) => i.sourceName === source.inputName);
      // A scene or item created now has no transform yet, whatever Air recorded before.
      const fresh = !inputs.has(source.inputName) || present === undefined;
      if (!inputs.has(source.inputName)) {
        const made = await call('CreateInput', {
          sceneName: scene.name, inputName: source.inputName, inputKind: kindOf(source), inputSettings: settingsOf(source),
          sceneItemEnabled: source.enabled,
        });
        sceneItemId = made.sceneItemId;
        inputs.set(source.inputName, { inputKind: kindOf(source) });
      } else {
        const settings = await call('GetInputSettings', { inputName: source.inputName });
        const field = source.kind === 'media' ? 'local_file' : 'url';
        if (settings.inputSettings?.[field] !== source.url) await call('SetInputSettings', { inputName: source.inputName, inputSettings: { [field]: source.url }, overlay: true });
        sceneItemId = present?.sceneItemId ?? (await call('CreateSceneItem', { sceneName: scene.name, sourceName: source.inputName, sceneItemEnabled: source.enabled })).sceneItemId;
      }
      if (!Number.isInteger(sceneItemId)) throw new Error('OBS did not confirm the graphics source. Try again.');
      // Re-installing keeps layout edits made directly in OBS unless Air's own layout changed.
      if (fresh || mine?.geometry !== geometry(source.frame)) {
        await call('SetSceneItemTransform', { sceneName: scene.name, sceneItemId, sceneItemTransform: transform(source.frame, 'OBS_BOUNDS_STRETCH') });
      }
      own(scene.name).items[key] = { sceneItemId: sceneItemId as number, geometry: geometry(source.frame) };
      save();
    }

    // Things Air placed in this scene earlier that this build no longer has (a graphic of an older layout, a nested
    // scene such as the Break windows): take out only Air's own scene items. Inputs and nested scenes stay (Tidy up).
    const wanted = new Set(scene.sources.map((s) => `src:${s.id}`));
    for (const [key, item] of Object.entries(own(scene.name).items)) {
      if (!(key.startsWith('src:') && !wanted.has(key)) && !key.startsWith('slot:')) continue;
      await call('RemoveSceneItem', { sceneName: scene.name, sceneItemId: item.sceneItemId }).catch(() => {});
      delete own(scene.name).items[key];
      save();
    }

    captureMissing = (await placeCapture(call, scene, inputs, own(scene.name))) ?? captureMissing;
    save();
  }
  return { created, owned, captureMissing };
}
