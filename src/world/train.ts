/** 7호선 전동차. 한 량을 만들어 여러 번 놓는다. 원점은 레일 윗면, 량의 가운데. +Z가 앞. */
import { GLOW, Geo, rgb, v3, type RGB } from './geo';
import { TRAIN } from './layout';
import { rng } from '../core/rng';

export type CarKind = 'head' | 'tail' | 'midA' | 'midB';
const W = TRAIN.width / 2,
  FL = 1.12,
  SILL = 2.02,
  TOP = 2.86,
  EAVE = 3.28,
  ROOF = 3.62;
const OLIVE = rgb(0x6f7224),
  DARK = rgb(0x1b1c1f),
  WARM = rgb(0xffefd6);
const DOORS = [-7.2, -2.4, 2.4, 7.2],
  DW = 0.68;

export function carGeo(kind: CarKind): { out: Geo; inside: Geo } {
  const g = new Geo(),
    n = new Geo(),
    cab = kind === 'head' || kind === 'tail',
    L = (TRAIN.carLen - TRAIN.gap) / 2,
    zf = cab ? L - 2.3 : L,
    r = rng(kind.length * 31 + kind.charCodeAt(3));
  // 옆면의 창: 문 사이마다 넓은 창 하나, 양 끝에 좁은 창
  const wins: [number, number][] = [
    [-4.8, 1.02],
    [0, 1.02],
    [4.8, 1.02],
    [-9.05, 0.45],
  ];
  if (!cab) wins.push([9.05, 0.45]);
  const holes = [
    ...wins.map(([z, h]) => ({ a: z - h, b: z + h, y0: SILL, door: false })),
    ...DOORS.flatMap((z) => [
      { a: z - DW + 0.13, b: z - 0.09, y0: 1.95, door: true },
      { a: z + 0.09, b: z + DW - 0.13, y0: 1.95, door: true },
    ]),
  ].sort((p, q) => p.a - q.a);
  for (const s of [-1, 1]) {
    const x = s * W,
      face = (z0: number, z1: number, y0: number, y1: number, geo: Geo, xx: number, o: number) => {
        if (z1 - z0 < 0.005 || y1 - y0 < 0.005) return;
        if (o > 0) geo.quad(v3(xx, y0, z1), v3(xx, y0, z0), v3(xx, y1, z0), v3(xx, y1, z1));
        else geo.quad(v3(xx, y0, z0), v3(xx, y0, z1), v3(xx, y1, z1), v3(xx, y1, z0));
      };
    const wall = (geo: Geo, xx: number, o: number) => {
      let z = -L;
      for (const h of holes) {
        face(z, h.a, FL - 0.2, EAVE, geo, xx, o);
        face(h.a, h.b, FL - 0.2, h.y0, geo, xx, o);
        face(h.a, h.b, TOP, EAVE, geo, xx, o);
        z = h.b;
      }
      face(z, zf, FL - 0.2, EAVE, geo, xx, o);
    };
    g.use('inox', rgb(0x9a9c9d));
    wall(g, x, s);
    n.use('paint', rgb(0xc9c8c2));
    wall(n, x - s * 0.07, -s);
    // 창틀, 문틀, 띠
    g.use('metal', DARK);
    for (const h of holes) {
      const m = (h.a + h.b) / 2,
        w = h.b - h.a,
        xx = x + s * 0.004;
      g.box(0.03, 0.035, w + 0.05, xx, h.y0, m);
      g.box(0.03, 0.035, w + 0.05, xx, TOP, m);
      g.box(0.03, TOP - h.y0, 0.035, xx, (TOP + h.y0) / 2, h.a);
      g.box(0.03, TOP - h.y0, 0.035, xx, (TOP + h.y0) / 2, h.b);
    }
    for (const z of DOORS) {
      g.use('metal', rgb(0x34363a));
      for (const q of [-DW - 0.02, 0, DW + 0.02]) g.box(0.02, 2.0, 0.022, x + s * 0.004, FL + 0.95, z + q);
      g.box(0.05, 0.05, DW * 2 + 0.1, x + s * 0.02, FL + 2.0, z);
      g.box(0.1, 0.04, DW * 2, x + s * 0.03, FL - 0.1, z);
    }
    g.use('paint', OLIVE);
    let z = -L;
    for (const d of DOORS) {
      g.box(0.012, 0.2, d - DW - 0.04 - z, x + s * 0.004, 1.78, (z + d - DW - 0.04) / 2);
      z = d + DW + 0.04;
    }
    g.box(0.012, 0.2, zf - z, x + s * 0.004, 1.78, (z + zf) / 2);
    g.box(0.012, 0.07, L + zf, x + s * 0.004, 3.14, (zf - L) / 2);
    g.glow(GLOW.train, 0.9, rgb(0xff8a3a), () => g.box(0.012, 0.14, 0.62, x + s * 0.004, 3.0, 0.9)); // 행선지 표시기
    // 지붕 모서리 곡면
    g.use('inox', rgb(0x8b8d8e));
    g.grid(6, 1, (u, v) => {
      const a = (Math.PI / 2) * u,
        q = s > 0 ? v : 1 - v;
      return [
        v3(s * (W - 0.5 + 0.5 * Math.cos(a)), EAVE + (ROOF - EAVE) * Math.sin(a), zf - q * (L + zf)),
        v3(s * Math.cos(a), Math.sin(a), 0),
        u,
        q * 19,
      ];
    });
  }
  g.use('floor', rgb(0x6d6f70));
  g.box(2 * W - 1, 0.04, L + zf, 0, ROOF - 0.02, (zf - L) / 2, {}, 'b');
  // 지붕 위 냉방기, 집전 장치
  for (const z of [-5.2, 4.4]) {
    g.use('paint', rgb(0x77797b));
    g.box(1.9, 0.3, 4.2, 0, ROOF + 0.15, z);
    g.use('metal', DARK);
    for (let i = 0; i < 4; i++) g.cyl(0.36, 0.36, 0.03, 0, ROOF + 0.31, z - 1.5 + i, 14);
  }
  if (kind === 'midA') {
    g.use('metal', rgb(0x55585c));
    for (const s of [-1, 1]) {
      g.strut(v3(s * 0.5, ROOF + 0.15, -0.9), v3(s * 0.3, ROOF + 0.75, 0.1), 0.05, 0.05);
      g.strut(v3(s * 0.3, ROOF + 0.75, 0.1), v3(s * 0.55, 4.95, -0.8), 0.04, 0.04);
    }
    g.box(1.7, 0.05, 0.3, 0, 4.96, -0.8);
    g.box(1.3, 0.14, 1.6, 0, ROOF + 0.08, -0.6);
  }
  // 아래쪽 기기와 대차
  g.use('metal', DARK);
  g.box(2 * W - 0.1, 0.16, 2 * L, 0, FL - 0.12, 0);
  for (let z = -4.4; z < 5; z += 2.3) g.box(0.7 + r() * 0.5, 0.5 + r() * 0.12, 1.7 + r() * 0.4, (r() < 0.5 ? -1 : 1) * 0.85, 0.72, z);
  for (const z of [-6.9, 6.9]) {
    g.use('metal', rgb(0x2a2a2c));
    for (const s of [-1, 1]) {
      g.box(0.2, 0.26, 3.0, s * 1.02, 0.56, z);
      g.box(0.28, 0.3, 0.5, s * 1.04, 0.72, z);
      for (const q of [-1.05, 1.05]) g.at(s * 0.76, 0.43, z + q, 0, () => g.cyl(0.43, 0.43, 0.1, 0, -0.05, 0, 18), 0, Math.PI / 2);
    }
    g.box(1.9, 0.25, 0.6, 0, 0.6, z);
  }
  // 량 끝막이와 통로
  const end = (z: number, dir: number) => {
    g.use('inox', rgb(0x8f9191));
    const a = v3(-W, FL - 0.2, z),
      b = v3(W, FL - 0.2, z),
      c = v3(W, EAVE, z),
      d = v3(-W, EAVE, z);
    if (dir > 0) g.quad(a, b, c, d);
    else g.quad(b, a, d, c);
    g.box(2 * W - 0.9, ROOF - EAVE, 0.02, 0, (ROOF + EAVE) / 2, z);
    g.use('metal', rgb(0x232426));
    g.box(1.4, 2.15, 0.28, 0, FL + 1.05, z + dir * 0.14);
  };
  end(-L, -1);
  if (!cab) end(L, 1);
  else front(g, kind === 'head', L, zf);

  // 실내
  const ze = cab ? zf - 0.1 : L - 0.05,
    mid = (ze - L) / 2,
    len = ze + L;
  n.use('floor', rgb(0x6f6b66));
  n.box(2 * W - 0.16, 0.02, len, 0, FL, mid, {}, 'b');
  n.use('paint', rgb(0xd6d4cc));
  n.quad(v3(-W + 0.08, 3.24, -L), v3(W - 0.08, 3.24, -L), v3(W - 0.08, 3.24, ze), v3(-W + 0.08, 3.24, ze));
  n.box(2 * W - 0.16, 2.1, 0.03, 0, FL + 1.05, -L + 0.06);
  n.box(2 * W - 0.16, 2.1, 0.03, 0, FL + 1.05, ze - 0.03);
  n.glow(GLOW.train, 1.9, WARM, () => {
    for (const s of [-1, 1]) n.box(0.24, 0.03, len - 0.6, s * 0.62, 3.21, mid, {}, 't');
  });
  for (const s of [-1, 1])
    for (const [z, h] of wins) {
      if (h < 0.6) continue; // 긴 의자, 봉, 선반
      n.use('paint', rgb(0x3e5a4c));
      n.box(0.46, 0.1, 3.3, s * (W - 0.32), FL + 0.44, z);
      n.box(0.1, 0.5, 3.3, s * (W - 0.13), FL + 0.72, z);
      n.use('metal', rgb(0x9a9c9e));
      n.box(0.28, 0.02, 3.2, s * (W - 0.25), FL + 1.85, z);
      for (const q of [-1.68, 1.68]) n.cyl(0.017, 0.017, 2.05, s * (W - 0.56), FL, z + q, 6, {}, false);
    }
  for (const s of [-1, 1]) {
    n.use('metal', rgb(0x9a9c9e));
    n.box(0.03, 0.03, len - 1, s * 0.72, FL + 1.9, mid);
    n.use('paint', rgb(0xdcd8c8));
    for (let z = -8.6; z < ze - 0.6; z += 0.42) {
      n.box(0.012, 0.17, 0.02, s * 0.72, FL + 1.8, z);
      n.box(0.03, 0.09, 0.1, s * 0.72, FL + 1.68, z);
    }
  }
  // 승객: 어깨와 머리만 갖춘 흐린 덩어리
  const person = (x: number, z: number, sit: boolean) => {
    const c: RGB = ([rgb(0x24262d), rgb(0x2d2a2a), rgb(0x3a3530), rgb(0x20304a), rgb(0x4a4a4c), rgb(0x5a2c2a)] as RGB[])[
        Math.floor(r() * 6)
      ],
      h = (sit ? 1.24 : 1.6) + r() * 0.2,
      y = FL + h;
    n.use('paint', c);
    n.at(x, 0, z, r() * 6, () => {
      n.cyl(0.17, 0.23, h - 0.42 - (sit ? 0.35 : 0), 0, FL + (sit ? 0.35 : 0), 0, 8, {}, false);
      n.cyl(0.23, 0.08, 0.16, 0, y - 0.42, 0, 8, {}, false);
      n.use('paint', r() < 0.75 ? rgb(0x18161a) : rgb(0x4a3a30));
      n.cyl(0.09, 0.105, 0.14, 0, y - 0.27, 0, 8);
      n.cyl(0.105, 0.05, 0.1, 0, y - 0.13, 0, 8);
    });
  };
  for (let i = 0, m = kind === 'midB' ? 9 : 15; i < m; i++) person((r() - 0.5) * 1.5, -8.6 + r() * (ze + 7.8), false);
  for (const s of [-1, 1])
    for (const [z, h] of wins) if (h > 0.6) for (let q = -1.35; q < 1.5; q += 0.46) if (r() < 0.6) person(s * (W - 0.36), z + q, true);
  return { out: g, inside: n };
}

/** 앞머리: 위가 뒤로 누운 검은 창, 둥근 모서리, 전조등이나 후미등 */
function front(g: Geo, lead: boolean, L: number, zf: number) {
  const N = 14,
    sec: [number, number][] = [
      [FL - 0.45, 0],
      [FL + 0.75, 0.02],
      [SILL + 0.05, 0.12],
      [EAVE - 0.18, 0.62],
      [EAVE + 0.12, 0.95],
      [ROOF - 0.04, 1.75],
    ];
  for (let k = 0; k < sec.length - 1; k++) {
    const [y0, b0] = sec[k],
      [y1, b1] = sec[k + 1],
      glass = k === 2;
    g.use(glass ? 'metal' : k >= 3 ? 'paint' : 'paint', glass ? rgb(0x0d0f12) : k === 3 ? rgb(0x17181b) : rgb(0xc6c8c8));
    const P = (u: number, v: number) => {
      const a = (u - 0.5) * 2,
        e = Math.sign(a) * Math.min(1, Math.abs(a) * 1.0),
        back = 1.9 * Math.max(0, Math.abs(e) - 0.62) ** 2 * 1.6;
      return v3(e * (W - (v ? (k === 4 ? 0.5 : k === 3 ? 0.12 : 0) : k === 4 ? 0.12 : 0)), v ? y1 : y0, L - (v ? b1 : b0) - back);
    };
    g.grid(N, 1, (u, v) => {
      const p = P(u, v),
        du = P(Math.min(1, u + 0.02), v).sub(P(Math.max(0, u - 0.02), v)),
        dv = P(u, 1).sub(P(u, 0));
      return [p, du.cross(dv).normalize(), u * 3, p.y];
    });
  }
  for (const s of [-1, 1]) {
    // 운전실 옆벽
    g.use('paint', rgb(0xc6c8c8));
    const x = s * W,
      a = v3(x, FL - 0.2, zf),
      b = v3(x, FL - 0.2, L - 0.43),
      c = v3(x, EAVE, L - 1.05),
      d = v3(x, EAVE, zf);
    if (s > 0) g.quad(b, a, d, c);
    else g.quad(a, b, c, d);
    g.use('metal', rgb(0x101215));
    const y0 = SILL,
      y1 = TOP;
    if (s > 0)
      g.quad(v3(x + 0.006, y0, zf + 1.35), v3(x + 0.006, y0, zf + 0.75), v3(x + 0.006, y1, zf + 0.75), v3(x + 0.006, y1, zf + 1.2));
    else g.quad(v3(x - 0.006, y0, zf + 0.75), v3(x - 0.006, y0, zf + 1.35), v3(x - 0.006, y1, zf + 1.2), v3(x - 0.006, y1, zf + 0.75));
    g.use('paint', OLIVE);
    g.box(0.012, 0.2, 1.85, x + s * 0.004, 1.78, zf + 0.92);
    g.glow(GLOW.train, lead ? 14 : 5, lead ? rgb(0xfff4e0) : rgb(0xff1c10), () =>
      g.box(0.24, lead ? 0.34 : 0.2, 0.05, s * 1.08, FL + 0.42, L - 0.03),
    );
  }
  g.use('paint', OLIVE);
  g.box(1.9, 0.12, 0.02, 0, FL + 0.72, L - 0.0);
  g.glow(GLOW.train, 1.6, rgb(0xff8a3a), () => g.box(0.85, 0.16, 0.03, 0, EAVE - 0.12, L - 0.66));
  g.use('metal', DARK);
  g.box(1.6, 0.3, 0.25, 0, FL - 0.42, L - 0.15);
}

type Bake = [Uint8Array, Uint8Array];
const enc = (v: number, range: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v / range))));
/** 다리 안을 달리는 동안 겉면이 받는 평균적인 빛 */
export function outsideBake(nor: ArrayLike<number>): Bake {
  const n = nor.length / 3,
    a = new Uint8Array(n * 4),
    b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = Math.abs(nor[i * 3]),
      y = nor[i * 3 + 1],
      z = Math.abs(nor[i * 3 + 2]),
      side = Math.max(0.02, 0.05 + 0.17 * x + 0.09 * z - 0.05 * y);
    a.set([enc(side * 0.8, 1), enc(0.02 + 0.02 * x, 1), enc(side, 1), 0], i * 4);
    b.set([0, enc(0.012, 8), enc(0.02 + 0.03 * Math.max(-y, 0), 8), enc(0.02, 4)], i * 4);
  }
  return [a, b];
}
/** 천장 등이 고르게 밝히는 실내 */
export function insideBake(nor: ArrayLike<number>): Bake {
  const n = nor.length / 3,
    a = new Uint8Array(n * 4),
    b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) a.set([4, 0, 4, enc(0.62 + 0.2 * nor[i * 3 + 1], 6)], i * 4);
  return [a, b];
}
