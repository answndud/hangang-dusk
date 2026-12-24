/** 키보드와 마우스 입력을 받아 Viewpoint를 움직인다. */
import { floorAt, resolve } from '../world/colliders';
import { EYE } from '../world/layout';
import type { Viewpoint } from './viewpoint';

export class Walker {
  enabled = false;
  /** 발이 땅에 닿을 때마다 불린다. speed는 m/s */
  onStep: (speed: number) => void = () => {};
  private keys = new Set<string>(); private vx = 0; private vz = 0; private phase = 0; private sway = 0; private drag = false;
  constructor(private view: Viewpoint, private el: HTMLElement, private onLock: (on: boolean) => void) {
    addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) this.keys.add(e.code); }); addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => this.onLock(this.locked));
    document.addEventListener('mousemove', (e) => { if (!this.enabled || !(this.locked || this.drag)) return; const k = 0.0019; this.view.yaw -= Math.max(-120, Math.min(120, e.movementX)) * k; this.view.pitch = Math.max(-1.35, Math.min(1.4, this.view.pitch - Math.max(-120, Math.min(120, e.movementY)) * k)); });
    el.addEventListener('mousedown', () => { if (this.enabled && !this.locked) { this.drag = true; this.lock(); } }); addEventListener('mouseup', () => (this.drag = false));
  }
  get locked() { return document.pointerLockElement === this.el; }
  /** 마우스를 화면에 붙잡는다. 브라우저가 거절하면 누른 채 끌어서 볼 수 있다. */
  lock() { try { const r = this.el.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => {}); } catch { /* 끌어서 보기로 대신한다 */ } }
  update(dt: number) {
    if (!this.enabled) return; const v = this.view, on = (...k: string[]) => (k.some((q) => this.keys.has(q)) ? 1 : 0);
    let f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'); const l = Math.hypot(f, s) || 1, sp = on('ShiftLeft', 'ShiftRight') ? 3.4 : 1.45; f = (f / l) * sp; s = (s / l) * sp;
    const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), tx = -sy * f + cy * s, tz = -cy * f - sy * s, a = 1 - Math.exp(-dt * 7); this.vx += (tx - this.vx) * a; this.vz += (tz - this.vz) * a;
    const ox = v.pos.x, oz = v.pos.z, n = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.12)); for (let i = 0; i < n; i++) { v.pos.x += (this.vx * dt) / n; v.pos.z += (this.vz * dt) / n; resolve(v.pos); }
    v.pos.y += (EYE + floorAt(v.pos.x, v.pos.z) - v.pos.y) * (1 - Math.exp(-dt * 6)); // 매장 바닥은 18cm 높다
    const real = dt > 0 ? Math.hypot(v.pos.x - ox, v.pos.z - oz) / dt : 0, foot = Math.floor(this.phase / Math.PI + 0.5); this.phase += real * dt * (real > 2.3 ? 3.5 : 4.3); if (Math.floor(this.phase / Math.PI + 0.5) > foot) this.onStep(real); // 눈높이가 가장 낮을 때 발이 닿는다
    this.sway += (Math.min(real / 1.45, 1.5) - this.sway) * (1 - Math.exp(-dt * 6));
    v.offset.set(cy * Math.sin(this.phase) * 0.011 * this.sway, -Math.abs(Math.sin(this.phase)) * 0.021 * this.sway + 0.01 * this.sway, -sy * Math.sin(this.phase) * 0.011 * this.sway); v.roll = Math.sin(this.phase) * 0.0011 * this.sway;
  }
}
