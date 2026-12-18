// The game picture (3 Dec, S4): the producer picks one of the capture inputs that already exist in OBS and Air puts
// it at the bottom of ESPORTRA · Live. Air never creates, renames, removes or edits that input.
//
// obs-websocket 5.x `GetInputList` answers `{inputs: [{inputName, inputKind, unversionedInputKind}]}`; the kind ids
// below are OBS's own (Windows: game_capture, window_capture, monitor_capture, dshow_input; macOS: display_capture,
// screen_capture, av_capture_input; Linux: xcomposite_input, xshm_input, pipewire-screen-capture-source, v4l2_input).
// Not checked against a real OBS here: a kind missing from the table just does not appear in the list.

export const CAPTURE_GROUPS = ['game', 'window', 'display', 'device'] as const;
export type CaptureGroup = (typeof CAPTURE_GROUPS)[number];
export const CAPTURE_GROUP_NAME: Record<CaptureGroup, string> = { game: 'Game', window: 'Window', display: 'Display', device: 'Capture card or camera' };

const KINDS: Record<string, CaptureGroup> = {
  game_capture: 'game',
  window_capture: 'window', xcomposite_input: 'window',
  monitor_capture: 'display', display_capture: 'display', screen_capture: 'display', xshm_input: 'display', 'pipewire-screen-capture-source': 'display',
  dshow_input: 'device', av_capture_input: 'device', av_capture_input_v2: 'device', v4l2_input: 'device',
};

/** Which group an OBS input kind belongs to, or null when it is not a capture kind (a version suffix such as `_v2` is ignored). */
export function captureGroup(kind: string | undefined | null): CaptureGroup | null {
  if (!kind) return null;
  return KINDS[kind] ?? KINDS[kind.replace(/_v\d+$/, '')] ?? null;
}

export interface CaptureInput { name: string; kind: string; group: CaptureGroup }

/** The capture inputs in an OBS `GetInputList` answer, in OBS's own order inside each group. */
export function captureInputs(inputs: Array<{ inputName?: string; inputKind?: string; unversionedInputKind?: string }>): CaptureInput[] {
  const out: CaptureInput[] = [];
  for (const i of inputs) {
    if (typeof i.inputName !== 'string' || !i.inputName) continue;
    const group = captureGroup(i.unversionedInputKind) ?? captureGroup(i.inputKind);
    if (group) out.push({ name: i.inputName, kind: i.inputKind ?? i.unversionedInputKind ?? '', group });
  }
  return out;
}

/** What is saved per PC: the input's name, or none. */
export const validCapturePick = (v: unknown): string | null => (typeof v === 'string' && v.trim() && v.length <= 200 ? v : null);

/** Where the pick stands, for the chip: nothing picked, picked and in OBS, or picked and gone. */
export type CaptureState = 'none' | 'ready' | 'gone' | 'offline';
export function captureState(picked: string | null, connected: boolean, captures: CaptureInput[]): CaptureState {
  if (!picked) return 'none';
  if (!connected) return 'offline';
  return captures.some((c) => c.name === picked) ? 'ready' : 'gone';
}
