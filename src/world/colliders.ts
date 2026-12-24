/** 부딪히는 것들의 바닥 모양. 현장 좌표. */
import { BRIDGE, SHORE, STORE } from './layout';
import { TREES } from './plants';
import { BENCHES, CCTV, LAMPS, PARK_SIGN, RACK } from './props';
import { TABLES } from './yard';

interface Box { x: number; z: number; hw: number; hd: number; c: number; s: number }
const boxes: Box[] = [], circles: [number, number, number][] = [];
const box = (x: number, z: number, w: number, d: number, ry = 0) => boxes.push({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
const inStore = (x: number, z: number, w: number, d: number) => { const c = Math.cos(STORE.rot), s = Math.sin(STORE.rot); box(STORE.x + x * c + z * s, STORE.z - x * s + z * c, w, d, STORE.rot); };
const W = STORE.w / 2, D = STORE.d / 2;
inStore(0, 0.1, STORE.w + 0.5, STORE.d + 0.9); inStore(W + 0.62, -0.4, 1.3, STORE.d); inStore(-W - 0.42, 0.05, 0.6, 2.4); inStore(-3.05, D + 0.62, 2, 0.75); inStore(3.35, D + 0.5, 1.4, 0.75); inStore(3.33, D + 1.95, 2.1, 0.55); inStore(1.55, D + 1.75, 0.7, 0.65); inStore(-1.32, D + 0.52, 0.65, 0.45); inStore(4.75, 1.9, 0.4, 0.5);
TABLES.forEach(([x, z, r]) => box(x, z, 1.85, 1.75, r)); BENCHES.forEach(([x, z, r]) => box(x, z - 0.05, 1.85, 0.6, r)); box(PARK_SIGN[0], PARK_SIGN[1], 2, 0.3, PARK_SIGN[2]); box(RACK.x, RACK.z + 0.35, RACK.n * 0.62 + 1.6, 2.1, 0.32); TREES.forEach(([x, z]) => box(x, z, 1.75, 1.75));
LAMPS.forEach(([x, z]) => circles.push([x, z, 0.15])); circles.push([CCTV[0], CCTV[1], 0.1]); box(-30.5, 18.4, 0.95, 0.35); box(-70, 18.4, 0.95, 0.35);
for (const z of [-20]) for (const s of [-1, 1]) circles.push([BRIDGE.x + s * 8.3, z, 1.5]);

export const WALK = { x0: -106, x1: 40, z0: -34, z1: SHORE.railZ - 0.06 };
const R = 0.27;
/** 걸어간 자리를 물체 밖으로 밀어낸다. 모서리에서는 미끄러진다. */
export function resolve(p: { x: number; z: number }) {
  for (let it = 0; it < 3; it++) {
    for (const b of boxes) {
      const dx = p.x - b.x, dz = p.z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, ox = b.hw + R - Math.abs(u), oz = b.hd + R - Math.abs(v); if (ox <= 0 || oz <= 0) continue;
      let nu = u, nv = v; if (ox < oz) nu = Math.sign(u || 1) * (b.hw + R); else nv = Math.sign(v || 1) * (b.hd + R);
      p.x = b.x + nu * b.c + nv * b.s; p.z = b.z - nu * b.s + nv * b.c;
    }
    for (const [x, z, r] of circles) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r + R) { const k = (r + R) / (d || 1e-6); p.x = x + dx * k; p.z = z + dz * k; } }
    p.x = Math.min(WALK.x1, Math.max(WALK.x0, p.x)); p.z = Math.min(WALK.z1 - R, Math.max(WALK.z0, p.z));
  }
}
