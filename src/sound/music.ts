/**
 * 배경 음악. 부드러운 건반과 옅은 화음으로 된 느린 곡을 그때그때 연주한다.
 * 가락은 정해 두고 세기와 박자, 빠지는 음만 조금씩 달라져서 오래 걸어도 똑같이 되풀이되지 않는다.
 */
type Note = [beat: number, midi: number, force?: number];
interface Section {
  chords: { bass: number; pad: number[] }[];
  tune: Note[];
}
const BEAT = 0.94,
  PER_CHORD = 8; // 박 하나의 길이(초), 화음 하나가 이어지는 박 수
const D9 = { bass: 38, pad: [57, 61, 64, 66] },
  B9 = { bass: 35, pad: [57, 61, 62, 66] },
  G9 = { bass: 43, pad: [57, 59, 62, 66] },
  As = { bass: 45, pad: [57, 59, 62, 64] },
  E9 = { bass: 40, pad: [55, 59, 62, 66] },
  F7 = { bass: 42, pad: [57, 61, 64, 66] };
const A: Section = {
  chords: [D9, B9, G9, As],
  tune: [
    [0, 78],
    [1.5, 76, 0.8],
    [3, 73],
    [5, 69, 0.8],
    [8, 74],
    [9.5, 73, 0.8],
    [11, 69],
    [13, 66, 0.7],
    [16, 71],
    [17.5, 74, 0.8],
    [19, 78],
    [22, 76, 0.8],
    [24, 76],
    [26, 74, 0.8],
    [28, 71, 0.8],
  ],
};
const B: Section = {
  chords: [E9, F7, G9, As],
  tune: [
    [0, 71, 0.8],
    [1, 74, 0.8],
    [2, 79],
    [4, 78],
    [8, 76],
    [9.5, 73, 0.8],
    [12, 69, 0.8],
    [16, 74, 0.8],
    [17, 78, 0.8],
    [18, 81],
    [20.5, 78, 0.8],
    [24, 76],
    [27, 74, 0.8],
    [29, 69, 0.7],
  ],
};
const REST: Section = {
  chords: [G9, D9, G9, As],
  tune: [
    [3, 81, 0.5],
    [11, 78, 0.5],
    [12.5, 76, 0.45],
    [20, 74, 0.5],
    [27, 76, 0.45],
  ],
};
const FORM = [A, B, A, REST];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** 공간의 여운: 뒤로 갈수록 어두워지며 사라지는 잡음 */
export function reverb(ctx: BaseAudioContext, seconds = 3.6): ConvolverNode {
  const n = Math.round(seconds * ctx.sampleRate),
    b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: ctx.sampleRate });
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y += (Math.random() * 2 - 1 - y) * (0.42 * (1 - t) ** 2 + 0.03);
      d[i] = y * (1 - t) ** 3 * Math.min(1, i / (0.012 * ctx.sampleRate));
    }
  }
  return new ConvolverNode(ctx, { buffer: b });
}

export class Music {
  private section = 0;
  private at: number;
  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
    start = ctx.currentTime + 0.6,
  ) {
    this.at = start;
  }
  /** 이 시각까지 울릴 음을 미리 걸어 둔다. 화음 하나씩 건다 */
  schedule(until: number) {
    if (this.at < this.ctx.currentTime) this.at = this.ctx.currentTime + 0.2; // 꺼 두었다가 다시 켠 때
    while (this.at < until) {
      const s = FORM[(this.section >> 2) % FORM.length],
        i = this.section & 3,
        t = this.at,
        first = this.section < 4,
        { bass, pad } = s.chords[i];
      this.pad(pad, t);
      this.key(bass, t, 0.5);
      this.key(bass + 12, t + 2 * BEAT, 0.26);
      this.key(pad[1], t + 4 * BEAT, 0.2);
      if (s !== REST) this.key(pad[2], t + 6 * BEAT, 0.17);
      for (const [b, m, f = 1] of s.tune)
        if (b >= i * PER_CHORD && b < (i + 1) * PER_CHORD && (first || Math.random() > 0.12))
          this.key(m, t + (b - i * PER_CHORD) * BEAT + Math.random() * 0.035, f * (0.36 + Math.random() * 0.1));
      this.at += PER_CHORD * BEAT;
      this.section++;
    }
  }
  /** 펠트를 댄 피아노 같은 건반 한 음 */
  private key(midi: number, t: number, force: number) {
    const f = hz(midi),
      long = Math.min(7, 5.2 * (220 / f) ** 0.4),
      pan = new StereoPannerNode(this.ctx, { pan: Math.max(-0.4, Math.min(0.4, (midi - 64) / 50)) });
    pan.connect(this.out);
    for (const [k, a, d] of [
      [1, 1, 1],
      [2.001, 0.3, 0.6],
      [3.004, 0.1, 0.4],
      [4.01, 0.045, 0.25],
    ] as const) {
      const o = new OscillatorNode(this.ctx, { frequency: f * k }),
        g = new GainNode(this.ctx, { gain: 0 }),
        peak = 0.27 * force * a;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.012);
      g.gain.setTargetAtTime(0, t + 0.012, (long * d) / 4.5);
      o.connect(g).connect(pan);
      o.start(t);
      o.stop(t + long * d * 1.6);
      if (k === 1) o.onended = () => pan.disconnect();
    }
  }
  /** 뒤에 깔리는 화음. 앞뒤 화음과 겹치며 스민다 */
  private pad(notes: number[], t: number) {
    const len = PER_CHORD * BEAT,
      lp = new BiquadFilterNode(this.ctx, { type: 'lowpass', frequency: 620, Q: 0.2 }),
      g = new GainNode(this.ctx, { gain: 0 });
    lp.connect(g).connect(this.out);
    lp.frequency.setValueAtTime(420, t);
    lp.frequency.linearRampToValueAtTime(820, t + len * 0.55);
    lp.frequency.linearRampToValueAtTime(420, t + len + 3);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.016, t + 3.2);
    g.gain.setValueAtTime(0.016, t + len - 0.4);
    g.gain.linearRampToValueAtTime(0, t + len + 3.2);
    notes.forEach((m, i) => {
      for (const c of [-5, 5]) {
        const o = new OscillatorNode(this.ctx, { type: 'sawtooth', frequency: hz(m), detune: c + i });
        o.connect(lp);
        o.start(t);
        o.stop(t + len + 3.3);
        if (i === 0 && c < 0) o.onended = () => g.disconnect();
      }
    });
  }
}
