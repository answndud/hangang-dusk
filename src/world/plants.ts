/** 잎이 거의 떨어진 버드나무와 억새. leaf 재질의 uv.x는 바람에 흔들리는 폭이다. */
import { rng } from '../core/rng';
import { Geo, rgb, v3 } from './geo';
import { SHORE } from './layout';

export const TREES: [number, number, number][] = [[-57, -1.5, 1.0], [-30, -15, 1.1], [-9, -13, 0.95], [14, 5, 1.05], [-78, 4, 1.1], [32, -6, 1], [-52, -22, 1.15]];
type P3 = ReturnType<typeof v3>;
function willow(g: Geo, x: number, z: number, k: number, seed: number) {
  const r = rng(seed), hang: P3[] = [];
  /** 휘면서 가늘어지는 가지. 깊이 0 줄기, 1 굵은 가지, 2 잔가지, 3 늘어지기 시작하는 끝가지 */
  const limb = (p: P3, d: P3, len: number, r0: number, depth: number) => {
    const n = depth === 0 ? 6 : 5, pts = [p.clone()], q = p.clone(), dir = d.clone(), r1 = r0 * (depth === 0 ? 0.62 : depth === 3 ? 0.3 : 0.42);
    for (let i = 0; i < n; i++) { const w = depth === 0 ? 0.13 : 0.3; dir.x += (r() - 0.5) * w; dir.z += (r() - 0.5) * w; dir.y += [0.05, 0.1, -0.02, -0.3][depth]; dir.normalize(); q.addScaledVector(dir, len / n); pts.push(q.clone()); }
    const m = [12, 8, 5, 3][depth], R = (v: number) => (r0 + (r1 - r0) * v) * (depth === 0 ? 1 + 0.7 * Math.exp(-v * 14) : 1), S: P3[] = [];
    pts.forEach((c, i) => { const ax = (pts[i + 1] ?? c).clone().sub(pts[i - 1] ?? c).normalize(), s = (i ? S[i - 1].clone() : Math.abs(ax.x) > 0.9 ? v3(0, 0, 1) : v3(1, 0, 0)); s.addScaledVector(ax, -s.dot(ax)).normalize(); S.push(s); });
    g.grid(m, n, (u, v) => { const i = Math.round(v * n), ax = (pts[i + 1] ?? pts[i]).clone().sub(pts[i - 1] ?? pts[i]).normalize(), t = ax.cross(S[i]), a = u * 6.2832, no = S[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)); return [pts[i].clone().addScaledVector(no, R(v) * (depth === 0 ? 1 + 0.08 * Math.sin(a * 5 + v * 3) : 1)), no, u * 6.28 * r0, v * len]; });
    if (depth === 3) { hang.push(...pts.slice(1)); return; }
    const c = [7, 5, 4][depth]; for (let i = 0; i < c; i++) { const u = depth === 0 ? 0.55 + 0.45 * ((i + r()) / c) : 0.35 + 0.65 * ((i + r()) / c), f = u * n, j = Math.min(n - 1, Math.floor(f)), at = pts[j].clone().lerp(pts[j + 1], f - j), a = i * 2.4 + r() * 1.2, base = dir.clone(), out = v3(Math.cos(a), 0, Math.sin(a)); limb(at, out.multiplyScalar(depth === 0 ? 0.75 : 0.85).addScaledVector(base, depth === 0 ? 0.75 : 0.6).add(v3(0, 0.12, 0)).normalize(), len * [0.92, 0.6, 0.62][depth] * (0.75 + r() * 0.5), R(u) * (depth === 0 ? 0.5 : 0.55), depth + 1); }
  };
  g.at(x, 0, z, seed, () => {
    g.use('bark', rgb(0x54463a)); limb(v3(0, -0.05, 0), v3(0.08, 1, 0.04), 3.5 * k, 0.23 * k, 0);
    for (const t of hang) {
      const L = Math.min(t.y - 1.9, 0.8 + r() * 3.0); if (L < 0.5) continue; const a = r() * 6.28, out = 0.1 + r() * 0.3, P = (u: number) => v3(t.x + Math.cos(a) * out * Math.sin(u * 1.5), t.y - L * u, t.z + Math.sin(a) * out * Math.sin(u * 1.5));
      const col = rgb(r() < 0.5 ? 0x4a3c26 : 0x40381f), q = r() < 0.5; g.grid(1, 4, (u, v) => { const p = P(v), w = 0.0055 * (1 - v * 0.6) * (u - 0.5) * 2; return [q ? p.add(v3(w, 0, 0)) : p.add(v3(0, 0, w)), q ? v3(0, 0.4, 1) : v3(1, 0.4, 0), 0.16 * v * v, 0]; }, { mat: 'leaf', col });
      const m = r() < 0.55 ? Math.floor(r() * 4) : 0; for (let i = 0; i < m; i++) { const v = 0.3 + r() * 0.68, p = P(v), b = r() * 6.28, l = 0.05 + r() * 0.04, c = rgb([0x9a8a3a, 0x7d7a32, 0xa8873a, 0x6e5a2c][Math.floor(r() * 4)]); g.grid(1, 1, (u, w) => [v3(p.x + Math.cos(b) * (u - 0.5) * 0.014 + Math.sin(b) * w * 0.02, p.y - w * l, p.z + Math.sin(b) * (u - 0.5) * 0.014), v3(-Math.sin(b), 0.4, Math.cos(b)), 0.16 * v * v, 0], { mat: 'leaf', col: c }); }
    }
  });
}
function reeds(g: Geo, x: number, z: number, seed: number) {
  const r = rng(seed), y0 = z > SHORE.edgeZ ? -0.3 : 0;
  for (let i = 0; i < 15; i++) {
    const a = r() * 6.28, q = r() * 0.32, h = 0.75 + r() * 0.65, lean = 0.12 + r() * 0.4, bx = x + Math.cos(a) * q, bz = z + Math.sin(a) * q, w = 0.007 + r() * 0.006, plume = r() < 0.6, c = Math.cos(a), s = Math.sin(a);
    g.grid(1, 4, (u, v) => [v3(bx + c * lean * v * v - s * (u - 0.5) * w * 2 * (1.15 - v), y0 + h * v * (plume ? 1 : 0.8) - 0.05, bz + s * lean * v * v + c * (u - 0.5) * w * 2 * (1.15 - v)), v3(c, 0.3, s), 0.07 * v * v, 0], { mat: 'leaf', col: rgb(r() < 0.6 ? 0x8a7848 : 0x6a6238) });
    if (plume) for (let k = 0; k < 13; k++) { const b = a + (r() - 0.5) * 2.4, u0 = k / 13, tx = bx + c * lean * (0.86 + 0.14 * u0), tz = bz + s * lean * (0.86 + 0.14 * u0), l = 0.13 + r() * 0.12, sp = 0.05 + r() * 0.05, y1 = y0 + h * (0.84 + 0.15 * u0); g.grid(1, 3, (u, v) => { const ww = (u - 0.5) * 0.011 * (1.1 - v * 0.8); return [v3(tx + Math.cos(b) * sp * v - Math.sin(b) * ww, y1 + l * (Math.sin(v * 2.1) * 0.95), tz + Math.sin(b) * sp * v + Math.cos(b) * ww), v3(Math.cos(b), 0.6, Math.sin(b)), 0.07 + 0.03 * v, 0]; }, { mat: 'leaf', col: rgb([0xb9a98c, 0xa8977a, 0xc6b89c][k % 3]) }); }
  }
}
export function plants(g: Geo) {
  TREES.forEach(([x, z, k], i) => willow(g, x, z, k, 31 + i * 17));
  const r = rng(61); for (const [x0, x1, n] of [[-13, -6.5, 9], [2, 14, 14], [-33, -29, 5], [-60, -48, 13], [-86, -74, 11], [24, 40, 12]] as const) for (let i = 0; i < n; i++) reeds(g, x0 + r() * (x1 - x0), 19.25 + r() * 1.5, 700 + i + Math.round(x0 * 9));
  // 나무 아래 흙을 두른 돌테
  g.use('conc', rgb(0x7d7a75)); for (const [x, z] of TREES) { for (const s of [-1, 1]) { g.box(1.7, 0.12, 0.12, x, 0.05, z + s * 0.8, { seg: 0.6 }, 'b'); g.box(0.12, 0.12, 1.5, x + s * 0.8, 0.05, z, { seg: 0.6 }, 'b'); } } g.use('rock', rgb(0x3a3028)); for (const [x, z] of TREES) g.box(1.5, 0.06, 1.5, x, 0.02, z, { seg: 0.5 }, 'b');
}
