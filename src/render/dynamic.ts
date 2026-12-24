/**
 * 프레임이 밀리면 장면을 그리는 크기를 조금씩 줄이고, 여유가 생기면 되돌린다. 화면에 내보내는 크기는 그대로다.
 * 화면 자체가 느린 것(50Hz 화면, 절전으로 30장에 묶인 브라우저)은 줄여도 빨라지지 않으므로 밀린 것으로 보지 않는다.
 */
const STEPS = [1, 0.92, 0.84, 0.76, 0.68, 0.6];
const LAST = STEPS.length - 1;

/** 아무것도 그리지 않을 때 화면이 바뀌는 간격(초). 가운데 값을 쓴다 */
export async function refreshPeriod(frames = 14): Promise<number> {
  const at: number[] = [];
  const all = new Promise<void>((done) => {
    const tick = (t: number) => {
      at.push(t);
      if (at.length > frames) done();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await Promise.race([all, new Promise((ok) => setTimeout(ok, 700))]); // 가려진 탭에서는 오지 않는다
  const gaps = at
    .slice(1)
    .map((t, i) => t - at[i])
    .sort((a, b) => a - b);
  return gaps.length < 5 ? 0 : gaps[gaps.length >> 1] / 1000;
}

export class DynamicScale {
  private step = 0;
  private sum = 0;
  private n = 0;
  private calm = 0;
  private wait = 6;
  private since = 1e3;
  /** 이번에 줄이기 시작한 때의 프레임 시간과 단계 */
  private from = { avg: 0, step: 0 };
  private falling = false;
  private stuck = 0;
  /** goal: 지키려는 프레임 시간(초), floor: 화면이 낼 수 있는 가장 짧은 프레임 시간(초) */
  constructor(
    private goal: number,
    private apply: (k: number) => void,
    private floor = 0,
  ) {}

  get scale() {
    return STEPS[this.step];
  }

  reset(goal: number) {
    this.goal = goal;
    this.step = 0;
    this.sum = this.n = this.calm = this.stuck = 0;
    this.wait = 6;
    this.falling = false;
  }

  tick(dt: number) {
    if (dt > 0.25) {
      this.sum = this.n = 0;
      return;
    } // 탭을 옮겼거나 잠깐 멈춘 것
    this.sum += dt;
    this.since += dt;
    if (++this.n < 30 && this.sum < 1.5) return;
    const avg = this.sum / this.n;
    this.sum = this.n = 0;
    if (avg < this.floor) this.floor = avg;
    const goal = Math.max(this.goal, this.floor);
    if (avg > goal * 1.12) this.slow(avg, goal);
    else {
      this.falling = false;
      this.stuck = 0;
      if (avg < goal * 1.04 && this.step) this.rest(avg);
      else this.calm = 0;
    }
  }

  private slow(avg: number, goal: number) {
    this.calm = 0;
    if (!this.falling) {
      this.falling = true;
      this.stuck = 0;
      this.from = { avg, step: this.step };
    }
    if (this.step === LAST) {
      // 끝까지 줄였는데도 거의 그대로면 그리는 크기 탓이 아니다. 되돌리고 이 빠르기를 받아들인다
      if (this.from.step < LAST && ++this.stuck >= 2 && avg > this.from.avg * 0.9) {
        this.floor = avg;
        this.falling = false;
        this.stuck = 0;
        this.go(this.from.step);
      }
      return;
    }
    if (this.since < 4) this.wait = Math.min(90, this.wait * 2); // 올리자마자 밀렸으면 다음에는 더 오래 기다린다
    this.since = 1e3;
    this.go(Math.min(LAST, this.step + (avg > goal * 1.5 ? 2 : 1)));
  }

  private rest(avg: number) {
    this.calm += avg * 30;
    if (this.calm <= this.wait) return;
    this.calm = 0;
    this.since = 0;
    this.go(this.step - 1);
  }

  private go(step: number) {
    this.step = step;
    this.apply(this.scale);
  }
}
