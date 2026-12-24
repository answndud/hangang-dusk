/** 프레임이 밀리면 장면을 그리는 크기를 조금씩 줄이고, 여유가 생기면 되돌린다. 화면에 내보내는 크기는 그대로다. */
const STEPS = [1, 0.92, 0.84, 0.76, 0.68, 0.6];
export class DynamicScale {
  private step = 0; private sum = 0; private n = 0; private calm = 0; private wait = 6; private since = 0;
  /** goal: 지키려는 프레임 시간(초) */
  constructor(public goal: number, private apply: (k: number) => void) {}
  get scale() { return STEPS[this.step]; }
  reset(goal: number) { this.goal = goal; this.step = 0; this.sum = this.n = this.calm = 0; this.wait = 6; }
  tick(dt: number) {
    if (dt > 0.25) { this.sum = this.n = 0; return; } // 탭을 옮겼거나 잠깐 멈춘 것
    this.sum += dt; this.since += dt; if (++this.n < 30 && this.sum < 1.5) return;
    const avg = this.sum / this.n; this.sum = this.n = 0;
    if (avg > this.goal * 1.12) {
      this.calm = 0; if (this.step === STEPS.length - 1) return;
      if (this.since < 4) this.wait = Math.min(90, this.wait * 2); // 올리자마자 밀렸으면 다음에는 더 오래 기다린다
      this.step = Math.min(STEPS.length - 1, this.step + (avg > this.goal * 1.5 ? 2 : 1)); this.since = 1e3; this.apply(this.scale);
    } else if (avg < this.goal * 1.04 && this.step) { this.calm += avg * 30; if (this.calm > this.wait) { this.calm = 0; this.step--; this.since = 0; this.apply(this.scale); } } else this.calm = 0;
  }
}
