/** 배경 음악과 발소리를 한데 섞는다. 브라우저 규칙 때문에 첫 누름 뒤에야 소리가 난다. */
import { Music, reverb } from './music';
import { Steps } from './steps';
export type Track = 'music' | 'steps';
const LEVEL: Record<Track, number> = { music: 0.36, steps: 0.22 };

/** 음악과 발소리가 들어가는 자리를 만들어 out에 잇는다 */
export function mixer(ctx: BaseAudioContext, out: AudioNode): Record<Track, GainNode> {
  const limit = new DynamicsCompressorNode(ctx, { threshold: -10, knee: 8, ratio: 8, attack: 0.003, release: 0.2 }), room = reverb(ctx), music = new GainNode(ctx, { gain: 0 }), steps = new GainNode(ctx, { gain: 0 });
  limit.connect(out); room.connect(limit); music.connect(limit); steps.connect(limit); music.connect(new GainNode(ctx, { gain: 0.8 })).connect(room); // 탁 트인 강변이라 발소리에는 여운을 주지 않는다
  return { music, steps };
}
export class Sound {
  readonly on: Record<Track, boolean> = { music: true, steps: true };
  private ctx: AudioContext | null = null; private bus: Record<Track, GainNode> | null = null; private music: Music | null = null; private steps = new Steps();
  constructor() { document.addEventListener('visibilitychange', () => { if (document.hidden) void this.ctx?.suspend(); else void this.ctx?.resume(); }); }
  /** 누르는 순간에 부른다 */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume(); return; }
    this.ctx = new AudioContext(); void this.ctx.resume(); this.bus = mixer(this.ctx, this.ctx.destination); this.music = new Music(this.ctx, this.bus.music); this.fade('music', 3); this.fade('steps', 0.05);
  }
  set(t: Track, on: boolean) { this.on[t] = on; this.fade(t, t === 'music' ? 0.8 : 0.05); }
  /** 하나라도 켜져 있으면 모두 끄고, 모두 꺼져 있으면 모두 켠다 */
  toggleAll() { const v = !(this.on.music || this.on.steps); this.set('music', v); this.set('steps', v); }
  step(speed: number) { if (this.ctx?.state === 'running' && this.on.steps) this.steps.play(this.ctx, this.bus!.steps, speed); }
  update() { if (this.ctx?.state === 'running' && this.on.music) this.music!.schedule(this.ctx.currentTime + 2.5); }
  get state() { return { ctx: this.ctx?.state ?? 'none', ...this.on }; }
  private fade(t: Track, seconds: number) { if (!this.ctx) return; const g = this.bus![t].gain, now = this.ctx.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime(this.on[t] ? LEVEL[t] : 0, now, seconds / 3); }
}
