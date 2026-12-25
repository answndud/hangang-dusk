/** 산책로 시설: 난간, 가로등, 벤치, 구명환, CCTV, 안내판, 따릉이 대여소, 호안. 현장 좌표. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { SHORE, WATER_Y } from './layout';
import { curve, type P } from './zones';

const DARK = rgb(0x33363c),
  GALV = rgb(0x8d9196);
export const LAMPS: [number, number][] = [
  [-52, 18.3],
  [-72, 18.3],
  [-92, 18.3],
  [8, 18.3],
  [32, 18.3],
  [-24, -9],
  [-58, -12],
  [4.5, -5.5],
  [-9.5, -6.8],
  [-13.8, -2.4],
  [2.2, -1.4], // 대표 구도 바로 뒤에서 앞바닥을 비춘다
  [-62, 18.3],
  [-82, 18.3],
  [20, 18.3],
  [-66, -10.6],
  [-61, -21.8],
  [-37.4, -23.6],
  [-27, -30.6],
  [-21, -38.6],
  [-27, -45],
  [6.6, -21],
  [15.4, -1.2],
  [36.6, -7.4],
  [30.4, -16.4],
  [-25.6, -1.7],
]; // 마지막은 강 쪽을 볼 때의 앞바닥
export const BENCHES: [number, number, number][] = [
  [-23.5, 12.6, 0],
  [-53, 12.6, 0],
  [6, 12.4, 0],
  [-6.2, -9.5, 2.6],
  [-64, 12.6, 0],
  [-80, 12.6, 0],
  [18, 12.4, 0],
  [30, 12.4, 0],
  [-30.4, -24.2, 0],
  [-68, -22.2, 0],
  [9.6, -20.6, 0.35],
  [35.4, -3.4, -0.3],
];
export const BOLLARDS: [number, number][] = [
  [-22, 12.45],
  [-28, 12.45],
  [12, 12.45],
  [24, 12.45],
  [36, 12.45],
  [-60, 12.45],
  [-70, 12.45],
  [-88, 12.45], // 산책로 안쪽
  [-57, -10.4],
  [-63, -4.2],
  [-72.6, -4],
  [-86, -21.8],
  [-74, -26.2],
  [-56, -22.8],
  [-43.6, -23.2],
  [-13.2, -23.4],
  [-1, -27],
  [12, -20.4],
  [-17.8, -12.6],
  [-16.6, -20],
  [-26.4, -35.4],
  [-21.4, -31],
  [-26.3, -39.4],
  [9, -2.2],
  [15.8, -7],
  [32.6, -3.8],
  [39.6, -5.6],
  [22, -19.2],
  [36, -21.2],
];
export const GUIDES: [number, number, [number, number, boolean][]][] = [
  [
    -17.9,
    -7.2,
    [
      [3, 1.2, false],
      [1, 0.35, true],
      [0, -0.1, true],
    ],
  ],
  [
    -58.6,
    -10.6,
    [
      [2, 0.2, true],
      [0, -0.9, false],
      [1, 1.1, false],
    ],
  ],
  [
    4.2,
    -2.0,
    [
      [5, 0.25, false],
      [0, 0.1, true],
    ],
  ],
  [
    -25.6,
    -23.9,
    [
      [3, 1.5, false],
      [4, 1.5, false],
      [1, 0.1, true],
    ],
  ],
];
export const LITTER: [number, number, number][] = [
  [-29.4, -8.9, 0.2],
  [-71.4, 1.6, -0.6],
  [-1.4, -14.6, 0.1],
  [17.6, -13.8, 0.9],
  [22.4, 12.5, 3.14],
];
export const WALLS: [P[], 1 | -1][] = [
  [
    [
      [-12.9, -10.5],
      [-8.4, -11.2],
      [-4, -11.2],
      [2.4, -12.4],
      [5.9, -15.6],
    ],
    1,
  ],
  [
    [
      [8.3, 9.6],
      [8.3, 4],
      [7.9, 0.2],
    ],
    -1,
  ],
  [
    [
      [-57.4, -14.9],
      [-50, -14.35],
      [-46, -14.2],
    ],
    1,
  ],
];
export const RACK = { x: -26, z: -11.2, n: 8, ry: 0.06 } as const;
export const PARK_SIGN: [number, number, number] = [-21, -4.5, 1.05];
export const CCTV: [number, number] = [-57, 18.25];

export function props(g: Geo, lights: Light[]) {
  // 난간: 기둥, 가로대 셋, 받침판과 볼트
  g.use('metal', rgb(0x3a3d42));
  for (let x = -112; x <= 60; x += 2) {
    const near = x > -50 && x < 12;
    g.cyl(0.036, 0.036, 1.13, x, 0, SHORE.railZ, near ? 12 : 8, {}, false);
    if (near) {
      g.box(0.16, 0.012, 0.16, x, 0.006, SHORE.railZ, {}, 'b');
      g.cyl(0.045, 0.045, 0.05, x, 0.012, SHORE.railZ, 12, {}, false);
      for (const a of [-0.055, 0.055]) for (const b of [-0.055, 0.055]) g.cyl(0.01, 0.01, 0.018, x + a, 0.012, SHORE.railZ + b, 6);
      g.cyl(0.036, 0.014, 0.02, x, 1.13, SHORE.railZ, 12);
    }
  }
  for (const y of [0.42, 0.76, 1.1])
    for (let x = -112; x < 60; x += 6) g.tube([v3(x, y, SHORE.railZ), v3(x + 6, y, SHORE.railZ)], y > 1 ? 0.034 : 0.02, 9);
  // 손잡이 아래에 숨긴 띠 조명. 눈높이에서는 불빛만 보이고 등은 보이지 않는다
  g.glow(GLOW.park, 0.65, rgb(0xffcf92), () => {
    for (let x = -112; x < 60; x += 2) g.box(1.7, 0.012, 0.03, x + 1, 1.062, SHORE.railZ - 0.004, {}, 't');
  });
  for (let x = -111; x < 60; x += 2)
    for (const d of [-0.45, 0.45])
      lights.push({
        basis: 'park',
        pos: v3(x + d, 1.045, SHORE.railZ - 0.03),
        dir: v3(0, -1, -0.55).normalize(),
        power: 0.3,
        n: 0.8,
        range: 10,
      });
  g.sign('rail', 0.62, 0.18, -15, 0.93, SHORE.railZ - 0.045, 0, 0, Math.PI);
  g.sign('rail', 0.62, 0.18, -57, 0.93, SHORE.railZ - 0.045, 0, 0, Math.PI);
  for (const [i, [x, z]] of LAMPS.entries()) {
    const wide = i === 9 || i === 10 || i === LAMPS.length - 1; // 광장 앞바닥을 멀리까지 비춘다
    g.use('metal', DARK);
    g.cyl(0.085, 0.055, 5, x, 0, z, 14, { seg: 1 }, false);
    g.cyl(0.13, 0.12, 0.5, x, 0, z, 14);
    g.box(0.36, 0.03, 0.36, x, 0.015, z, {}, 'b');
    g.box(0.09, 0.22, 0.012, x, 0.32, z - 0.122);
    g.tube([v3(x, 5, z), v3(x, 5.15, z - 0.05), v3(x, 5.22, z - 0.35), v3(x, 5.24, z - 0.75)], 0.035, 9);
    g.box(0.24, 0.05, 0.55, x, 5.24, z - 0.95);
    g.box(0.16, 0.03, 0.4, x, 5.28, z - 0.95);
    g.glow(GLOW.park, 8, rgb(0xffe2b0), () => g.box(0.18, 0.02, 0.42, x, 5.21, z - 0.95, {}, 't'));
    lights.push({
      basis: 'park',
      pos: v3(x, 5.15, z - 0.95),
      dir: v3(0, -1, 0),
      power: z > 10 ? 7 : wide ? 15 : i > 10 ? 13 : 12,
      n: wide ? 0.55 : z < 10 && i < 11 ? 0.9 : 1.3,
      range: 30,
    });
  }
  for (const [x, z, ry] of BENCHES) g.at(x, 0, z, ry, () => bench(g));
  lifebuoy(g, -30.5, 18.35);
  lifebuoy(g, -70, 18.35);
  cctv(g);
  parkSign(g);
  bikes(g);
  revetment(g);
  for (const [x, z] of BOLLARDS) bollard(g, lights, x, z);
  for (const [x, z, arms] of GUIDES) guidePost(g, x, z, arms);
  for (const [x, z, ry] of LITTER) g.at(x, 0, z, ry, () => litter(g));
  for (const [p, side] of WALLS) seatWall(g, lights, p, side);
}
/** 앉음벽: 콘크리트 몸통에 나무를 덮고, 턱 아래에 띠 조명을 숨긴다. side는 앉는 쪽(진행 방향의 오른쪽이 +1) */
export function seatWall(g: Geo, lights: Light[], pts: P[], side: 1 | -1) {
  const p = curve(pts, false, 5),
    n = p.map((q, i) => {
      const a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(-(b[1] - a[1]) / l) * side, ((b[0] - a[0]) / l) * side];
    }),
    at = (i: number, o: number, y: number) => v3(p[i][0] + n[i][0] * o, y, p[i][1] + n[i][1] * o),
    N = p.length - 1;
  const strip = (o0: number, y0: number, o1: number, y1: number) => {
    for (let i = 0; i < N; i++) {
      const a = at(i, o0, y0),
        b = at(i + 1, o0, y0),
        c = at(i + 1, o1, y1),
        d = at(i, o1, y1);
      if (side > 0) g.quad(a, b, c, d, { seg: 0.6 });
      else g.quad(b, a, d, c, { seg: 0.6 });
    }
  };
  g.use('conc', rgb(0x8d877b));
  strip(0.17, 0, 0.17, 0.39);
  strip(-0.21, 0.39, -0.21, 0);
  g.use('wood', rgb(0x8f6a4a));
  for (let k = 0; k < 4; k++) {
    const o = 0.235 - k * 0.118;
    strip(o, 0.44, o - 0.108, 0.44);
    strip(o - 0.108, 0.44, o - 0.108, 0.41);
    strip(o, 0.4, o, 0.44);
  }
  strip(0.17, 0.4, 0.235, 0.4);
  g.use('metal', DARK);
  strip(0.235, 0.415, -0.235, 0.415);
  for (const e of [0, N]) {
    const a = at(e, 0.17, 0),
      b = at(e, -0.21, 0),
      c = at(e, -0.21, 0.41),
      d = at(e, 0.17, 0.41);
    g.use('conc', rgb(0x8d877b));
    if ((e === 0) === side > 0) g.quad(b, a, d, c);
    else g.quad(a, b, c, d);
  }
  g.glow(GLOW.park, 6, rgb(0xffd29a), () => {
    for (let i = 0; i < N; i++) {
      const a = at(i, 0.176, 0.355),
        b = at(i + 1, 0.176, 0.355),
        c = at(i + 1, 0.176, 0.385),
        d = at(i, 0.176, 0.385);
      if (side > 0) g.quad(a, b, c, d);
      else g.quad(b, a, d, c);
    }
  });
  let acc = 0.8;
  for (let i = 0; i < N; i++) {
    const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    acc += L;
    if (acc > 1.4) {
      acc = 0;
      const q = at(i, 0.24, 0.36);
      lights.push({ basis: 'park', pos: q, dir: v3(n[i][0] * 0.5, -1, n[i][1] * 0.5).normalize(), power: 0.22, n: 0.6, range: 7 });
    }
  }
}
/** 허리 아래 높이의 볼라드등 */
export function bollard(g: Geo, lights: Light[], x: number, z: number) {
  g.use('metal', DARK);
  g.cyl(0.075, 0.075, 0.68, x, 0, z, 16, { seg: 0.3 });
  g.cyl(0.11, 0.11, 0.02, x, 0, z, 16);
  g.cyl(0.03, 0.03, 0.1, x, 0.68, z, 8, {}, false);
  g.cyl(0.095, 0.085, 0.05, x, 0.78, z, 18);
  g.glow(GLOW.park, 7, rgb(0xffdcaa), () => g.cyl(0.055, 0.055, 0.09, x, 0.685, z, 14, {}, false));
  for (let i = 0; i < 3; i++)
    lights.push({
      basis: 'park',
      pos: v3(x + Math.cos(i * 2.09) * 0.12, 0.735, z + Math.sin(i * 2.09) * 0.12),
      dir: v3(Math.cos(i * 2.09) * 0.7, -1, Math.sin(i * 2.09) * 0.7).normalize(),
      power: 0.36,
      n: 1,
      range: 9,
    });
}
/** 이정표: 기둥에 단 날개판. [글 번호, 방향(라디안), 왼쪽 화살표인지] */
export function guidePost(g: Geo, x: number, z: number, arms: [number, number, boolean][]) {
  g.use('metal', DARK);
  g.cyl(0.05, 0.05, 2.75, x, 0, z, 14, { seg: 0.6 });
  g.cyl(0.09, 0.09, 0.03, x, 0, z, 14);
  g.cyl(0.06, 0.01, 0.06, x, 2.75, z, 14);
  arms.forEach(([k, a, left], i) =>
    g.at(x, 2.55 - i * 0.2, z, a, () => {
      const s = left ? -1 : 1;
      g.use('metal', rgb(0x26443d));
      g.box(1.16, 0.15, 0.03, s * 0.62, 0, 0, { seg: 0.4 });
      g.sign(`dir${left ? 'L' : 'R'}${k}`, 1.12, 0.13, s * 0.62, 0, 0.017);
      g.sign(`dir${left ? 'R' : 'L'}${k}`, 1.12, 0.13, s * 0.62, 0, -0.017, 0, 0, Math.PI);
    }),
  );
}
/** 두 칸 쓰레기통 */
export function litter(g: Geo) {
  for (const i of [0, 1]) {
    const x = -0.29 + i * 0.58;
    g.use('metal', rgb(0x4d5357));
    g.rbox(0.52, 0.94, 0.46, x, 0.04, 0, 0.04, { seg: 0.35 });
    g.use('paint', rgb(0x0c0c0e));
    g.box(0.3, 0.12, 0.01, x, 0.82, 0.232);
    g.use('metal', DARK);
    g.rbox(0.55, 0.05, 0.49, x, 0.97, 0, 0.02);
    for (let k = 0; k < 5; k++) {
      g.use('wood', rgb(k % 2 ? 0x8a6245 : 0x94694a));
      g.box(0.46, 0.115, 0.02, x, 0.19 + k * 0.15, -0.238, { seg: 0.3 });
      if (k < 4) g.box(0.02, 0.115, 0.38, (i ? 1 : -1) * 0.558, 0.19 + k * 0.15 + (k > 3 ? 0.1 : 0), 0, { seg: 0.3 });
    }
    g.sign(`bin${i * 2}`, 0.32, 0.32, x, 0.46, 0.232);
  }
  g.use('metal', DARK);
  g.box(1.08, 0.05, 0.42, 0, 0.025, 0);
}
/** 등받이 벤치. +Z를 보고 앉는다 */
export function bench(g: Geo) {
  for (let i = 0; i < 4; i++) {
    g.use('wood', rgb([0x94694a, 0x865d40, 0x9a7050, 0x8a6245][i]));
    g.box(1.8, 0.04, 0.1, 0, 0.44, -0.18 + i * 0.118, { seg: 0.35 });
  }
  for (let i = 0; i < 3; i++) {
    g.use('wood', rgb([0x94694a, 0x865d40, 0x9a7050][i]));
    g.at(0, 0.58 + i * 0.125, -0.26 - i * 0.03, 0, () => g.box(1.8, 0.1, 0.03, 0, 0, 0, { seg: 0.35 }), -0.22);
  }
  g.use('metal', DARK);
  for (const s of [-0.7, 0.7]) {
    g.strut(v3(s, 0, 0.18), v3(s, 0.42, 0.14), 0.05, 0.05);
    g.strut(v3(s, 0, -0.26), v3(s, 0.42, -0.2), 0.05, 0.05);
    g.strut(v3(s, 0.4, -0.22), v3(s, 0.93, -0.36), 0.05, 0.04);
    g.box(0.05, 0.035, 0.44, s, 0.405, -0.01);
    g.box(0.05, 0.03, 0.42, s, 0.64, 0.0);
    g.box(0.05, 0.22, 0.03, s, 0.53, 0.19);
  }
}

function lifebuoy(g: Geo, x: number, z: number) {
  g.at(x, 0, z, Math.PI, () => {
    g.use('metal', GALV);
    g.box(0.08, 1.9, 0.08, 0, 0.95, 0.02, { seg: 0.6 });
    g.use('paint', rgb(0xc4402a));
    g.box(0.86, 0.9, 0.05, 0, 1.42, 0.05, { seg: 0.4 });
    for (const s of [-1, 1]) g.box(0.04, 0.9, 0.2, s * 0.43, 1.42, 0.17);
    g.box(0.9, 0.04, 0.24, 0, 1.89, 0.16);
    g.box(0.86, 0.04, 0.2, 0, 0.98, 0.17);
    const R = 0.25,
      q = 0.055;
    for (let k = 0; k < 8; k++) {
      g.use('paint', k % 2 ? rgb(0xe8e6de) : rgb(0xd8481e));
      g.tube(
        Array.from({ length: 5 }, (_, i) => {
          const a = ((k + i / 4) / 8) * 6.2832;
          return v3(Math.cos(a) * R, 1.34 + Math.sin(a) * R, 0.16);
        }),
        q,
        10,
      );
    }
    g.use('paint', rgb(0xd8c46a));
    g.tube(
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 29) * 25;
        return v3(0.05 + Math.cos(a) * 0.08, 1.12 + Math.sin(a) * 0.06, 0.2 + i * 0.001);
      }),
      0.006,
      4,
    );
    g.sign('life', 0.5, 0.31, 0, 2.08, 0.1);
    g.use('metal', GALV);
    g.box(0.52, 0.33, 0.015, 0, 2.08, 0.09);
  });
}
function cctv(g: Geo) {
  const [x, z] = CCTV;
  g.at(x, 0, z, Math.PI, () => {
    g.use('metal', GALV);
    g.cyl(0.075, 0.055, 4.6, 0, 0, 0, 12, { seg: 1 });
    g.box(0.28, 0.42, 0.18, 0, 1.6, 0.13);
    g.tube([v3(0, 4.4, 0), v3(0.35, 4.5, 0), v3(0.95, 4.5, 0)], 0.028, 8);
    g.use('paint', rgb(0xd4d6d6));
    g.at(
      0.9,
      4.36,
      0.05,
      0.4,
      () => {
        g.box(0.11, 0.1, 0.34, 0, 0, 0);
        g.box(0.14, 0.015, 0.4, 0, 0.06, 0.02);
      },
      0.35,
    );
    g.cyl(0.09, 0.09, 0.05, 0.5, 4.38, 0, 14);
    g.use('paint', rgb(0x101114));
    g.cyl(0.03, 0.08, 0.08, 0.5, 4.3, 0, 14);
    g.sign('cctv', 0.42, 0.3, 0, 2.3, 0.075);
    g.glow(GLOW.always, 3, rgb(0xff2010), () => g.box(0.02, 0.02, 0.01, 0.98, 4.33, 0.22));
  });
}
function parkSign(g: Geo) {
  const [x, z, ry] = PARK_SIGN;
  g.at(x, 0, z, ry, () => {
    g.use('metal', rgb(0x3f4a46));
    for (const s of [-0.9, 0.9]) g.box(0.1, 2.3, 0.1, s, 1.15, 0, { seg: 0.6 });
    g.box(1.8, 1.24, 0.07, 0, 1.52, 0, { seg: 0.5 });
    g.box(2.1, 0.06, 0.3, 0, 2.33, 0.03);
    g.sign('park', 1.72, 1.13, 0, 1.52, 0.04);
    g.sign('notice', 0.62, 0.43, -0.45, 0.62, 0.04);
    g.box(0.66, 0.47, 0.02, -0.45, 0.62, 0.025);
  });
}

/** 공공자전거: 흰 차체에 초록 흙받기, 앞바구니 */
function bike(g: Geo) {
  const wheel = (z: number) => {
    g.use('paint', rgb(0x151517));
    const c = (R: number, n: number) =>
      Array.from({ length: n + 1 }, (_, i) => v3(0, 0.33 + Math.sin((i / n) * 6.2832) * R, z + Math.cos((i / n) * 6.2832) * R));
    g.tube(c(0.31, 24), 0.021, 6);
    g.use('inox', GALV);
    g.tube(c(0.285, 24), 0.008, 4);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832;
      g.strut(v3(0.012 * (i % 2 ? 1 : -1), 0.33, z), v3(0, 0.33 + Math.sin(a) * 0.28, z + Math.cos(a) * 0.28), 0.003, 0.003);
    }
    g.at(0, 0.33, z, 0, () => g.cyl(0.028, 0.028, 0.1, 0, -0.05, 0, 8), 0, Math.PI / 2);
  };
  wheel(-0.52);
  wheel(0.52);
  const T = (p: number[][], r: number, c = rgb(0xdcdfda)) => {
    g.use('paint', c);
    g.tube(
      p.map(([y, z, x = 0]) => v3(x, y, z)),
      r,
      8,
    );
  };
  T(
    [
      [0.3, -0.1],
      [0.36, 0.1],
      [0.55, 0.3],
      [0.86, 0.38],
    ],
    0.032,
  );
  T(
    [
      [0.3, -0.1],
      [0.78, -0.24],
    ],
    0.024,
  );
  T(
    [
      [0.3, -0.1],
      [0.33, -0.52],
    ],
    0.014,
  );
  T(
    [
      [0.6, -0.19],
      [0.33, -0.52],
    ],
    0.012,
  );
  T(
    [
      [0.86, 0.38],
      [0.6, 0.45],
      [0.33, 0.52],
    ],
    0.02,
  );
  T(
    [
      [0.8, 0.37],
      [1.06, 0.31],
    ],
    0.016,
    GALV,
  );
  T(
    [
      [1.06, 0.31],
      [1.08, 0.24, 0.16],
      [1.06, 0.1, 0.27],
    ],
    0.012,
    DARK,
  );
  T(
    [
      [1.06, 0.31],
      [1.08, 0.24, -0.16],
      [1.06, 0.1, -0.27],
    ],
    0.012,
    DARK,
  );
  T(
    [
      [0.78, -0.24],
      [0.92, -0.28],
    ],
    0.014,
    GALV,
  );
  g.use('paint', rgb(0x18181a));
  g.box(0.15, 0.05, 0.12, 0, 0.94, -0.34);
  g.box(0.07, 0.045, 0.16, 0, 0.945, -0.21);
  const G = rgb(0x2b8a4c);
  for (const [z, a0, a1] of [
    [-0.52, 0.5, 3.0],
    [0.52, 0.3, 2.3],
  ]) {
    g.use('paint', G);
    g.grid(
      2,
      12,
      (u, v) => {
        const a = a0 + (a1 - a0) * v,
          x = (u - 0.5) * 0.08;
        return [v3(x, 0.33 + Math.sin(a) * 0.35, z + Math.cos(a) * 0.35), v3(0, Math.sin(a), Math.cos(a)), 0, 0];
      },
      { col: G },
    );
    g.grid(
      2,
      12,
      (u, v) => {
        const a = a1 - (a1 - a0) * v,
          x = (u - 0.5) * 0.08;
        return [v3(x, 0.33 + Math.sin(a) * 0.348, z + Math.cos(a) * 0.348), v3(0, -Math.sin(a), -Math.cos(a)), 0, 0];
      },
      { col: G },
    );
  }
  g.use('paint', G);
  g.box(0.03, 0.12, 0.4, 0.05, 0.34, -0.3);
  g.use('metal', DARK);
  g.at(0, 0.3, -0.1, 0, () => g.cyl(0.075, 0.075, 0.012, 0, 0.045, 0, 14), 0, Math.PI / 2);
  g.strut(v3(0.07, 0.3, -0.1), v3(0.08, 0.17, -0.03), 0.015, 0.02);
  g.strut(v3(-0.06, 0.3, -0.1), v3(-0.07, 0.43, -0.17), 0.015, 0.02);
  g.box(0.09, 0.02, 0.06, 0.12, 0.165, -0.03);
  g.box(0.09, 0.02, 0.06, -0.11, 0.435, -0.17);
  // 앞바구니
  g.use('metal', rgb(0x55595d));
  for (const y of [0.72, 0.8, 0.88, 0.94])
    g.tube([v3(-0.15, y, 0.42), v3(0.15, y, 0.42), v3(0.16, y, 0.66), v3(-0.16, y, 0.66), v3(-0.15, y, 0.42)], 0.0045, 4);
  for (let i = 0; i < 6; i++) {
    const x = -0.15 + i * 0.06;
    g.box(0.005, 0.23, 0.005, x, 0.83, 0.66);
    g.box(0.005, 0.23, 0.005, x, 0.83, 0.42);
  }
  for (let i = 1; i < 4; i++) for (const s of [-0.155, 0.155]) g.box(0.005, 0.23, 0.005, s, 0.83, 0.42 + i * 0.06);
  g.box(0.3, 0.008, 0.24, 0, 0.715, 0.54);
  g.use('paint', rgb(0xe8eae6));
  g.box(0.12, 0.1, 0.05, 0, 0.98, 0.4);
  g.glow(GLOW.always, 0.5, rgb(0x9adfff), () => g.box(0.07, 0.045, 0.005, 0, 0.99, 0.372));
}
function bikes(g: Geo) {
  g.at(RACK.x, 0, RACK.z, RACK.ry, () => {
    const L = RACK.n * 0.62;
    g.use('metal', rgb(0x74787a));
    g.box(L + 0.5, 0.035, 0.26, 0, 0.018, 0.8, { seg: 0.4 }, 'b');
    g.box(L + 0.5, 0.01, 0.02, 0, 0.04, 0.67);
    g.use('metal', DARK);
    for (let i = 0; i <= RACK.n; i++) for (const z of [0.7, 0.9]) g.cyl(0.013, 0.011, 0.014, -L / 2 + i * 0.62, 0.035, z, 6);
    for (let i = 0; i < RACK.n; i++) {
      const x = -L / 2 + (i + 0.5) * 0.62;
      g.use('metal', rgb(0x8d9294));
      g.cyl(0.075, 0.075, 0.02, x, 0.035, 0.86, 16);
      g.cyl(0.045, 0.045, 0.6, x, 0.05, 0.86, 16, { seg: 0.3 }, false);
      g.use('paint', rgb(0x2b7d4a));
      g.cyl(0.047, 0.047, 0.09, x, 0.5, 0.86, 16, {}, false);
      g.use('paint', rgb(0x3a3f42));
      g.cyl(0.058, 0.064, 0.2, x, 0.64, 0.86, 18);
      g.cyl(0.064, 0.03, 0.03, x, 0.84, 0.86, 18);
      g.box(0.035, 0.05, 0.12, x, 0.72, 0.8);
      g.glow(GLOW.always, 2.2, i === 5 ? rgb(0x5a90ff) : rgb(0x50ff80), () => g.box(0.022, 0.022, 0.008, x, 0.785, 0.797));
      if (i !== 2 && i !== 5) g.at(x, 0, 0.12, ((i % 3) - 1) * 0.05, () => bike(g), 0, 0.05);
    }
    g.use('metal', GALV);
    g.box(0.08, 2.3, 0.08, L / 2 + 0.6, 1.15, 0.8, { seg: 0.6 });
    g.at(L / 2 + 0.6, 1.72, 0.8, Math.PI, () => {
      g.box(0.68, 1.16, 0.06, 0, 0, 0);
      g.sign('bike', 0.64, 1.11, 0, 0, 0.034);
      g.sign('bike', 0.64, 1.11, 0, 0, -0.034, 0, 0, Math.PI);
    });
  });
}
function revetment(g: Geo) {
  // 호안: 비탈에 쌓은 돌
  g.use('conc', rgb(0x8d8983));
  g.box(190, 0.3, 0.5, -30, -0.13, SHORE.edgeZ - 0.05, { seg: 1.5 }, 'b');
  const r = rng(11);
  g.use('rock', rgb(0x4b4742));
  g.quad(
    v3(-125, WATER_Y - 0.8, SHORE.toeZ + 1.6),
    v3(65, WATER_Y - 0.8, SHORE.toeZ + 1.6),
    v3(65, -0.25, SHORE.edgeZ + 0.1),
    v3(-125, -0.25, SHORE.edgeZ + 0.1),
    { seg: 1.5 },
  );
  for (let i = 0; i < 2100; i++) {
    const x = -120 + r() * 180,
      t = r(),
      s = 0.3 + r() ** 2 * 0.75,
      y = -0.36 - t * (-WATER_Y + 0.4),
      z = SHORE.edgeZ + 0.3 + t * (SHORE.toeZ + 1 - SHORE.edgeZ),
      k = 0.6 + r() * 0.6,
      j = () => 0.5 * s * (0.55 + r() * 0.55),
      c = rgb([0x77726b, 0x6b6a6a, 0x7d7468][i % 3]).map((v) => v * k) as [number, number, number];
    g.at(
      x,
      y,
      z,
      r() * 6.3,
      () =>
        g.hexa(
          [
            v3(-j(), -j(), -j()),
            v3(j(), -j(), -j()),
            v3(j(), -j(), j()),
            v3(-j(), -j(), j()),
            v3(-j() * 0.8, j() * 0.75, -j() * 0.8),
            v3(j() * 0.8, j() * 0.75, -j() * 0.8),
            v3(j() * 0.8, j() * 0.75, j() * 0.8),
            v3(-j() * 0.8, j() * 0.75, j() * 0.8),
          ],
          { col: c },
          'b',
        ),
      (r() - 0.5) * 0.9,
      (r() - 0.5) * 0.9,
    );
  }
}
