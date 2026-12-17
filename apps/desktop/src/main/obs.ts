// OBS WebSocket (v5): one connection with live status, scene building and screenshots.
//
// Air installs its scenes and sources, reads which scene is on air, takes screenshots for the Live monitors and saves
// the replay buffer. It switches a scene only when the producer turned on "Autopilot switches Air's scenes" (17 Dec,
// S6; src/main/obs-switch.ts), and then only between its own three. Status mirrors
// what OBS reports through its events.

import { EventEmitter } from 'node:events';
import type { ObsSocket } from './obs-types.ts';
import { buildScenes, type BuildScene, type Owned } from './scene-build.ts';
import { tidyPlanOf, tidyUp, type TidyPlan } from './obs-tidy.ts';
import { captureInputs, type CaptureInput } from '../shared/obs-capture.ts';
import { isAirName } from '../shared/scenes.ts';

export type { ObsSocket } from './obs-types.ts';

export type TransitionKind = 'cut' | 'fade' | 'stinger' | 'other';

export interface TransitionInfo {
  name: string;
  kind: TransitionKind;
}

export interface ObsStatus {
  state: 'disconnected' | 'connecting' | 'connected' | 'error';
  error: string | null;
  version: string | null;
  collection: string | null;
  studioMode: boolean;
  programScene: string | null;
  previewScene: string | null;
  scenes: string[];
  /** The capture inputs OBS has (game, window, display, capture card or camera): the choices for the game picture. */
  captures: CaptureInput[];
  /** Inputs named like Air's (name → OBS kind), to notice old ones Tidy up can remove. */
  airInputs: Record<string, string>;
  transitions: TransitionInfo[];
  currentTransition: string | null;
  transitionActive: boolean;
  replayBufferActive: boolean | null;
  /** What is inside each of Air's own scenes (source names), to notice what changed in OBS since Air built them. */
  items: Record<string, string[]>;
}

const KINDS: Record<string, TransitionKind> = { cut_transition: 'cut', fade_transition: 'fade', obs_stinger_transition: 'stinger' };
const BACKOFF_MS = [1000, 2000, 4000, 8000, 10000];

const initial = (): ObsStatus => ({
  state: 'disconnected', error: null, version: null, collection: null, studioMode: false, programScene: null, previewScene: null,
  scenes: [], captures: [], airInputs: {}, transitions: [], currentTransition: null, transitionActive: false, replayBufferActive: null, items: {},
});

const SETTINGS = 'OBS › Tools › WebSocket Server Settings';

/** Why connecting failed, in the producer's words, from what the OBS library reports. */
export function whyNotConnected(error: unknown, host: string, port: number): { message: string; auth: boolean } {
  const code = (error as { code?: unknown })?.code;
  const text = String((error as Error)?.message ?? error ?? '');
  const where = `${host}, port ${port}`;
  if (code === 4009 || /auth/i.test(text)) return { auth: true, message: `OBS rejected the password. Copy it from ${SETTINGS} › Show Connect Info.` };
  if (code === 4010) return { auth: false, message: 'This OBS is too old for Air. Update OBS to version 28 or newer (its WebSocket server is built in).' };
  if (/ECONNREFUSED/.test(text)) return { auth: false, message: `Nothing is answering on ${where}. Open OBS, then in ${SETTINGS} tick Enable WebSocket server and check the port is ${port}.` };
  if (/ENOTFOUND|EAI_AGAIN/.test(text)) return { auth: false, message: `No computer called ${host} was found. Use the OBS computer’s IP address (shown in ${SETTINGS} › Show Connect Info).` };
  if (/ETIMEDOUT|EHOSTUNREACH|ENETUNREACH/.test(text)) return { auth: false, message: `Could not reach ${where}. Check that both PCs are on the same network and that Windows Firewall allows OBS.` };
  return { auth: false, message: `Could not reach OBS on ${where}. Check that OBS is open and ${SETTINGS} › Enable WebSocket server is ticked.${text ? ` (${text})` : ''}` };
}

export class ObsLink extends EventEmitter {
  status: ObsStatus = initial();
  private socket: ObsSocket | null = null;
  private readonly create: () => ObsSocket;
  private args: { host: string; port: number; password: string } | null = null;
  private airScenes: string[] = [];
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private wantConnected = false;
  private readonly backoff: number[];

  constructor(create: () => ObsSocket, options: { backoffMs?: number[] } = {}) {
    super();
    this.create = create;
    this.backoff = options.backoffMs ?? BACKOFF_MS;
  }

  private update(patch: Partial<ObsStatus>) {
    this.status = { ...this.status, ...patch };
    this.emit('change');
  }

  get connected() {
    return this.status.state === 'connected';
  }

  /** Air's own scenes, whose contents are read on every refresh (drift: something removed in OBS). */
  watchScenes(sceneNames: string[]) {
    this.airScenes = sceneNames;
  }

  async connect(host: string, port: number, password: string) {
    await this.disconnect();
    if (!/^[a-zA-Z0-9.-]{1,253}$/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('Enter the OBS computer’s address and WebSocket port (OBS › Tools › WebSocket Server Settings).');
    }
    this.args = { host, port, password };
    this.wantConnected = true;
    this.attempt = 0;
    await this.open();
  }

  private async open() {
    const args = this.args;
    if (!args) return;
    const socket = this.create();
    this.socket = socket;
    this.update({ state: 'connecting', error: null });
    try {
      await socket.connect(`ws://${args.host}:${args.port}`, args.password || undefined, { rpcVersion: 1 });
    } catch (error) {
      this.socket = null;
      const { message, auth } = whyNotConnected(error, args.host, args.port);
      this.update({ state: 'error', error: message });
      this.scheduleReconnect(auth);
      throw new Error(message);
    }
    this.listen(socket);
    const version = await socket.call('GetVersion');
    this.update({ state: 'connected', error: null, version: version.obsVersion ?? null });
    this.attempt = 0;
    await this.refresh();
  }

  private listen(socket: ObsSocket) {
    const on = (event: string, fn: (e: any) => void) => socket.on(event, fn);
    on('CurrentProgramSceneChanged', (e) => this.update({ programScene: e.sceneName }));
    on('CurrentPreviewSceneChanged', (e) => this.update({ previewScene: e.sceneName }));
    on('StudioModeStateChanged', (e) => {
      this.update({ studioMode: !!e.studioModeEnabled, ...(e.studioModeEnabled ? {} : { previewScene: null }) });
      void this.refresh();
    });
    on('SceneTransitionStarted', () => this.update({ transitionActive: true }));
    on('SceneTransitionEnded', () => this.update({ transitionActive: false }));
    on('CurrentSceneTransitionChanged', (e) => this.update({ currentTransition: e.transitionName }));
    for (const event of ['SceneListChanged', 'SceneCreated', 'SceneRemoved', 'SceneNameChanged', 'InputCreated', 'InputRemoved', 'InputNameChanged', 'SceneItemCreated', 'SceneItemRemoved', 'ReplayBufferStateChanged', 'CurrentSceneCollectionChanged']) {
      on(event, () => this.scheduleRefresh());
    }
    on('ConnectionClosed', () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.update({ ...initial(), state: 'error', error: 'The connection to OBS was lost. Air reconnects automatically.' });
      this.scheduleReconnect(false);
    });
  }

  private scheduleRefresh() {
    if (this.refreshTimer) return;
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      void this.refresh();
    }, 120);
    this.refreshTimer.unref?.();
  }

  private scheduleReconnect(authFailure: boolean) {
    // A wrong password will not fix itself: stop and let the producer correct it.
    if (!this.wantConnected || authFailure || this.reconnectTimer) return;
    const delay = this.backoff[Math.min(this.attempt, this.backoff.length - 1)]!;
    this.attempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.open().catch(() => {
        // open() schedules the next attempt itself.
      });
    }, delay);
    this.reconnectTimer.unref?.();
  }

  async refresh() {
    const socket = this.socket;
    if (!socket) return;
    const call = (name: string) => socket.call(name).catch(() => null);
    try {
      const [scenes, inputs, transitions, studio, replay, collections] = await Promise.all([
        call('GetSceneList'), call('GetInputList'), call('GetSceneTransitionList'), call('GetStudioModeEnabled'), call('GetReplayBufferStatus'), call('GetSceneCollectionList'),
      ]);
      const studioMode = !!studio?.studioModeEnabled;
      const preview = studioMode ? await call('GetCurrentPreviewScene') : null;
      const present = new Set((scenes?.scenes ?? []).map((x: { sceneName: string }) => x.sceneName));
      const items: Record<string, string[]> = {};
      await Promise.all(this.airScenes.filter((n) => present.has(n)).map(async (n) => {
        const list = await socket.call('GetSceneItemList', { sceneName: n }).catch(() => null);
        if (list) items[n] = (list.sceneItems ?? []).map((i: { sourceName: string }) => i.sourceName);
      }));
      this.update({
        programScene: scenes?.currentProgramSceneName ?? this.status.programScene,
        previewScene: studioMode ? preview?.currentPreviewSceneName ?? null : null,
        studioMode,
        collection: collections?.currentSceneCollectionName ?? null,
        scenes: (scenes?.scenes ?? []).map((s: { sceneName: string }) => s.sceneName),
        captures: captureInputs(inputs?.inputs ?? []).filter((c) => !isAirName(c.name)),
        airInputs: Object.fromEntries((inputs?.inputs ?? []).filter((i: { inputName: string }) => isAirName(i.inputName)).map((i: { inputName: string; inputKind: string }) => [i.inputName, i.inputKind])),
        transitions: (transitions?.transitions ?? []).map((t: { transitionName: string; transitionKind: string }) => ({ name: t.transitionName, kind: KINDS[t.transitionKind] ?? 'other' })),
        currentTransition: transitions?.currentSceneTransitionName ?? null,
        // OBS answers 604 when its replay buffer is not configured; that reads as unavailable.
        replayBufferActive: replay ? !!replay.outputActive : null,
        items,
      });
    } catch {
      // A failed read keeps the last known status; ConnectionClosed reports real loss.
    }
  }

  async disconnect() {
    this.wantConnected = false;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    const socket = this.socket;
    this.socket = null;
    if (socket) await socket.disconnect().catch(() => {});
    this.update(initial());
  }

  // ── building ──

  async build(scenes: BuildScene[], owned: Owned, saveOwned: (owned: Owned) => void) {
    if (!this.socket) throw new Error('Connect to OBS first.');
    const result = await buildScenes({ socket: this.socket, scenes, owned, saveOwned });
    await this.refresh();
    return result;
  }

  /** What Tidy up would remove, read from OBS now. */
  async tidyPlan(owned: Owned): Promise<TidyPlan> {
    if (!this.socket) throw new Error('Connect to OBS first.');
    return tidyPlanOf(this.socket, owned);
  }

  /** Removes the old Air scenes and sources the plan lists (and nothing else). */
  async tidy(owned: Owned, saveOwned: (owned: Owned) => void): Promise<TidyPlan> {
    if (!this.socket) throw new Error('Connect to OBS first.');
    const plan = await tidyUp({ socket: this.socket, owned, saveOwned });
    await this.refresh();
    return plan;
  }

  // ── monitors ──

  /** A small JPEG of a scene as OBS renders it, or null. */
  async screenshot(sceneName: string | null, width = 480): Promise<string | null> {
    if (!this.socket || !sceneName) return null;
    try {
      const { imageData } = await this.socket.call('GetSourceScreenshot', {
        sourceName: sceneName, imageFormat: 'jpg', imageWidth: width, imageHeight: Math.round((width * 9) / 16), imageCompressionQuality: 55,
      });
      return typeof imageData === 'string' ? imageData : null;
    } catch {
      return null;
    }
  }

  /** Where OBS is now, asked of OBS itself (autopilot's scene switching reads it just before every cut). */
  async currentProgramScene(): Promise<string | null> {
    if (!this.socket || this.status.state !== 'connected') return null;
    const r = await this.socket.call('GetCurrentProgramScene');
    return typeof r?.currentProgramSceneName === 'string' ? r.currentProgramSceneName : null;
  }

  /** SetCurrentProgramScene: the only scene change Air ever makes, and only for autopilot (src/main/obs-switch.ts). */
  async cutToScene(sceneName: string): Promise<void> {
    if (!this.socket || this.status.state !== 'connected') throw new Error('OBS is not connected.');
    await this.socket.call('SetCurrentProgramScene', { sceneName });
  }

  /** The raw socket, for the replay helper. */
  get raw(): ObsSocket | null {
    return this.socket;
  }
}
