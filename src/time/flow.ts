/** 저녁의 흐름. 3분에서 50분까지 4분에 걸쳐 가고 끝에서 멈춘다. */
import { T_MAX, T_MIN } from './evening';
const RATE = (T_MAX - T_MIN) / 240,
  FADE = 0.7;
export class Flow {
  playing = false;
  private back = -1;
  constructor(public minutes: number) {}
  get ended() {
    return this.minutes >= T_MAX;
  }
  /** 화면 밝기 0..1. 처음으로 돌아가는 동안만 어두워진다. */
  get light() {
    return this.back < 0 ? 1 : Math.abs(this.back - FADE) < 0.25 ? 0 : Math.min(1, (Math.abs(this.back - FADE) - 0.25) / (FADE - 0.25));
  }
  toggle() {
    if (this.back >= 0) return;
    if (this.ended) {
      this.back = 0;
      return;
    }
    this.playing = !this.playing;
  }
  set(m: number) {
    this.minutes = Math.min(T_MAX, Math.max(T_MIN, m));
    this.back = -1;
  }
  update(dt: number) {
    if (this.back >= 0) {
      const b = this.back;
      this.back += dt;
      if (b < FADE && this.back >= FADE) {
        this.minutes = T_MIN;
        this.playing = true;
      }
      if (this.back > FADE * 2) this.back = -1;
      if (this.back >= 0 && this.back < FADE) return;
      if (this.back >= 0) return;
    }
    if (this.playing) {
      this.minutes = Math.min(T_MAX, this.minutes + dt * RATE);
      if (this.ended) this.playing = false;
    }
  }
}
