/** 동쪽 잔디밭: 달 모양 조명 조형물과 둥근 벤치, 접어 둔 그늘막과 돗자리, 그네 의자. 현장 좌표. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { MOON } from './zones';

const DARK = rgb(0x2a2d31),
  GALV = rgb(0x8d9196);
export const SWING: [number, number, number][] = [[14.6, 7.6, 0.12]],
  TENTS: [number, number, number][] = [
    [19.6, 1.4, 0.5],
    [22.4, -1.2, -0.7],
  ],
  MATS: [number, number, number][] = [[17.2, -1.4, 0.3]],
  RULE: [number, number, number] = [9.6, -5.6, -1.2];

export function east(g: Geo, lights: Light[]) {
  moon(g, lights);
  for (const [x, z, ry] of SWING) g.at(x, 0, z, ry, () => swing(g));
  TENTS.forEach(([x, z, ry], i) => g.at(x, 0, z, ry, () => tent(g, i)));
  for (const [x, z, ry] of MATS) g.at(x, 0, z, ry, () => mat(g));
  g.at(RULE[0], 0, RULE[1], RULE[2], () => {
    g.use('metal', DARK);
    for (const s of [-0.42, 0.42]) g.box(0.04, 0.95, 0.04, s, 0.47, 0);
    g.at(
      0,
      0.92,
      0.02,
      0,
      () => {
        g.box(1.0, 0.4, 0.025, 0, 0, 0);
        g.sign('lawnRule', 0.97, 0.36, 0, 0, 0.014);
      },
      -0.5,
    );
  });
}
/** 부드러운 3차원 잡음 (0..1) */
function noise3(x: number, y: number, z: number) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    f = (t: number) => t * t * (3 - 2 * t),
    u = f(x - X),
    v = f(y - Y),
    w = f(z - Z),
    h = (i: number, j: number, k: number) => rng((X + i) * 7919 + (Y + j) * 104729 + (Z + k) * 1299709)(),
    m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(
    m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), v),
    m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), v),
    w,
  );
}
function moon(g: Geo, lights: Light[]) {
  const { x, z, r: R } = MOON,
    cy = R + 0.62,
    r = rng(8);
  g.at(x, 0, z, 0, () => {
    // 달: 어두운 바다와 밝은 고지. 정점마다 밝기를 달리한다
    const craters = Array.from({ length: 34 }, () => {
        const a = r() * 6.283,
          y = r() * 2 - 1,
          q = Math.sqrt(1 - y * y);
        return { p: v3(q * Math.cos(a), y, q * Math.sin(a)), s: 0.05 + r() ** 2 * 0.16 };
      }),
      part = g.part('glow'),
      i0 = part.col.length;
    g.glow(GLOW.always, 1.2, rgb(0xffe9c4), () =>
      g.grid(96, 56, (u, v) => {
        const a = u * 6.2832,
          b = v * Math.PI,
          d = v3(Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a));
        return [
          d
            .clone()
            .multiplyScalar(R)
            .add(v3(0, cy, 0)),
          d,
          0,
          0,
        ];
      }),
    );
    for (let i = i0, j = 0; i < part.col.length; i += 3, j++) {
      const k = (i / 3) * 3,
        d = v3(part.nor[k], part.nor[k + 1], part.nor[k + 2]),
        m =
          noise3(d.x * 1.7 + 5, d.y * 1.7 + 9, d.z * 1.7 + 3) * 0.6 +
          noise3(d.x * 4 + 1, d.y * 4 + 2, d.z * 4 + 7) * 0.28 +
          noise3(d.x * 9, d.y * 9 + 20, d.z * 9 + 4) * 0.12,
        sea = Math.max(0, Math.min(1, (m - 0.44) * 6));
      let q = (0.46 + 0.54 * sea) * (0.88 + 0.24 * noise3(d.x * 21, d.y * 21 + 3, d.z * 21 + 8));
      for (const c of craters) {
        const t = Math.acos(Math.min(1, d.dot(c.p))) / c.s;
        if (t < 1.3) q *= t < 0.85 ? 0.86 : 1.1;
      }
      const w = 0.6 + 0.4 * sea;
      part.col[i] = Math.min(1, q);
      part.col[i + 1] = Math.min(1, q * (0.8 + 0.05 * w));
      part.col[i + 2] = Math.min(1, q * (0.5 + 0.12 * w));
    }
    // 받침과 둥근 벤치
    g.use('conc', rgb(0x8c887f));
    g.cyl(1.25, 1.1, 0.5, 0, 0, 0, 40, { seg: 0.3 });
    g.use('metal', DARK);
    g.cyl(0.42, 0.3, 0.2, 0, 0.5, 0, 28, {}, false);
    const arc = (a0: number, a1: number) => {
      const N = 26,
        P = (i: number, q: number, y: number) => {
          const a = a0 + ((a1 - a0) * i) / N;
          return v3(Math.cos(a) * q, y, Math.sin(a) * q);
        };
      const strip = (q0: number, y0: number, q1: number, y1: number) => {
        for (let i = 0; i < N; i++) g.quad(P(i + 1, q0, y0), P(i, q0, y0), P(i, q1, y1), P(i + 1, q1, y1), { seg: 0.5 });
      };
      g.use('conc', rgb(0x9a958a));
      strip(3.55, 0, 3.55, 0.4);
      strip(3.2, 0.4, 3.2, 0);
      g.use('wood', rgb(0x9a7250));
      for (let k = 0; k < 4; k++) {
        const q = 3.62 - k * 0.125;
        strip(q, 0.45, q - 0.113, 0.45);
        strip(q - 0.113, 0.45, q - 0.113, 0.41);
        strip(q, 0.41, q, 0.45);
      }
      g.use('metal', DARK);
      strip(3.1, 0.415, 3.62, 0.415);
      for (const i of [0, N]) {
        g.use('conc', rgb(0x9a958a));
        const q = [P(i, 3.55, 0), P(i, 3.2, 0), P(i, 3.2, 0.41), P(i, 3.55, 0.41)];
        if (i) q.reverse();
        g.quad(q[0], q[1], q[2], q[3]);
      }
    };
    arc(0.2, 1.75);
    arc(2.35, 3.9);
    arc(4.5, 5.8);
    g.sign('moon', 0.44, 0.3, 0, 0.27, 1.215);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283,
      y = i % 2 ? 0.1 : -0.75,
      d = v3(Math.cos(a), y, Math.sin(a)).normalize();
    lights.push({ basis: 'store', pos: v3(x, cy, z).addScaledVector(d, R * 0.9), dir: d, power: 24, n: 1, range: 34 });
  }
  lights.push({ basis: 'store', pos: v3(x, cy - R * 0.9, z), dir: v3(0, -1, 0), power: 14, n: 1, range: 12 });
}
/** 지붕 달린 그네 의자 */
function swing(g: Geo) {
  g.use('metal', rgb(0x3b4144));
  for (const s of [-1, 1]) {
    g.strut(v3(s * 1.15, 0, -0.75), v3(s * 1.05, 2.3, 0), 0.08, 0.08);
    g.strut(v3(s * 1.15, 0, 0.75), v3(s * 1.05, 2.3, 0), 0.08, 0.08);
    g.box(0.07, 0.07, 1.0, s * 1.11, 0.75, 0);
    g.box(0.2, 0.02, 1.8, s * 1.15, 0.01, 0);
  }
  g.box(2.3, 0.1, 0.1, 0, 2.3, 0);
  g.use('wood', rgb(0x84603f));
  for (let i = 0; i < 9; i++) g.at(0, 2.42, -0.72 + i * 0.18, 0, () => g.box(2.7, 0.03, 0.165, 0, 0, 0, { seg: 0.5 }), 0.08);
  g.at(
    0,
    0.0,
    0.07,
    0,
    () => {
      for (let i = 0; i < 5; i++) {
        g.use('wood', rgb(i % 2 ? 0x9a7250 : 0x8a6445));
        g.box(1.7, 0.03, 0.09, 0, 0.47, -0.2 + i * 0.1, { seg: 0.4 });
        g.at(0, 0.56 + i * 0.1, -0.27 - i * 0.02, 0, () => g.box(1.7, 0.085, 0.025, 0, 0, 0, { seg: 0.4 }), -0.2);
      }
      g.use('metal', DARK);
      for (const s of [-0.84, 0.84]) {
        g.box(0.04, 0.05, 0.55, s, 0.44, 0);
        g.strut(v3(s, 0.45, -0.24), v3(s, 1.02, -0.36), 0.035, 0.035);
        g.box(0.04, 0.03, 0.5, s, 0.7, 0.02);
        g.use('inox', GALV);
        g.tube([v3(s, 0.7, 0.22), v3(s, 2.26, -0.05)], 0.008, 5);
        g.tube([v3(s, 0.98, -0.34), v3(s, 2.26, -0.05)], 0.008, 5);
        g.use('metal', DARK);
      }
    },
    0.03,
  );
}
/** 접어 둔 그늘막: 0은 반쯤 접힌 채 젖어 있고, 1은 둥글게 말아 가방에 넣었다 */
function tent(g: Geo, k: number) {
  if (k === 0) {
    const c = rgb(0x4a6f78),
      F = (u: number, v: number) =>
        v3(
          (u - 0.5) * 2.1,
          0.03 +
            0.2 * Math.sin(v * Math.PI) ** 0.7 * (0.7 + 0.3 * Math.cos((u - 0.5) * 7)) +
            0.045 * Math.sin(u * 19 + v * 9 + 2 * Math.sin(v * 5)) * Math.sin(v * 3.14),
          (0.5 - v) * 1.15 + 0.05 * Math.sin(u * 9),
        );
    g.grid(
      46,
      22,
      (u, v) => {
        const e = 0.01,
          p = F(u, v),
          a = F(u + e, v).sub(F(u - e, v)),
          b = F(u, Math.min(1, v + e)).sub(F(u, Math.max(0, v - e)));
        return [p, a.cross(b).normalize(), u * 2, v];
      },
      { mat: 'cloth', col: c },
    );
    g.use('paint', rgb(0x2b2c2e));
    g.tube(
      Array.from({ length: 19 }, (_, i) => {
        const t = i / 18;
        return v3((t - 0.5) * 2.16, 0.05 + 0.23 * Math.sin(t * Math.PI), 0.1 - 0.3 * Math.sin(t * Math.PI));
      }),
      0.007,
      5,
    );
  } else {
    g.at(0, 0.055, 0, 0, () => {
      const p = (R: number, r: number, c: number) => {
        g.use('cloth', rgb(c));
        g.tube(
          Array.from({ length: 41 }, (_, i) => v3(Math.cos(i * 0.15708) * R, 0.0, Math.sin(i * 0.15708) * R)),
          r,
          9,
        );
      };
      p(0.4, 0.05, 0xa6673a);
      p(0.33, 0.045, 0x93562e);
      g.use('cloth', rgb(0x9a5c32));
      g.cyl(0.33, 0.33, 0.05, 0, -0.03, 0, 32);
    });
    g.use('cloth', rgb(0x26282b));
    g.tube([v3(-0.2, 0.09, 0.3), v3(0, 0.16, 0.36), v3(0.2, 0.09, 0.3)], 0.012, 5);
  }
}
/** 접다 만 돗자리와 물기 */
function mat(g: Geo) {
  const F = (u: number, v: number) =>
    v3(
      (u - 0.5) * 2.0,
      0.028 + 0.005 * Math.sin(u * 13) * Math.sin(v * 9) + (v > 0.8 ? 0.06 * Math.sin((v - 0.8) * 15.7) : 0),
      (0.5 - v) * 1.5,
    );
  g.grid(
    20,
    24,
    (u, v) => {
      const e = 0.01,
        a = F(u + e, v).sub(F(u - e, v)),
        b = F(u, v + e).sub(F(u, v - e));
      return [F(u, v), a.cross(b).normalize(), u * 2, v * 1.5];
    },
    { mat: 'cloth', col: rgb(0x9fa39c) },
  );
  g.use('cloth', rgb(0x8a4a3a));
  for (const z of [-0.5, 0.1, 0.55]) g.box(1.96, 0.01, 0.05, 0, 0.032, z);
  g.at(0.2, 0.07, -0.92, 0.1, () =>
    g.at(
      0,
      0,
      0,
      0,
      () => {
        g.use('paint', rgb(0xb7bcc4));
        g.cyl(0.07, 0.07, 1.4, 0, -0.7, 0, 16);
        g.use('paint', rgb(0x222222));
        for (const y of [-0.4, 0.4]) g.cyl(0.072, 0.072, 0.025, 0, y, 0, 16, {}, false);
      },
      0,
      Math.PI / 2,
    ),
  );
}
