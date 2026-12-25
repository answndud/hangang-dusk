/** 키보드와 마우스 입력을 받아 Viewpoint를 움직인다. */
import { floorAt, resolve } from '../world/colliders';
import { EYE } from '../world/layout';
import type { Viewpoint } from './viewpoint';

/** 마우스를 잡은 뒤 움직임을 버리는 시간(ms), 16ms 동안 받아들이는 가장 큰 움직임(픽셀) */
const SETTLE = 150,
  MOST = 120;
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

export class Walker {
  enabled = false;
  /** 발이 땅에 닿을 때마다 불린다. speed는 m/s */
  onStep: (speed: number) => void = () => {};
  private keys = new Set<string>();
  private vx = 0;
  private vz = 0;
  private phase = 0;
  private sway = 0;
  private drag = false;
  constructor(
    private view: Viewpoint,
    private el: HTMLElement,
    private onLock: (on: boolean) => void,
  ) {
    // 맥은 Cmd를 누른 동안 뗀 키를 알려 주지 않으므로 Cmd가 끼어들면 누른 키를 모두 잊는다. 막대를 잡고 있을 때의 방향키는 막대의 것이다
    const meta = (e: KeyboardEvent) => e.key === 'Meta' || e.metaKey,
      onBar = (e: KeyboardEvent) => e.target instanceof HTMLInputElement && e.code.startsWith('Arrow');
    addEventListener('keydown', (e) => {
      if (meta(e)) this.keys.clear();
      else if (!e.ctrlKey && !e.altKey && !onBar(e)) this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      if (meta(e)) this.keys.clear();
      else this.keys.delete(e.code);
    });
    addEventListener('blur', () => this.keys.clear());
    // 마우스를 잡는 순간 브라우저가 커서를 옮긴 만큼의 큰 값이 한 번 들어온다. 잡힌 직후의 움직임은 버린다
    document.addEventListener('pointerlockchange', () => {
      this.heldAt = this.locked ? performance.now() : Infinity;
      if (this.locked) this.drag = false;
      this.onLock(this.locked);
    });
    document.addEventListener('mousemove', (e) => {
      const now = performance.now(),
        gap = Math.min(48, now - this.movedAt);
      this.movedAt = now;
      if (!this.enabled || !(this.locked ? now - this.heldAt > SETTLE : this.drag)) return;
      const most = MOST * Math.max(1, gap / 16);
      this.turn(-clamp(e.movementX, most) * 0.0019, -clamp(e.movementY, most) * 0.0019);
    });
    el.addEventListener('mousedown', () => {
      if (this.enabled && !this.locked) {
        this.drag = true;
        this.lock();
      }
    });
    addEventListener('mouseup', () => (this.drag = false));
    // 손가락으로는 장면을 잡고 끌듯이 돌려 본다
    let id = -1,
      px = 0,
      py = 0;
    const finger = (e: TouchEvent) => [...e.changedTouches].find((t) => t.identifier === id);
    el.addEventListener(
      'touchstart',
      (e) => {
        const t = e.changedTouches[0];
        id = t.identifier;
        px = t.clientX;
        py = t.clientY;
        onLock(false);
      },
      { passive: true },
    );
    el.addEventListener(
      'touchmove',
      (e) => {
        const t = finger(e);
        if (!t || !this.enabled) return;
        e.preventDefault();
        this.turn((t.clientX - px) * 0.0036, (t.clientY - py) * 0.0036);
        px = t.clientX;
        py = t.clientY;
      },
      { passive: false },
    );
  }
  private heldAt = Infinity;
  private movedAt = 0;
  private turn(yaw: number, pitch: number) {
    const v = this.view;
    v.yaw += yaw;
    v.pitch = Math.max(-1.35, Math.min(1.4, v.pitch + pitch));
  }
  get locked() {
    return document.pointerLockElement === this.el;
  }
  /** 마우스를 화면에 붙잡는다. 브라우저가 거절하면 누른 채 끌어서 볼 수 있다. */
  lock() {
    try {
      const r = this.el.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch {
      /* 끌어서 보기로 대신한다 */
    }
  }
  update(dt: number) {
    if (!this.enabled) return;
    const v = this.view,
      on = (...k: string[]) => (k.some((q) => this.keys.has(q)) ? 1 : 0);
    let f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
      s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    const l = Math.hypot(f, s) || 1,
      sp = on('ShiftLeft', 'ShiftRight') ? 3.4 : 1.45;
    f = (f / l) * sp;
    s = (s / l) * sp;
    const sy = Math.sin(v.yaw),
      cy = Math.cos(v.yaw),
      tx = -sy * f + cy * s,
      tz = -cy * f - sy * s,
      a = 1 - Math.exp(-dt * 7);
    this.vx += (tx - this.vx) * a;
    this.vz += (tz - this.vz) * a;
    const ox = v.pos.x,
      oz = v.pos.z,
      n = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.12));
    for (let i = 0; i < n; i++) {
      v.pos.x += (this.vx * dt) / n;
      v.pos.z += (this.vz * dt) / n;
      resolve(v.pos);
    }
    v.pos.y += (EYE + floorAt(v.pos.x, v.pos.z) - v.pos.y) * (1 - Math.exp(-dt * 6)); // 매장 바닥은 18cm 높다
    const real = dt > 0 ? Math.hypot(v.pos.x - ox, v.pos.z - oz) / dt : 0,
      foot = Math.floor(this.phase / Math.PI + 0.5);
    this.phase += real * dt * (real > 2.3 ? 3.5 : 4.3);
    if (Math.floor(this.phase / Math.PI + 0.5) > foot) this.onStep(real); // 눈높이가 가장 낮을 때 발이 닿는다
    this.sway += (Math.min(real / 1.45, 1.5) - this.sway) * (1 - Math.exp(-dt * 6));
    v.offset.set(
      cy * Math.sin(this.phase) * 0.011 * this.sway,
      -Math.abs(Math.sin(this.phase)) * 0.021 * this.sway + 0.01 * this.sway,
      -sy * Math.sin(this.phase) * 0.011 * this.sway,
    );
    v.roll = Math.sin(this.phase) * 0.0011 * this.sway;
  }
}
