/**
 * 부피로 빚는 도구. 거리 함수(안쪽이 음수)를 섞어 만든 덩어리의 겉면을 그물로 뽑는다.
 * 살과 옷처럼 이음새 없이 이어져야 하는 형태에 쓴다. 굽기 도구에서만 돈다.
 */
import * as THREE from 'three';
import type { Geo, MatKey, RGB } from '../../src/world/geo';

export type Field = (x: number, y: number, z: number) => number;
export type P3 = readonly [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));
/** k만큼의 폭에서 부드럽게 합치기, 파내기 */
export const join = (a: number, b: number, k: number) => {
  const h = k - Math.abs(a - b);
  return h <= 0 ? Math.min(a, b) : Math.min(a, b) - (h * h) / (4 * k);
};
export const carve = (a: number, b: number, k: number) => -join(-a, b, k);
export const ball = (x: number, y: number, z: number, c: P3, r: number) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (x: number, y: number, z: number, c: P3, r: P3) => {
  const a = (x - c[0]) / r[0],
    b = (y - c[1]) / r[1],
    d = (z - c[2]) / r[2],
    k = Math.sqrt(a * a + b * b + d * d),
    q = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2);
  return q < 1e-9 ? -Math.min(...r) : (k * (k - 1)) / q;
};
/** 양 끝의 굵기가 다른 둥근 막대 */
export const bone = (x: number, y: number, z: number, a: P3, b: P3, r0: number, r1 = r0) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2],
    px = x - a[0],
    py = y - a[1],
    pz = z - a[2],
    t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz));
  return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - (r0 + (r1 - r0) * t);
};
const hash = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 매끈한 잡음, -1~1 */
export const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z),
    f = (t: number) => t * t * (3 - 2 * t),
    u = f(x - i),
    v = f(y - j),
    w = f(z - k),
    l = (a: number, b: number, t: number) => a + (b - a) * t;
  return (
    2 *
      l(
        l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
        l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
        w,
      ) -
    1
  );
};

export const slope = (f: Field, x: number, y: number, z: number, e: number): THREE.Vector3 =>
  new THREE.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).divideScalar(2 * e);
/** 점을 겉면으로 옮긴다 */
export const settle = (f: Field, p: THREE.Vector3, times = 3, e = 0.0008, lift = 0): THREE.Vector3 => {
  for (let i = 0; i < times; i++) {
    const n = slope(f, p.x, p.y, p.z, e),
      l = n.lengthSq();
    if (l < 1e-6) break;
    p.addScaledVector(n, -clamp((f(p.x, p.y, p.z) - lift) / l, -0.03, 0.03));
  }
  return p;
};

export interface Skin {
  col: RGB;
  hair?: number;
  skin?: number;
}
/** 가까운 것에 가려 어두워지는 정도 (1이면 트인 곳) */
export const shade = (all: Field, p: THREE.Vector3, n: THREE.Vector3): number => {
  let o = 0,
    w = 1;
  for (const h of [0.006, 0.015, 0.034, 0.075]) {
    o += w * Math.max(0, (h - all(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h)) / h);
    w *= 0.8;
  }
  return clamp(1 - o * 0.68, 0.09, 1);
};
/** 그늘진 살은 붉게, 천은 제 색으로 어두워진다 */
export const dim = (s: Skin, a: number): RGB => {
  const k = s.skin ?? 0;
  return [s.col[0] * a ** (1 - 0.32 * k), s.col[1] * a ** (1 + 0.04 * k), s.col[2] * a ** (1 + 0.1 * k)];
};

export interface Shell {
  box: readonly [number, number, number, number, number, number];
  cell: number;
  paint: (p: THREE.Vector3, n: THREE.Vector3) => Skin;
  all: Field;
  hide?: Field;
  mat?: MatKey;
}
/** 거리 함수의 겉면을 그물로 뽑아 g에 넣는다. hide가 음수인 자리는 다른 것에 덮여 보이지 않으므로 뺀다 */
export function shell(g: Geo, f: Field, o: Shell) {
  const h = o.cell,
    [x0, y0, z0, x1, y1, z1] = o.box,
    B = 4,
    nx = Math.ceil((x1 - x0) / h / B) * B,
    ny = Math.ceil((y1 - y0) / h / B) * B,
    nz = Math.ceil((z1 - z0) / h / B) * B,
    sx = nx + 1,
    sy = ny + 1;
  const val = new Float32Array(sx * sy * (nz + 1)).fill(NaN),
    id = new Map<number, number>(),
    at = (i: number, j: number, k: number) => {
      const q = i + sx * (j + sy * k);
      let v = val[q];
      if (v !== v) v = val[q] = f(x0 + i * h, y0 + j * h, z0 + k * h);
      return v;
    };
  const pos: THREE.Vector3[] = [],
    nor: THREE.Vector3[] = [],
    cells: [number, number, number][] = [],
    reach = h * B * 0.87 * 1.5 + 0.004;
  for (let c = 0; c < nz; c += B)
    for (let b = 0; b < ny; b += B)
      for (let a = 0; a < nx; a += B) {
        if (Math.abs(f(x0 + (a + B / 2) * h, y0 + (b + B / 2) * h, z0 + (c + B / 2) * h)) > reach) continue;
        for (let k = c; k < c + B; k++)
          for (let j = b; j < b + B; j++)
            for (let i = a; i < a + B; i++) {
              let s = 0;
              const v = [0, 0, 0, 0, 0, 0, 0, 0];
              for (let q = 0; q < 8; q++) if ((v[q] = at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))) < 0) s |= 1 << q;
              if (s === 0 || s === 255) continue;
              let px = 0,
                py = 0,
                pz = 0,
                m = 0;
              for (const [p, q] of EDGES)
                if (v[p] < 0 !== v[q] < 0) {
                  const t = v[p] / (v[p] - v[q]);
                  px += (p & 1) + ((q & 1) - (p & 1)) * t;
                  py += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t;
                  pz += (p >> 2) + ((q >> 2) - (p >> 2)) * t;
                  m++;
                }
              const q = new THREE.Vector3(x0 + (i + px / m) * h, y0 + (j + py / m) * h, z0 + (k + pz / m) * h),
                was = q.clone();
              settle(f, q, 2, h * 0.3);
              if (q.distanceTo(was) > h * 0.7) q.copy(was);
              if (o.hide && o.hide(q.x, q.y, q.z) < 0) continue;
              id.set(i + sx * (j + sy * k), pos.length);
              pos.push(q);
              nor.push(slope(f, q.x, q.y, q.z, h * 0.4).normalize());
              cells.push([i, j, k]);
            }
      }
  const tri: number[] = [],
    quad = (a?: number, b?: number, c?: number, d?: number, flip = false) => {
      if (a === undefined || b === undefined || c === undefined || d === undefined) return;
      if (pos[a].distanceToSquared(pos[c]) < pos[b].distanceToSquared(pos[d])) {
        if (flip) tri.push(a, c, b, a, d, c);
        else tri.push(a, b, c, a, c, d);
      } else if (flip) tri.push(a, d, b, b, d, c);
      else tri.push(a, b, d, b, c, d);
    };
  const I = (i: number, j: number, k: number) => id.get(i + sx * (j + sy * k));
  for (const [i, j, k] of cells) {
    const v = at(i, j, k) < 0;
    if (j && k && v !== at(i + 1, j, k) < 0) quad(I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k), !v);
    if (i && k && v !== at(i, j + 1, k) < 0) quad(I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1), !v);
    if (i && j && v !== at(i, j, k + 1) < 0) quad(I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k), !v);
  }
  const skins = pos.map((p, i) => {
    const s = o.paint(p, nor[i]);
    return { ...s, col: dim(s, shade(o.all, p, nor[i])) };
  });
  g.mesh(
    pos,
    nor,
    skins.map((s) => [s.hair ?? 0, s.skin ?? 0]),
    skins.map((s) => s.col),
    tri,
    o.mat ?? 'body',
  );
}
const EDGES: [number, number][] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

/** 바깥에서 안으로(-out 방향) 들어가다 처음 만나는 겉면. 주름에 밀려 옆으로 새지 않는다 */
export const drop = (f: Field, p: THREE.Vector3, out: THREE.Vector3, from = 0.03, to = 0.04): THREE.Vector3 => {
  const at = (t: number) => f(p.x + out.x * t, p.y + out.y * t, p.z + out.z * t);
  let hi = from;
  while (hi > -to && at(hi) > 0) hi -= 0.002;
  let lo = hi;
  hi += 0.002;
  for (let i = 0; i < 8; i++) {
    const m = (lo + hi) / 2;
    if (at(m) > 0) hi = m;
    else lo = m;
  }
  return p.addScaledVector(out, hi);
};
/** 겉면을 따라 붙는 띠: 단, 지퍼, 봉제선. path는 u에서의 자리와 폭 방향을 준다 */
export function ribbon(
  g: Geo,
  f: Field,
  nu: number,
  nv: number,
  width: number,
  lift: number,
  path: (u: number) => [THREE.Vector3, THREE.Vector3, THREE.Vector3?],
  paint: (u: number, v: number) => Skin,
  all: Field,
  flip = false,
) {
  const pos: THREE.Vector3[] = [],
    nor: THREE.Vector3[] = [],
    col: RGB[] = [],
    uv: [number, number][] = [],
    tri: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [c, w, out] = path(i / nu),
        v = j / nv,
        q = c.clone().addScaledVector(w, (v - 0.5) * width),
        p = out ? drop(f, q, out) : settle(f, q, 4),
        n = slope(f, p.x, p.y, p.z, 0.004).normalize(),
        edge = nv > 2 && (j === 0 || j === nv) ? -0.0008 : lift;
      p.addScaledVector(n, edge);
      const s = paint(i / nu, v);
      pos.push(p);
      nor.push(n);
      uv.push([s.hair ?? 0, s.skin ?? 0]);
      col.push(dim(s, shade(all, p.clone().addScaledVector(n, 0.001), n)));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = b + nu + 1,
        d = a + nu + 1;
      if (flip) tri.push(a, c, b, a, d, c);
      else tri.push(a, b, c, a, c, d);
    }
  g.mesh(pos, nor, uv, col, tri, 'body');
}
