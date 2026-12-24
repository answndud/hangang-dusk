/** 배경 음악, 발소리, 둘레의 소리(강과 전동차)를 한데 섞는다. 브라우저 규칙 때문에 첫 누름 뒤에야 소리가 난다. */
import { Around, type Heard } from './around';
import { Music, reverb } from './music';
import { Steps } from './steps';
export type Track = 'music' | 'steps' | 'around';
const LEVEL: Record<Track, number> = { music: 0.36, steps: 0.22, around: 0.3 };
const TRACKS: Track[] = ['music', 'steps', 'around'];

/** 음악과 발소리가 들어가는 자리를 만들어 out에 잇는다 */
export function mixer(ctx: BaseAudioContext, out: AudioNode): Record<Track, GainNode> {
  const limit = new DynamicsCompressorNode(ctx, { threshold: -10, knee: 8, ratio: 8, attack: 0.003, release: 0.2 }),
    room = reverb(ctx),
    music = new GainNode(ctx, { gain: 0 }),
    steps = new GainNode(ctx, { gain: 0 }),
    around = new GainNode(ctx, { gain: 0 });
  limit.connect(out);
  room.connect(limit);
  music.connect(limit);
  steps.connect(limit);
  around.connect(limit);
  music.connect(new GainNode(ctx, { gain: 0.8 })).connect(room); // 탁 트인 강변이라 발소리에는 여운을 주지 않는다
  return { music, steps, around };
}
export class Sound {
  readonly on: Record<Track, boolean> = { music: true, steps: true, around: true };
  private ctx: AudioContext | null = null;
  private heardAt = 0;
  private bus: Record<Track, GainNode> | null = null;
  private music: Music | null = null;
  private steps = new Steps();
  private around: Around | null = null;
  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx?.suspend();
      else void this.ctx?.resume();
    });
  }
  /** 누르는 순간에 부른다 */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
      return;
    }
    this.ctx = new AudioContext();
    void this.ctx.resume();
    this.bus = mixer(this.ctx, this.ctx.destination);
    this.music = new Music(this.ctx, this.bus.music);
    this.around = new Around(this.ctx, this.bus.around);
    this.fade('music', 3);
    this.fade('around', 2);
    this.fade('steps', 0.05);
  }
  set(t: Track, on: boolean) {
    this.on[t] = on;
    this.fade(t, t === 'steps' ? 0.05 : 0.8);
  }
  /** 하나라도 켜져 있으면 모두 끄고, 모두 꺼져 있으면 모두 켠다 */
  toggleAll() {
    const v = !TRACKS.some((t) => this.on[t]);
    for (const t of TRACKS) this.set(t, v);
  }
  step(speed: number) {
    if (this.ctx?.state === 'running' && this.on.steps) this.steps.play(this.ctx, this.bus!.steps, speed);
  }
  /** 강가까지 거리, 매장 안에 있는 정도, 들리는 전동차, 다리 방향으로 잰 듣는 자리 */
  update(river: number, inside: number, trains: () => Heard[], listener: number) {
    if (this.ctx?.state !== 'running') return;
    if (this.on.music) this.music!.schedule(this.ctx.currentTime + 2.5);
    if (this.on.around && this.ctx.currentTime - this.heardAt > 0.05) {
      this.heardAt = this.ctx.currentTime;
      this.around!.update(river, inside, trains(), listener);
    }
  }
  get state() {
    return { ctx: this.ctx?.state ?? 'none', ...this.on };
  }
  private fade(t: Track, seconds: number) {
    if (!this.ctx) return;
    const g = this.bus![t].gain,
      now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(this.on[t] ? LEVEL[t] : 0, now, seconds / 3);
  }
}
