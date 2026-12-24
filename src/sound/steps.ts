/**
 * 발소리. 실제 발걸음 녹음(ASSETS.md)을 다듬은 짧은 소리 여섯 개를 번갈아 튼다.
 * 마인크래프트처럼 한 걸음에 한 번, 짧고 고르게, 울림 없이 난다.
 */
import { urlOf } from '../core/assets';

export const STEP_FILES = Array.from({ length: 6 }, (_, i) => urlOf(`sound/step${i + 1}`));

export class Steps {
  private bank: AudioBuffer[] = [];
  private last = 0;
  readonly ready: Promise<void>;
  constructor(files = STEP_FILES) {
    const decode = new OfflineAudioContext(1, 1, 44100);
    this.ready = Promise.all(
      files.map(async (f) => {
        const r = await fetch(f);
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return decode.decodeAudioData(await r.arrayBuffer());
      }),
    )
      .then((b) => {
        this.bank = b;
      })
      .catch((e) => console.warn('발소리를 불러오지 못했습니다', e));
  }
  /** speed는 m/s. 빨리 걸으면 조금 크다 */
  play(ctx: BaseAudioContext, out: AudioNode, speed: number, when = ctx.currentTime) {
    const n = this.bank.length;
    if (!n) return;
    this.last = (this.last + 1 + Math.floor(Math.random() * (n - 1))) % n; // 바로 앞의 소리는 다시 고르지 않는다
    const s = new AudioBufferSourceNode(ctx, { buffer: this.bank[this.last], playbackRate: 0.96 + Math.random() * 0.08 }),
      g = new GainNode(ctx, { gain: (0.9 + Math.random() * 0.15) * Math.min(1.2, 0.5 + speed * 0.34) });
    s.connect(g).connect(out);
    s.start(when);
  }
}
