/**
 * 형태를 쌓는 도구. DOM을 쓰지 않아 브라우저와 Node(빛 굽기)에서 똑같이 돌아간다.
 * 재질 이름별로 정점을 모으고, uv는 미터 단위다.
 */
import * as THREE from 'three';
import { signUv } from './signs';

export type MatKey =
  | 'steel'
  | 'conc'
  | 'floor'
  | 'tile'
  | 'paint'
  | 'panel'
  | 'metal'
  | 'inox'
  | 'wood'
  | 'rock'
  | 'bark'
  | 'leaf'
  | 'cloth'
  | 'sign'
  | 'glass'
  | 'glow'
  | 'turf'
  | 'goods'
  | 'body';
/** 켜지는 시점이 같은 발광체 묶음. 순서는 셰이더의 uGlow와 같다. */
export const GLOW = { store: 0, park: 1, orange: 2, green: 3, road: 4, train: 5, always: 6, flash: 7 } as const;
/** prims: 면 조각마다 [색인 시작, 정점 시작, 가로 칸 수 | 세로 칸 수 << 16]. 격자가 아닌 그물은 셋째 값이 -정점 수다. 멀리 있는 작은 조각을 빼고 그릴 때 쓴다. */
export class Part {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  prims: number[] = [];
}
export type RGB = [number, number, number];
export interface Opt {
  mat?: MatKey;
  col?: RGB;
  seg?: number;
  uvScale?: number;
}

const s2l = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** 0xRRGGBB (sRGB) → 선형 반사율 */
export const rgb = (h: number): RGB => [s2l(((h >> 16) & 255) / 255), s2l(((h >> 8) & 255) / 255), s2l((h & 255) / 255)];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Geo {
  parts = new Map<MatKey, Part>();
  private m = new THREE.Matrix4();
  mat: MatKey = 'paint';
  col: RGB = [0.5, 0.5, 0.5];
  seg = 1e9;
  /** 면을 나누는 간격의 배율. 먼 구간은 크게 잡아 정점을 줄인다 */
  coarse = 1;

  part(k: MatKey) {
    let p = this.parts.get(k);
    if (!p) this.parts.set(k, (p = new Part()));
    return p;
  }
  /** 이 안에서 만드는 것은 모두 옮기고 돌린다 */
  at(x: number, y: number, z: number, ry: number, fn: () => void, rx = 0, rz = 0) {
    const old = this.m.clone();
    this.m.multiply(
      new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)),
    );
    fn();
    this.m = old;
  }
  use(mat: MatKey, col?: RGB) {
    this.mat = mat;
    if (col) this.col = col;
    return this;
  }

  /** 격자 면. f(u,v)가 위치, 법선은 이웃에서 구하거나 직접 준다. */
  grid(nu: number, nv: number, f: (u: number, v: number) => [THREE.Vector3, THREE.Vector3, number, number], o: Opt = {}) {
    const p = this.part(o.mat ?? this.mat),
      c = o.col ?? this.col,
      base = p.pos.length / 3;
    p.prims.push(p.idx.length, base, nu | (nv << 16));
    const nm = new THREE.Matrix3().getNormalMatrix(this.m);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [q, n, s, t] = f(i / nu, j / nv);
        q.applyMatrix4(this.m);
        n.applyMatrix3(nm).normalize();
        p.pos.push(q.x, q.y, q.z);
        p.nor.push(n.x, n.y, n.z);
        p.uv.push(s, t);
        p.col.push(c[0], c[1], c[2]);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i,
          b = a + 1,
          d = a + nu + 1,
          e = d + 1;
        p.idx.push(a, b, e, a, e, d);
      }
  }
  /** 격자가 아닌 그물 */
  mesh(pos: THREE.Vector3[], nor: THREE.Vector3[], uv: [number, number][], col: RGB[], tri: number[], mat: MatKey = this.mat) {
    if (!tri.length) return;
    const p = this.part(mat),
      base = p.pos.length / 3,
      nm = new THREE.Matrix3().getNormalMatrix(this.m),
      q = new THREE.Vector3();
    p.prims.push(p.idx.length, base, -pos.length);
    pos.forEach((v, i) => {
      q.copy(v).applyMatrix4(this.m);
      p.pos.push(q.x, q.y, q.z);
      q.copy(nor[i]).applyMatrix3(nm).normalize();
      p.nor.push(q.x, q.y, q.z);
      p.uv.push(uv[i][0], uv[i][1]);
      p.col.push(col[i][0], col[i][1], col[i][2]);
    });
    for (const t of tri) p.idx.push(base + t);
  }
  /** 네 점 a,b,c,d (반시계) */
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, o: Opt = {}) {
    const n = b.clone().sub(a).cross(d.clone().sub(a));
    if (n.lengthSq() < 1e-12) n.copy(c).sub(b).cross(d.clone().sub(b));
    n.normalize();
    const lu = Math.max(a.distanceTo(b), d.distanceTo(c)),
      lv = Math.max(a.distanceTo(d), b.distanceTo(c)),
      s = (o.seg ?? this.seg) * this.coarse;
    const U = b.clone().sub(a).normalize(),
      W = n.clone().cross(U),
      off = a.x * 0.37 + a.y * 0.71 + a.z * 0.53,
      k = o.uvScale ?? 1;
    this.grid(
      Math.max(1, Math.ceil(lu / s)),
      Math.max(1, Math.ceil(lv / s)),
      (u, v) => {
        const q = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v),
          r = q.clone().sub(a);
        return [q, n.clone(), (r.dot(U) + off) * k, (r.dot(W) + off * 0.6) * k];
      },
      o,
    );
  }
  /** 여덟 꼭짓점 상자. skip으로 보이지 않는 면을 뺀다 (예: 'b' = 밑면) */
  hexa(v: THREE.Vector3[], o: Opt = {}, skip = '') {
    const [a, b, c, d, e, f, g, h] = v; // a..d 아랫면(시계 반대, 위에서 볼 때 -x-z, +x-z, +x+z, -x+z), e..h 윗면
    if (!skip.includes('b')) this.quad(a, b, c, d, o);
    if (!skip.includes('t')) this.quad(h, g, f, e, o);
    if (!skip.includes('n')) this.quad(b, a, e, f, o);
    if (!skip.includes('s')) this.quad(d, c, g, h, o);
    if (!skip.includes('w')) this.quad(a, d, h, e, o);
    if (!skip.includes('e')) this.quad(c, b, f, g, o);
  }
  /** 중심 (x,y,z), 크기 (w,h,d) */
  box(w: number, h: number, d: number, x: number, y: number, z: number, o: Opt = {}, skip = '') {
    const X = w / 2,
      Y = h / 2,
      Z = d / 2;
    this.hexa(
      [
        V(x - X, y - Y, z - Z),
        V(x + X, y - Y, z - Z),
        V(x + X, y - Y, z + Z),
        V(x - X, y - Y, z + Z),
        V(x - X, y + Y, z - Z),
        V(x + X, y + Y, z - Z),
        V(x + X, y + Y, z + Z),
        V(x - X, y + Y, z + Z),
      ],
      o,
      skip,
    );
  }
  /** 두 점을 잇는 사각 부재. side는 폭 방향, 두께는 시작·끝에서 다를 수 있다. */
  strut(p: THREE.Vector3, q: THREE.Vector3, w0: number, d0: number, w1 = w0, d1 = d0, side = V(1, 0, 0), o: Opt = {}) {
    const ax = q.clone().sub(p).normalize(),
      s = side.clone().addScaledVector(ax, -side.dot(ax)).normalize(),
      t = s.clone().cross(ax);
    const c = (o0: THREE.Vector3, a: number, b: number) => o0.clone().addScaledVector(s, a).addScaledVector(t, b);
    this.hexa(
      [
        c(p, -w0 / 2, -d0 / 2),
        c(p, w0 / 2, -d0 / 2),
        c(p, w0 / 2, d0 / 2),
        c(p, -w0 / 2, d0 / 2),
        c(q, -w1 / 2, -d1 / 2),
        c(q, w1 / 2, -d1 / 2),
        c(q, w1 / 2, d1 / 2),
        c(q, -w1 / 2, d1 / 2),
      ],
      o,
    );
  }
  /** 원기둥·원뿔대 (축 +Y, 밑면 중심 기준) */
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, n = 12, o: Opt = {}, caps = true) {
    const s = (o.seg ?? this.seg) * this.coarse,
      sl = (r0 - r1) / h;
    this.grid(
      n,
      Math.max(1, Math.ceil(h / s)),
      (u, v) => {
        const a = -u * Math.PI * 2,
          r = r0 + (r1 - r0) * v,
          cx = Math.cos(a),
          sz = Math.sin(a);
        return [V(x + cx * r, y + h * v, z + sz * r), V(cx, sl, sz).normalize(), u * Math.PI * 2 * Math.max(r0, r1), h * v];
      },
      o,
    );
    if (caps)
      for (const [r, yy, up] of [
        [r1, y + h, 1],
        [r0, y, -1],
      ] as const)
        if (r > 0.001)
          this.grid(
            n,
            1,
            (u, v) => {
              const a = -u * Math.PI * 2 * up,
                q = r * (1 - v);
              return [V(x + Math.cos(a) * q, yy, z + Math.sin(a) * q), V(0, up, 0), Math.cos(a) * q, Math.sin(a) * q];
            },
            o,
          );
  }
  /** 모서리를 둥글린 상자. y는 밑면 높이, r은 세로 모서리, c는 윗면 가장자리를 깎는 폭 */
  rbox(w: number, h: number, d: number, x: number, y: number, z: number, r = 0.04, o: Opt = {}, c = Math.min(r, h / 3), n = 4) {
    const p: [number, number, number, number][] = [],
      s = (o.seg ?? this.seg) * this.coarse,
      X = w / 2 - r,
      Z = d / 2 - r;
    for (let q = 0; q <= 4; q++) {
      const m = -(q + 0.5) * 1.5708,
        sx = Math.sign(Math.cos(m)),
        sz = Math.sign(Math.sin(m)),
        at = (a: number): [number, number, number, number] => [
          sx * X + Math.cos(a) * r,
          sz * Z + Math.sin(a) * r,
          Math.cos(a),
          Math.sin(a),
        ],
        first = at(-q * 1.5708);
      if (q) {
        const l = p[p.length - 1],
          k = Math.min(40, Math.ceil(Math.hypot(first[0] - l[0], first[1] - l[1]) / s));
        for (let i = 1; i < k; i++) p.push([l[0] + ((first[0] - l[0]) * i) / k, l[1] + ((first[1] - l[1]) * i) / k, l[2], l[3]]);
      }
      if (q === 4) {
        p.push(first);
        break;
      }
      for (let i = 0; i <= n; i++) p.push(at((-q - i / n) * 1.5708));
    }
    const nv = Math.max(1, Math.ceil((h - c) / s)),
      rows: [number, number, number][] = Array.from({ length: nv + 1 }, (_, i) => [((h - c) * i) / nv, 0, 0]);
    if (c > 0)
      for (let k = 1; k <= 3; k++) {
        const t = (k / 3) * 1.5708;
        rows.push([h - c + c * Math.sin(t), c * (1 - Math.cos(t)), Math.sin(t)]);
      }
    let L = 0;
    const len = p.map((q, i) => (i ? (L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])) : 0)),
      inner = Math.min(c, r + Math.min(X, Z));
    this.grid(
      p.length - 1,
      rows.length - 1,
      (u, v) => {
        const i = Math.round(u * (p.length - 1)),
          q = p[i],
          [yy, ins, ny] = rows[Math.round(v * (rows.length - 1))],
          f = Math.sqrt(Math.max(0, 1 - ny * ny));
        return [V(x + q[0] - q[2] * ins, y + yy, z + q[1] - q[3] * ins), V(q[2] * f, ny, q[3] * f), len[i], yy];
      },
      o,
    );
    for (const up of [1, -1])
      this.grid(
        p.length - 1,
        1,
        (u, v) => {
          const i = Math.round(u * (p.length - 1)),
            q = p[up > 0 ? i : p.length - 1 - i],
            e = up > 0 ? inner : 0,
            k = 1 - v;
          return [V(x + (q[0] - q[2] * e) * k, up > 0 ? y + h : y, z + (q[1] - q[3] * e) * k), V(0, up, 0), q[0] * k, q[1] * k];
        },
        o,
      );
  }
  /** 옆모습(z,y 점들, 반시계)을 x축으로 뽑은 덩어리 */
  prism(prof: [number, number][], w: number, x: number, o: Opt = {}) {
    const n = prof.length;
    for (let i = 0; i < n; i++) {
      const [z0, y0] = prof[i],
        [z1, y1] = prof[(i + 1) % n];
      this.quad(V(x + w / 2, y0, z0), V(x + w / 2, y1, z1), V(x - w / 2, y1, z1), V(x - w / 2, y0, z0), o);
    }
    const cz = prof.reduce((a, q) => a + q[0], 0) / n,
      cy = prof.reduce((a, q) => a + q[1], 0) / n;
    for (const s of [1, -1])
      this.grid(
        n,
        1,
        (u, v) => {
          const i = Math.round(u * n) % n,
            q = prof[s > 0 ? i : (n - i) % n],
            k = 1 - v;
          return [V(x + (s * w) / 2, cy + (q[1] - cy) * k, cz + (q[0] - cz) * k), V(s, 0, 0), q[0] * k, q[1] * k];
        },
        o,
      );
  }
  /** 점들을 잇는 둥근 관 */
  tube(pts: THREE.Vector3[], r: number, n = 8, o: Opt = {}) {
    let acc = 0;
    const f: { p: THREE.Vector3; s: THREE.Vector3; t: THREE.Vector3; l: number }[] = [];
    pts.forEach((p, i) => {
      const d = (pts[i + 1] ?? p)
          .clone()
          .sub(pts[i - 1] ?? p)
          .normalize(),
        ref = Math.abs(d.y) > 0.95 ? V(1, 0, 0) : V(0, 1, 0);
      const s = i
        ? f[i - 1].s
            .clone()
            .addScaledVector(d, -f[i - 1].s.dot(d))
            .normalize()
        : ref.cross(d).normalize();
      if (i) acc += p.distanceTo(pts[i - 1]);
      f.push({ p, s, t: d.clone().cross(s), l: acc });
    });
    this.grid(
      n,
      pts.length - 1,
      (u, v) => {
        const k = f[Math.round(v * (pts.length - 1))],
          a = u * Math.PI * 2,
          nn = k.s.clone().multiplyScalar(Math.cos(a)).addScaledVector(k.t, Math.sin(a));
        return [k.p.clone().addScaledVector(nn, r), nn, u * Math.PI * 2 * r, k.l];
      },
      o,
    );
  }
  /** 닫힌 외곽선(xz, 위에서 볼 때 반시계)을 세워 올린 벽. taper는 높이 비율에 따른 배율 */
  wall(pts: [number, number, number, number][], h: number, y: number, nv: number, taper: (v: number) => [number, number], o: Opt = {}) {
    let len = 0;
    const L = pts.map((p, i) => (i ? (len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0));
    this.grid(
      pts.length - 1,
      nv,
      (u, v) => {
        const i = Math.round(u * (pts.length - 1)),
          p = pts[i],
          [sx, sz] = taper(v);
        return [V(p[0] * sx, y + h * v, p[1] * sz), V(p[2], 0, p[3]), L[i], h * v];
      },
      o,
    );
  }
  /** 발광면. uv에 (묶음, 세기)를 담는다. */
  glow(group: number, power: number, col: RGB, fn: () => void) {
    const p = this.part('glow'),
      i0 = p.uv.length,
      om = this.mat,
      oc = this.col,
      os = this.seg;
    this.mat = 'glow';
    this.col = col;
    this.seg = 1e9;
    fn();
    this.mat = om;
    this.col = oc;
    this.seg = os;
    for (let i = i0; i < p.uv.length; i += 2) {
      p.uv[i] = group;
      p.uv[i + 1] = power;
    }
  }
  /** 그림판의 그림을 붙인 판 (중심, 로컬 +Z를 본다). em이 있으면 그 묶음(group)과 함께 빛난다. */
  sign(name: string, w: number, h: number, x: number, y: number, z: number, em = 0, group: number = GLOW.store, ry = 0) {
    const [u0, v0, u1, v1] = signUv(name),
      c = Math.cos(ry),
      s = Math.sin(ry);
    this.grid(
      Math.max(1, Math.ceil(w / 0.7)),
      Math.max(1, Math.ceil(h / 0.7)),
      (u, v) => [V(x + (u - 0.5) * w * c, y + (v - 0.5) * h, z - (u - 0.5) * w * s), V(s, 0, c), u0 + (u1 - u0) * u, v0 + (v1 - v0) * v],
      { mat: 'sign', col: [em, group, 1] },
    );
  }
  /** 원통에 두른 그림 (컵, 캔) */
  signCyl(name: string, r0: number, r1: number, h: number, x: number, y: number, z: number, n = 9, turn = 0) {
    const [u0, v0, u1, v1] = signUv(name);
    this.grid(
      n,
      1,
      (u, v) => {
        const a = -u * Math.PI * 2 + turn,
          r = r0 + (r1 - r0) * v;
        return [
          V(x + Math.cos(a) * r, y + h * v, z + Math.sin(a) * r),
          V(Math.cos(a), 0, Math.sin(a)),
          u0 + (u1 - u0) * u,
          v0 + (v1 - v0) * v,
        ];
      },
      { mat: 'sign', col: [0, 0, 1] },
    );
  }
  /** 만들어 둔 모든 정점을 옮긴다. f는 새 위치와 회전각(Y축)을 준다. */
  warp(f: (x: number, z: number) => { x: number; z: number; heading: number }) {
    for (const p of this.parts.values())
      for (let i = 0; i < p.pos.length; i += 3) {
        const q = f(p.pos[i], p.pos[i + 2]),
          c = Math.cos(q.heading),
          s = Math.sin(q.heading),
          nx = p.nor[i],
          nz = p.nor[i + 2];
        p.pos[i] = q.x;
        p.pos[i + 2] = q.z;
        p.nor[i] = nx * c - nz * s;
        p.nor[i + 2] = nx * s + nz * c;
      }
  }
  get vertexCount() {
    let n = 0;
    for (const p of this.parts.values()) n += p.pos.length / 3;
    return n;
  }
}

export interface Light {
  basis: 'store' | 'park' | 'orange' | 'green' | 'road';
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  power: number;
  /** 빔 폭: cos^n */ n: number;
  rect?: [THREE.Vector3, THREE.Vector3];
  range: number;
  /** 끝으로 갈수록 0이 되게 한다 */ fade?: boolean;
}
/** 한 번 만들어 여러 자리에 놓는 덩어리. 빛은 bakeAt번째 자리에서 굽는다. */
export interface Chunk {
  name: string;
  geo: Geo;
  z: number[];
  bakeAt: number;
  lights: Light[];
  /** near: 매장 안이나 문 앞에서만, far: 그 밖에서만 그린다 */ show?: 'near' | 'far';
}
export { V as v3 };
