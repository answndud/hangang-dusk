/** 시작 안내, 시간 막대, 소리와 화질 설정. 화면에 나타나는 글자는 이것이 전부다. */
import { T_MAX, T_MIN } from './time/evening';
import type { Sound, Track } from './sound/sound';
import type { Flow } from './time/flow';
export type Quality = 'high' | 'medium' | 'low';
export class Ui {
  private idle = 0;
  private bar = document.getElementById('bar')!;
  private range = document.getElementById('time') as HTMLInputElement;
  private play = document.getElementById('play') as HTMLButtonElement;
  private label = document.getElementById('label')!;
  private start = document.getElementById('start')!;
  private seen = '';
  constructor(
    private flow: Flow,
    quality: Quality,
    sound: Sound,
    on: { start: () => void; quality: (q: Quality) => void },
  ) {
    this.range.min = String(T_MIN);
    this.range.max = String(T_MAX);
    this.range.step = '0.05';
    this.range.addEventListener('input', () => {
      this.flow.set(+this.range.value);
      this.wake();
    });
    this.range.addEventListener('pointerup', () => this.range.blur()); // 마우스로 옮겼으면 방향키를 걷기에 돌려준다
    this.play.addEventListener('click', () => {
      this.flow.toggle();
      this.wake();
      this.play.blur();
    });
    addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyT' && this.start.hidden) {
        this.flow.toggle();
        this.wake();
      }
    });
    addEventListener('mousemove', () => {
      if (!document.pointerLockElement) this.wake();
    });
    const btn = [...document.querySelectorAll<HTMLButtonElement>('#quality button')],
      mark = (q: string) => btn.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === q)));
    mark(quality);
    btn.forEach((b) =>
      b.addEventListener('click', () => {
        mark(b.dataset.q!);
        on.quality(b.dataset.q as Quality);
        this.wake();
        b.blur();
      }),
    );
    const snd = [...document.querySelectorAll<HTMLButtonElement>('#sound button')],
      heard = () => snd.forEach((b) => b.setAttribute('aria-pressed', String(sound.on[b.dataset.s as Track])));
    heard();
    snd.forEach((b) =>
      b.addEventListener('click', () => {
        const t = b.dataset.s as Track;
        sound.set(t, !sound.on[t]);
        heard();
        this.wake();
        b.blur();
      }),
    );
    addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.code !== 'KeyM' || !this.start.hidden) return;
      sound.toggleAll();
      heard();
      this.wake();
    });
    document.getElementById('go')!.addEventListener('click', () => {
      if (this.start.dataset.state !== 'ready') return;
      this.start.hidden = true;
      on.start();
      this.wake();
    });
  }
  wake() {
    this.idle = 0;
  }
  update(dt: number) {
    this.idle += dt;
    const show = this.start.hidden && (this.idle < 3 || (document.activeElement === this.range && this.idle < 6));
    this.bar.classList.toggle('on', show);
    const m = this.flow.minutes,
      s = `${m.toFixed(1)}${this.flow.playing}`;
    if (s === this.seen) return;
    this.seen = s;
    this.range.value = String(m);
    this.range.style.setProperty('--p', `${((m - T_MIN) / (T_MAX - T_MIN)) * 100}%`);
    this.label.textContent = `해 진 뒤 ${Math.round(m)}분`;
    const l = this.flow.playing ? '멈춤' : this.flow.ended ? '처음부터' : '이어서';
    this.play.textContent = l;
  }
}
