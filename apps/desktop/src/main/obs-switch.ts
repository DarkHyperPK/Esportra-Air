// Autopilot's scene switching (17 Dec, S6): one small module with its own context. The decision is pure
// (src/shared/obs-switch.ts); this only reads OBS's program scene, asks for the cut and remembers where Air cut to, so
// going back never undoes a cut made by the crew. It never throws into autopilot and uses SetCurrentProgramScene only.
import { decideSwitch, SKIP_TEXT, type SwitchTarget } from '../shared/obs-switch.ts';

export interface ObsSwitchContext {
  /** The show's switch. */
  enabled(): boolean;
  connected(): boolean;
  scenes(): string[];
  /** GetCurrentProgramScene, read fresh. */
  program(): Promise<string | null>;
  /** SetCurrentProgramScene. */
  cut(scene: string): Promise<void>;
  log(text: string): void;
}

export class ObsSwitcher {
  private readonly ctx: ObsSwitchContext;
  private cutTo: string | null = null;
  constructor(ctx: ObsSwitchContext) { this.ctx = ctx; }

  /** An autopilot step needs this scene. */
  step(target: SwitchTarget | null): Promise<void> { return target ? this.go(target, false) : Promise.resolve(); }
  /** An autopilot step ended: back to Live, only from the scene Air cut to. */
  back(): Promise<void> { return this.go('live', true); }
  /** The producer took over: forget where Air cut to. */
  forget() { this.cutTo = null; }

  private async go(target: SwitchTarget, back: boolean) {
    if (!this.ctx.enabled() || !this.ctx.connected()) return;
    try {
      const d = decideSwitch({ on: true, program: await this.ctx.program(), scenes: this.ctx.scenes(), target, back, cutTo: this.cutTo });
      if (d.do === 'skip') {
        if (SKIP_TEXT[d.why]) this.ctx.log(SKIP_TEXT[d.why]);
        if (d.why === 'moved' || d.why === 'crew') this.cutTo = null;
        return;
      }
      await this.ctx.cut(d.scene);
      this.cutTo = back ? null : d.scene;
      this.ctx.log(`Autopilot · scene ${d.scene.replace(/^ESPORTRA · /, '')}`);
    } catch (e) {
      this.ctx.log(`Autopilot could not switch the scene (${e instanceof Error ? e.message : e})`);
    }
  }
}
