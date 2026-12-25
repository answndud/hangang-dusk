/**
 * 둘레의 소리: 강물이 호안에 닿는 소리와 청담대교를 지나는 전동차. 음원 없이 잡음을 걸러 만든다.
 * 전동차는 화면 속 편성의 자리를 그대로 따라가므로, 보이는 전동차가 다가올 때 커지고 지나가면 잦아든다.
 */
const SECONDS = 6;
/** 들리는 전동차 한 편성 */
export interface Heard {
  id: number;
  from: number;
  to: number;
  dist: number;
}

function noise(ctx: BaseAudioContext, brown: boolean): AudioBuffer {
  const n = Math.round(ctx.sampleRate * SECONDS),
    b = new AudioBuffer({ length: n, sampleRate: ctx.sampleRate }),
    d = b.getChannelData(0),
    k = Math.round(n * 0.1);
  let v = 0;
  const raw = new Float32Array(n + k);
  for (let i = 0; i < n + k; i++) {
    const w = Math.random() * 2 - 1;
    v = brown ? v * 0.985 + w * 0.12 : w * 0.5;
    raw[i] = v;
  }
  for (let i = 0; i < n; i++) {
    const u = i < k ? i / k : 1;
    d[i] = raw[i] * Math.sqrt(u) + (i < k ? raw[n + i] * Math.sqrt(1 - u) : 0);
  } // 끝과 처음을 겹쳐 이음매가 들리지 않게 한다
  return b;
}

export class Around {
  private river: GainNode;
  private rumble: GainNode;
  private hiss: GainNode;
  private muffle: BiquadFilterNode;
  private clack: AudioBuffer;
  private at = new Map<number, number>();
  constructor(
    private ctx: BaseAudioContext,
    out: AudioNode,
  ) {
    const white = noise(ctx, false),
      brown = noise(ctx, true),
      loop = (buffer: AudioBuffer, rate = 1) => {
        const s = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate });
        s.start(0, Math.random() * SECONDS);
        return s;
      };
    const filter = (type: BiquadFilterType, frequency: number, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, Q }),
      gain = (g: number) => new GainNode(ctx, { gain: g });
    this.muffle = filter('lowpass', 9000, 0.3);
    this.muffle.connect(filter('highpass', 55)).connect(out); // 작은 스피커에서 들리지 않고 자리만 차지하는 낮은 소리는 뺀다
    // 강: 낮은 물결 위에, 서로 다른 느린 박자로 부풀었다 꺼지는 찰랑임 세 겹
    this.river = gain(0);
    this.river.connect(this.muffle);
    loop(brown, 0.8).connect(filter('lowpass', 260)).connect(gain(0.16)).connect(this.river);
    for (const [f, period, k] of [
      [520, 3.7, 1.5],
      [900, 5.3, 1.0],
      [1700, 7.9, 0.36],
    ] as const) {
      const swell = gain(k * 0.5),
        lfo = new OscillatorNode(ctx, { frequency: 1 / period });
      lfo.connect(gain(k * 0.45)).connect(swell.gain);
      lfo.start();
      loop(white, 0.9 + f / 9000)
        .connect(filter('bandpass', f, 1.1))
        .connect(swell)
        .connect(this.river);
    }
    // 전동차: 다리가 울리는 낮은 소리와 바퀴가 구르는 소리
    this.rumble = gain(0);
    this.hiss = gain(0);
    this.rumble.connect(this.muffle);
    this.hiss.connect(this.muffle);
    loop(brown).connect(filter('lowpass', 170)).connect(gain(0.9)).connect(this.rumble);
    loop(brown, 1.3)
      .connect(filter('bandpass', 340, 1.0))
      .connect(gain(2.4))
      .connect(this.rumble);
    loop(white)
      .connect(filter('bandpass', 1250, 0.8))
      .connect(gain(1.6))
      .connect(this.hiss);
    // 레일 이음매를 넘는 소리 한 번(바퀴 두 축)
    const sr = ctx.sampleRate,
      n = Math.round(sr * 0.42),
      c = (this.clack = new AudioBuffer({ length: n, sampleRate: sr })).getChannelData(0);
    for (const [t0, k] of [
      [0, 1],
      [0.15, 0.8],
    ] as const) {
      const a = Math.round(t0 * sr);
      let v = 0;
      for (let i = a; i < n; i++) {
        const t = (i - a) / sr;
        v = v * 0.8 + (Math.random() * 2 - 1) * 0.2;
        c[i] += k * (Math.sin(t * 2 * Math.PI * 92) * Math.exp(-t * 26) * 0.7 + v * Math.exp(-t * 48) * 1.6) * Math.min(1, t * 900);
      }
    }
  }
  /** river: 강가까지 거리(m), inside: 매장 안에 있는 정도 0~1, trains: 가까운 편성들 */
  update(river: number, inside: number, trains: Heard[], listener: number) {
    const now = this.ctx.currentTime,
      to = (p: AudioParam, v: number, s = 0.25) => p.setTargetAtTime(v, now, s);
    to(this.river.gain, 0.7 / (1 + Math.max(0, river) / 14));
    to(this.muffle.frequency, 9000 * 0.075 ** inside);
    let loud = 0;
    for (const t of trains) loud += Math.min(1, (34 / Math.max(t.dist, 24)) ** 1.5);
    to(this.rumble.gain, Math.min(1, loud) * 0.62);
    to(this.hiss.gain, Math.min(1, loud) ** 1.6 * 0.6);
    // 듣는 자리 앞의 이음매를 대차(차량마다 둘, 약 10m 간격)가 넘을 때마다 한 번
    const seen = new Set<number>();
    for (const t of trains) {
      seen.add(t.id);
      const over = Math.floor((listener - t.from) / 10.25),
        last = this.at.get(t.id);
      this.at.set(t.id, over);
      if (last === undefined || last === over || listener < t.from || listener > t.to) continue;
      const s = new AudioBufferSourceNode(this.ctx, { buffer: this.clack, playbackRate: 0.94 + Math.random() * 0.1 }),
        g = new GainNode(this.ctx, { gain: 0.75 * Math.min(1, (34 / Math.max(t.dist, 24)) ** 1.4) });
      s.connect(g).connect(this.muffle);
      s.start();
    }
    for (const k of this.at.keys()) if (!seen.has(k)) this.at.delete(k);
  }
}
