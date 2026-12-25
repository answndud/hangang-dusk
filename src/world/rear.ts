/** 광장 뒤쪽: 파고라, 공중화장실, 음수대, 제방과 계단, 불 켜진 나들목(제방 아래 보행 통로) 입구. 현장 좌표. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { bench } from './props';
import { GATE } from './zones';

const DARK = rgb(0x2a2d31),
  GALV = rgb(0x8d9196),
  WOOD = rgb(0x8f6a4a),
  CONC = rgb(0x9a968e);
export const PERGOLA = { x: -5, z: -18.6, w: 7.4, d: 3.8 } as const,
  TOILET = { x: -48.6, z: -30, w: 9.4, d: 4.8 } as const,
  WATER: [number, number, number] = [-13.4, -15.4, -0.9];
/** 제방: 아랫자락과 윗자락의 z, 높이. 먼 풍경(far.ts)도 이 값을 쓴다 */
export const LEVEE = { toe: -46, crest: -60, h: 5.4, x0: -74, x1: 48 } as const;
const STAIR = { x: -9, w: 2.4 } as const;
/** 비로 막아 둔 자리 */
export const BLOCK_Z = -34.9;

export function rear(g: Geo, lights: Light[]) {
  g.at(PERGOLA.x, 0, PERGOLA.z, 0, () => pergola(g));
  for (const x of [-2.3, 0, 2.3])
    lights.push({ basis: 'park', pos: v3(PERGOLA.x + x, 2.52, PERGOLA.z), dir: v3(0, -1, 0), power: 2.6, n: 0.8, range: 14 });
  toilet(g, lights);
  water(g);
  levee(g);
  stairs(g, lights);
  gate(g, lights);
  barrier(g);
  for (const [x, z, a] of UPLIGHTS) uplight(g, lights, x, z, a);
}
/** 나무를 아래에서 비추는 바닥등: x, z, 비추는 쪽 각도 */
const UPLIGHTS: [number, number, number][] = [
  [-14.4, -21.2, 0.8],
  [3.9, -19, 0.8],
  [-13.4, -31, 2.2],
  [-39.2, -18.6, 0.7],
  [-60.2, -29.8, 0.8],
  [32.2, -11.9, -0.8],
  [26.6, 4, -0.8],
];
function uplight(g: Geo, lights: Light[], x: number, z: number, a: number) {
  const d = v3(-Math.sin(a) * 0.42, 1, -Math.cos(a) * 0.42).normalize();
  g.use('metal', DARK);
  g.cyl(0.1, 0.1, 0.1, x, 0, z, 18);
  g.cyl(0.13, 0.13, 0.02, x, 0, z, 18);
  g.glow(GLOW.park, 3.5, rgb(0xffd8a0), () => g.cyl(0.075, 0.075, 0.004, x, 0.1, z, 18));
  lights.push({ basis: 'park', pos: v3(x, 0.14, z), dir: d, power: 34, n: 5, range: 14 });
}
function pergola(g: Geo) {
  const { w, d } = PERGOLA,
    H = 2.7,
    r = rng(5);
  g.use('metal', rgb(0x3b4144));
  for (const x of [-w / 2 + 0.5, 0, w / 2 - 0.5])
    for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) {
      g.box(0.12, H, 0.12, x, H / 2, z, { seg: 0.4 });
      g.box(0.26, 0.02, 0.26, x, 0.01, z);
    }
  for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) g.box(w, 0.2, 0.1, 0, H + 0.02, z, { seg: 0.5 });
  for (let i = 0; i < 27; i++) {
    const c = 0.8 + r() * 0.4;
    g.use('wood', [0.25 * c, 0.15 * c, 0.085 * c]);
    g.box(0.055, 0.17, d + 0.5, -w / 2 + 0.14 + i * ((w - 0.28) / 26), H + 0.2, 0, { seg: 0.5 });
  }
  g.use('metal', DARK);
  g.box(w - 1, 0.05, 0.08, 0, H - 0.1, 0);
  g.glow(GLOW.park, 6, rgb(0xffd8a0), () => g.box(w - 1.1, 0.012, 0.05, 0, H - 0.13, 0, {}, 't'));
  g.at(-2.0, 0, -0.9, 0, () => bench(g));
  g.at(1.0, 0, -0.9, 0, () => bench(g));
  g.at(3.0, 0, 0.25, -Math.PI / 2, () => bench(g));
  // 등나무 줄기와 남은 잎
  for (const [x, z] of [
    [-w / 2 + 0.5, -d / 2 + 0.4],
    [w / 2 - 0.5, d / 2 - 0.4],
    [0, -d / 2 + 0.4],
  ]) {
    g.use('bark', rgb(0x5a4a3c));
    for (let k = 0; k < 2; k++)
      g.tube(
        Array.from({ length: 16 }, (_, i) => {
          const t = i / 15,
            a = t * 9 + k * 3;
          return v3(x + Math.cos(a) * 0.1 * (1 - t * 0.2), t * (H + 0.2), z + Math.sin(a) * 0.1);
        }),
        0.026 - k * 0.006,
        7,
      );
    for (let k = 0; k < 5; k++) {
      let p = v3(x, H + 0.32, z),
        a = r() * 6.28;
      const pts = [p.clone()];
      for (let i = 0; i < 7; i++) {
        a += (r() - 0.5) * 1.1;
        p = p.clone().add(v3(Math.cos(a) * 0.32, (r() - 0.5) * 0.05, Math.sin(a) * 0.32 * (Math.abs(p.z) > d / 2 - 0.2 ? 0.2 : 1)));
        if (Math.abs(p.x) > w / 2) break;
        pts.push(p.clone());
        for (let q = 0; q < 10; q++)
          leaf(g, p.x + (r() - 0.5) * 0.45, p.y + 0.05 - r() * (q % 4 ? 0.12 : 0.5), p.z + (r() - 0.5) * 0.45, 0.07 + r() * 0.05, r);
      }
      if (pts.length > 2) {
        g.use('bark', rgb(0x5a4a3c));
        g.tube(pts, 0.012, 5);
      }
    }
  }
}
const LEAF = [0x8a7a34, 0x9a6a2c, 0x6a6a30, 0x7a4a24, 0x5e6a34];
export function leaf(g: Geo, x: number, y: number, z: number, s: number, r: () => number, cols = LEAF) {
  const a = r() * 6.28,
    t = (r() - 0.5) * 1.6,
    c = Math.cos(a),
    q = Math.sin(a),
    T = Math.cos(t);
  g.grid(
    1,
    1,
    (u0, v0) => {
      const u = (u0 - v0) * 0.5,
        v = (u0 + v0 - 1) * 0.5 + 0.12 * Math.abs(u0 - v0);
      return [
        v3(x + c * u * s - q * v * 1.3 * s * T, y + v * s * Math.sin(t), z + q * u * s + c * v * 1.3 * s * T),
        v3(q * Math.sin(t), Math.max(0.35, T), -c * Math.sin(t)).normalize(),
        0.012,
        0,
      ];
    },
    { mat: 'leaf', col: rgb(cols[Math.floor(r() * cols.length)]) },
  );
}

function toilet(g: Geo, lights: Light[]) {
  const { x: X, z: Z, w: W, d: D } = TOILET,
    H = 3.0,
    P = (x: number, y: number, z: number) => v3(X + x, y, Z + z);
  g.at(X, 0, Z, 0, () => {
    g.use('conc', rgb(0x8c8880));
    g.box(W + 1.6, 0.08, D + 2.2, 0, 0.04, 0.5, { seg: 0.6 }, 'b');
    // 두 상자와 그 사이의 밝은 통로
    for (const s of [-1, 1]) {
      const w = 3.7,
        cx = s * (W / 2 - w / 2);
      g.use('conc', CONC);
      g.box(w, H, 0.2, cx, H / 2 + 0.08, -D / 2 + 0.1, { seg: 0.5 });
      g.box(0.2, H, D, s * (W / 2 - 0.1), H / 2 + 0.08, 0, { seg: 0.5 });
      g.box(w, 0.95, 0.2, cx, 0.55, D / 2 - 0.1, { seg: 0.4 });
      g.box(w, 0.35, 0.2, cx, H - 0.1, D / 2 - 0.1, { seg: 0.4 });
      g.box(0.5, H, 0.2, s * (W / 2 - 0.25), H / 2 + 0.08, D / 2 - 0.1, { seg: 0.4 });
      g.use('tile', rgb(0xb9b6aa));
      const ix = s * (W / 2 - w);
      g.box(0.16, H, 1.5, ix, H / 2 + 0.08, -D / 2 + 0.75, { seg: 0.35 });
      g.box(0.16, H, 1.7, ix, H / 2 + 0.08, D / 2 - 0.85, { seg: 0.35 });
      g.box(0.16, 0.6, 1.7, ix, H - 0.22, 0, { seg: 0.35 });
      // 문 안쪽이 보이는 짧은 벽
      g.use('tile', s < 0 ? rgb(0x7d9298) : rgb(0xb09080));
      g.box(0.1, H - 0.1, D - 0.3, ix + s * 1.25, H / 2 + 0.05, 0, { seg: 0.35 });
      g.use('tile', rgb(0x8a8780));
      g.box(w - 0.2, 0.02, D - 0.3, cx, 0.09, 0, { seg: 0.5 });
      // 앞면의 세로 나무 살. 뒤에서 불빛이 새어 나온다
      for (let i = 0; i < 23; i++) {
        g.use('wood', rgb(i % 3 ? 0x9a7250 : 0x84603f));
        g.box(0.045, 1.62, 0.11, s * (W / 2 - 0.62 - i * 0.135), 1.83, D / 2 - 0.06, { seg: 0.5 });
      }
      g.glow(GLOW.always, 0.55, rgb(0xffdba8), () => g.box(3.1, 1.6, 0.02, s * (W / 2 - 0.62 - 1.49), 1.83, D / 2 - 0.2, {}, 'nbt'));
      g.sign(s < 0 ? 'man' : 'woman', 0.42, 0.59, ix - s * 0.0, 1.75, D / 2 + 0.012, 0.75);
      g.use('metal', DARK);
      g.box(0.46, 0.63, 0.03, ix, 1.75, D / 2 - 0.004);
    }
    g.use('tile', rgb(0xc4bfb0));
    g.box(2.1, H, 0.12, 0, H / 2 + 0.08, -D / 2 + 0.4, { seg: 0.3 });
    g.use('tile', rgb(0x8f8a80));
    g.box(1.9, 0.02, D - 0.2, 0, 0.09, 0.1, { seg: 0.4 });
    // 손 씻는 대와 거울
    g.use('conc', rgb(0xa8a49a));
    g.box(1.5, 0.12, 0.45, 0, 0.86, -D / 2 + 0.7, { seg: 0.2 });
    g.use('inox', rgb(0xc0c4c6));
    g.box(1.4, 0.8, 0.015, 0, 1.55, -D / 2 + 0.468, { seg: 0.3 });
    for (const x of [-0.4, 0.4])
      g.tube([v3(x, 0.92, -D / 2 + 0.54), v3(x, 1.08, -D / 2 + 0.54), v3(x, 1.1, -D / 2 + 0.7), v3(x, 1.05, -D / 2 + 0.74)], 0.012, 8);
    // 얇은 지붕과 처마 등
    g.use('metal', rgb(0x34393b));
    g.box(W + 1.6, 0.14, D + 2.2, 0, H + 0.2, 0.45, { seg: 0.5 });
    g.box(W + 1.66, 0.05, D + 2.26, 0, H + 0.29, 0.45);
    g.use('wood', WOOD);
    g.box(W + 1.5, 0.02, D + 2.1, 0, H + 0.125, 0.45, { seg: 0.5 });
    g.use('metal', rgb(0x34393b));
    g.rbox(1.3, 0.4, 0.9, 2.6, H + 0.3, -0.8, 0.05);
    g.glow(GLOW.always, 6, rgb(0xffe2b4), () => {
      for (let i = 0; i < 6; i++) g.cyl(0.06, 0.06, 0.012, -4.1 + i * 1.64, H + 0.1, D / 2 + 0.6, 14);
      g.box(1.6, 0.015, 0.05, 0, H + 0.07, -0.4, {}, 't');
    });
    g.use('metal', DARK);
    for (const x of [-0.62, 0.62]) g.box(0.03, 0.16, 0.03, x, H + 0.02, D / 2 + 1.36);
    g.box(1.76, 0.5, 0.07, 0, H - 0.32, D / 2 + 1.36);
    g.sign('toilet', 1.7, 0.45, 0, H - 0.32, D / 2 + 1.398, 1.0);
    g.sign('access', 0.3, 0.42, W / 2 - 0.25, 1.5, D / 2 + 0.004);
    g.use('inox', GALV);
    for (const x of [-4.4, 4.4])
      g.tube(
        [v3(x - 0.5, 0.1, D / 2 + 0.7), v3(x - 0.5, 0.85, D / 2 + 0.7), v3(x + 0.5, 0.85, D / 2 + 0.7), v3(x + 0.5, 0.1, D / 2 + 0.7)],
        0.02,
        8,
      );
  });
  for (let i = 0; i < 3; i++)
    lights.push({ basis: 'store', pos: P(-3.3 + i * 3.3, H + 0.08, D / 2 + 0.6), dir: v3(0, -1, 0), power: 6, n: 1.1, range: 17 });
  lights.push({ basis: 'store', pos: P(0, H, -0.4), dir: v3(0, -1, 0), power: 7, n: 0.8, range: 15 });
  for (const s of [-1, 1]) lights.push({ basis: 'store', pos: P(s * 3.3, H - 0.1, 0), dir: v3(0, -1, 0), power: 6, n: 0.6, range: 9 });
}
function water(g: Geo) {
  const [x, z, ry] = WATER;
  g.at(x, 0, z, ry, () => {
    g.use('conc', rgb(0x85817a));
    g.rbox(1.7, 0.05, 1.5, 0, 0, 0.1, 0.1, { seg: 0.3 });
    g.use('conc', rgb(0xa39e93));
    g.rbox(0.5, 0.92, 0.4, 0, 0.05, 0, 0.06, { seg: 0.2 });
    g.rbox(0.34, 0.55, 0.36, 0.42, 0.05, 0.05, 0.06, { seg: 0.2 });
    g.use('inox', rgb(0xb6babc));
    for (const [q, y, d] of [
      [0, 0.972, 0],
      [0.42, 0.602, 0.05],
    ]) {
      g.cyl(0.17, 0.17, 0.016, q, y, d, 26);
      g.use('metal', rgb(0x35393c));
      g.cyl(0.13, 0.13, 0.002, q, y + 0.016, d, 24);
      g.use('inox', rgb(0xb6babc));
      g.tube([v3(q, y, d - 0.12), v3(q, y + 0.09, d - 0.12), v3(q, y + 0.11, d - 0.06)], 0.014, 8);
      g.cyl(0.02, 0.02, 0.02, q + 0.09, y + 0.016, d - 0.11, 12);
    }
    g.use('metal', rgb(0x3b4144));
    g.box(0.05, 1.8, 0.05, -0.42, 0.95, -0.1);
    g.box(0.42, 0.31, 0.025, -0.42, 1.68, -0.07);
    g.sign('water', 0.39, 0.28, -0.42, 1.68, -0.056);
    g.use('metal', DARK);
    g.box(0.5, 0.012, 0.3, 0, 0.056, 0.45);
  });
}

/** 제방 비탈. 나들목 자리만 비워 둔다 */
function levee(g: Geo) {
  const { toe, crest, h, x0, x1 } = LEVEE,
    cut = GATE.w / 2 + 1.1,
    yAt = (z: number) => (h * (toe - z)) / (toe - crest),
    G = { mat: 'turf' as const, col: rgb(0x6b6f45), seg: 1.6 },
    slope = (a: number, b: number, z0: number, z1: number) =>
      g.quad(v3(a, yAt(z0), z0), v3(b, yAt(z0), z0), v3(b, yAt(z1), z1), v3(a, yAt(z1), z1), G);
  const s0 = STAIR.x - STAIR.w / 2 - 0.2,
    s1 = STAIR.x + STAIR.w / 2 + 0.2;
  slope(x0, GATE.x - cut, toe, crest);
  slope(GATE.x + cut, s0, toe, crest);
  slope(s0, s1, toe, crest);
  slope(s1, x1, toe, crest);
  slope(GATE.x - cut, GATE.x + cut, GATE.z - 5.2, crest);
  const y1 = yAt(GATE.z - 5.2);
  g.quad(
    v3(GATE.x - cut, y1, GATE.z),
    v3(GATE.x + cut, y1, GATE.z),
    v3(GATE.x + cut, y1, GATE.z - 5.2),
    v3(GATE.x - cut, y1, GATE.z - 5.2),
    G,
  );
  g.quad(v3(x0, h, crest), v3(x1, h, crest), v3(x1, h, crest - 9), v3(x0, h, crest - 9), G);
  g.use('floor', rgb(0x6c675f));
  g.box(x1 - x0, 0.03, 2.6, (x0 + x1) / 2, h + 0.012, crest - 3, { seg: 3 }, 'b'); // 둑 위 산책길
  g.use('metal', rgb(0x3a3d42));
  for (let x = GATE.x - 13; x <= GATE.x + 25; x += 2) if (Math.abs(x - STAIR.x) > 1.6) g.box(0.05, 1.05, 0.05, x, h + 0.52, crest - 0.2);
  for (const y of [0.55, 1.05])
    for (const [a, b] of [
      [GATE.x - 13, STAIR.x - 1.6],
      [STAIR.x + 1.6, GATE.x + 25],
    ])
      g.tube([v3(a, h + y, crest - 0.2), v3(b, h + y, crest - 0.2)], 0.022, 6);
}
function stairs(g: Geo, lights: Light[]) {
  const { toe, crest, h } = LEVEE,
    n = 32,
    run = (toe - crest + 0.6) / n,
    rise = h / n;
  g.use('conc', rgb(0x9b978e));
  for (let i = 0; i < n; i++)
    g.box(STAIR.w, rise + 0.12, run + 0.03, STAIR.x, rise * (i + 0.5) - 0.02, toe + 0.6 - run * (i + 0.5), { seg: 0.7 }, 'b');
  for (const s of [-1, 1]) {
    g.strut(
      v3(STAIR.x + s * (STAIR.w / 2 + 0.1), 0.05, toe + 0.7),
      v3(STAIR.x + s * (STAIR.w / 2 + 0.1), h + 0.1, crest),
      0.2,
      0.42,
      0.2,
      0.42,
      v3(1, 0, 0),
      { seg: 0.8 },
    );
    g.use('inox', rgb(0x8f9496));
    const A = v3(STAIR.x + s * 1.24, 1.0, toe + 0.7),
      B = v3(STAIR.x + s * 1.24, h + 1.0, crest);
    g.tube([A, B], 0.024, 9);
    for (let i = 0; i <= 7; i++) {
      const p = A.clone().lerp(B, i / 7);
      g.cyl(0.02, 0.02, 0.85, p.x, p.y - 0.85, p.z, 8, {}, false);
    }
    g.use('conc', rgb(0x9b978e));
  }
  g.glow(GLOW.park, 5, rgb(0xffd6a0), () => {
    for (let i = 1; i < n; i += 4)
      for (const s of [-1, 1])
        g.box(0.012, 0.05, 0.16, STAIR.x + s * (STAIR.w / 2 - 0.004), rise * (i + 1) + 0.2, toe + 0.6 - run * (i + 0.5));
  });
  for (let i = 1; i < n; i += 4)
    for (const s of [-1, 1])
      lights.push({
        basis: 'park',
        pos: v3(STAIR.x + s * (STAIR.w / 2 - 0.03), rise * (i + 1) + 0.2, toe + 0.6 - run * (i + 0.5)),
        dir: v3(-s, -0.7, 0).normalize(),
        power: 0.35,
        n: 1,
        range: 6,
      });
}
/** 나들목: 둑을 뚫은 콘크리트 통로. 안쪽 끝까지 불이 켜져 있다 */
function gate(g: Geo, lights: Light[]) {
  const { x, z, w, h } = GATE,
    X = w / 2,
    L = 24,
    top = 3.94;
  g.at(x, 0, z, 0, () => {
    const C = rgb(0xa39e94);
    g.use('conc', C);
    g.box(1.1, top, 0.5, -X - 0.55, top / 2, -0.25, { seg: 0.6 });
    g.box(1.1, top, 0.5, X + 0.55, top / 2, -0.25, { seg: 0.6 });
    g.box(w, top - h, 0.5, 0, (top + h) / 2, -0.25, { seg: 0.6 });
    g.box(w + 2.6, 0.2, 0.75, 0, top + 0.1, -0.2, { seg: 0.7 });
    for (const s of [-1, 1])
      g.hexa(
        s < 0
          ? [
              v3(-X - 1.35, 0, 0),
              v3(-X - 1.0, 0, 0),
              v3(-X - 1.0, 0, 5.6),
              v3(-X - 1.35, 0, 5.6),
              v3(-X - 1.35, top, 0),
              v3(-X - 1.0, top, 0),
              v3(-X - 1.0, 0.7, 5.6),
              v3(-X - 1.35, 0.7, 5.6),
            ]
          : [
              v3(X + 1.0, 0, 0),
              v3(X + 1.35, 0, 0),
              v3(X + 1.35, 0, 5.6),
              v3(X + 1.0, 0, 5.6),
              v3(X + 1.0, top, 0),
              v3(X + 1.35, top, 0),
              v3(X + 1.35, 0.7, 5.6),
              v3(X + 1.0, 0.7, 5.6),
            ],
        { seg: 0.8 },
        'b',
      );
    // 통로 안: 아래는 짙은 타일, 위는 밝은 타일
    for (const s of [-1, 1]) {
      const q = (y0: number, y1: number, c: ReturnType<typeof rgb>) => {
        g.use('tile', c);
        const a = v3(s * X, y0, s < 0 ? -L : 0),
          b = v3(s * X, y0, s < 0 ? 0 : -L);
        g.quad(b, a, v3(a.x, y1, a.z), v3(b.x, y1, b.z), { seg: 0.9 });
      };
      q(0, 1.0, rgb(0x5f7a72));
      q(1.0, 1.1, rgb(0xc89a3a));
      q(1.1, h, rgb(0xc6c0b0));
    }
    g.use('conc', rgb(0xb0aca2));
    g.quad(v3(-X, h, -L), v3(X, h, -L), v3(X, h, 0), v3(-X, h, 0), { seg: 1 });
    g.use('tile', rgb(0xb8b2a2));
    g.quad(v3(-X, 0, -L), v3(X, 0, -L), v3(X, h, -L), v3(-X, h, -L), { seg: 0.8 });
    g.glow(GLOW.always, 0.35, rgb(0xbfd0ff), () =>
      g.quad(v3(-1.5, 0, -L + 0.02), v3(1.5, 0, -L + 0.02), v3(1.5, 2.5, -L + 0.02), v3(-1.5, 2.5, -L + 0.02)),
    );
    g.use('inox', GALV);
    for (const s of [-1, 1]) g.tube([v3(s * (X - 0.08), 0.92, 0), v3(s * (X - 0.08), 0.92, -L)], 0.022, 8);
    g.use('metal', DARK);
    for (const s of [-1, 1]) g.box(0.16, 0.06, L, s * 1.5, h - 0.04, -L / 2);
    g.glow(GLOW.always, 6, rgb(0xffdca6), () => {
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.box(0.1, 0.015, 1.5, s * 1.5, h - 0.075, -1.4 - i * 2.6, {}, 't');
    });
    g.sign('p2', 0.7, 1.0, -X + 0.015, 1.9, -3.2, 0.2, 0, Math.PI / 2);
    g.sign('p1', 0.7, 1.0, -X + 0.015, 1.9, -6.4, 0.2, 0, Math.PI / 2);
    // 이름판과 그 위를 비추는 등, 높이 제한 띠
    g.use('metal', DARK);
    g.box(4.2, 0.72, 0.08, 0, h + 0.5, 0.05);
    g.sign('tunnel', 4.1, 0.66, 0, h + 0.5, 0.095, 1.0);
    for (const x of [-1.5, 0, 1.5]) {
      g.use('metal', DARK);
      g.tube([v3(x, h + 0.92, 0.0), v3(x, h + 1.06, 0.3), v3(x, h + 0.98, 0.44)], 0.014, 6);
    }
  });
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1])
      lights.push({ basis: 'store', pos: v3(x + s * 1.5, h - 0.1, z - 1.4 - i * 2.6), dir: v3(0, -1, 0), power: 7, n: 0.7, range: 14 });
  lights.push({ basis: 'store', pos: v3(x, h - 0.3, z - 0.4), dir: v3(0, -0.45, 1).normalize(), power: 26, n: 2, range: 30 });
}
/** 비로 막아 둔 길: 드럼과 가로막 */
function barrier(g: Geo) {
  const z = BLOCK_Z,
    x = GATE.x;
  for (const s of [-1.9, -0.65, 0.65, 1.9]) {
    g.use('paint', rgb(0xb8521c));
    g.cyl(0.27, 0.22, 0.86, x + s, 0.05, z - 0.45, 22, { seg: 0.3 });
    g.use('paint', rgb(0xd8d4c8));
    for (const y of [0.3, 0.58]) g.cyl(0.262 - (y - 0.05) * 0.056, 0.257 - (y + 0.07) * 0.045, 0.12, x + s, y, z - 0.45, 22, {}, false);
    g.use('metal', DARK);
    g.cyl(0.32, 0.32, 0.05, x + s, 0, z - 0.45, 22);
  }
  g.use('paint', rgb(0xd8a01e));
  for (const s of [-1.25, 1.25]) {
    for (const q of [-0.72, 0.72])
      for (const d of [-0.22, 0.22]) g.strut(v3(x + s + q, 0, z + d), v3(x + s + q, 1.02, z + d * 0.1), 0.045, 0.045);
    for (const y of [0.45, 0.9]) g.box(1.6, 0.12, 0.04, x + s, y, z);
  }
  g.use('paint', rgb(0x1a1a1a));
  for (const s of [-1.25, 1.25])
    for (const y of [0.45, 0.9])
      for (let i = 0; i < 6; i++)
        g.hexa([
          v3(x + s - 0.72 + i * 0.26, y - 0.058, z + 0.0205),
          v3(x + s - 0.6 + i * 0.26, y - 0.058, z + 0.0205),
          v3(x + s - 0.6 + i * 0.26, y - 0.058, z + 0.022),
          v3(x + s - 0.72 + i * 0.26, y - 0.058, z + 0.022),
          v3(x + s - 0.62 + i * 0.26, y + 0.058, z + 0.0205),
          v3(x + s - 0.5 + i * 0.26, y + 0.058, z + 0.0205),
          v3(x + s - 0.5 + i * 0.26, y + 0.058, z + 0.022),
          v3(x + s - 0.62 + i * 0.26, y + 0.058, z + 0.022),
        ]);
  g.at(x, 0, z + 0.42, 0, () => {
    g.use('metal', DARK);
    for (const q of [-0.36, 0.36]) g.box(0.035, 1.3, 0.035, q, 0.65, 0);
    g.box(0.84, 0.44, 0.02, 0, 1.05, 0);
    g.sign('closed', 0.8, 0.4, 0, 1.05, 0.012);
  });
  for (const s of [-2, 2]) {
    g.use('metal', DARK);
    g.cyl(0.05, 0.05, 0.06, x + s, 1.02, z, 12);
    g.glow(GLOW.always, 5, rgb(0xff9a20), () => g.cyl(0.05, 0.035, 0.08, x + s, 1.08, z, 14));
  }
}
