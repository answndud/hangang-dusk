/**
 * 바닥 구역: 잔디밭, 굽은 산책길, 고무 바닥, 화단. 현장 좌표의 곡선으로 적고, 경계까지의 거리를 담은 지도 한 장으로 바꾼다.
 * 바닥 셰이더, 잔디 잎, 관목 자리가 모두 이 지도를 본다.
 */
export type P = [number, number];
const SPLIT = 6;
/** 점들을 지나는 매끄러운 곡선 */
export function curve(p: P[], closed: boolean, n = SPLIT): P[] {
  const at = (i: number) => (closed ? p[(i + p.length) % p.length] : p[Math.min(p.length - 1, Math.max(0, i))]),
    out: P[] = [];
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        f = (j: 0 | 1) =>
          0.5 *
          (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  if (!closed) out.push(p[p.length - 1]);
  return out;
}
/** 반코트: 가운데 x, 엔드라인 z, 폭, 깊이. 골대는 엔드라인 쪽(북쪽)에 선다 */
export const COURT = { x: -97.6, z: -12.5, w: 14, d: 11 } as const;
/** 달 조형물 자리 */
export const MOON = { x: 24, z: -10.5, r: 1.5, plaza: 5.2 } as const;
/** 나들목 입구의 가운데와 앞면 */
export const GATE = { x: -24, z: -51, w: 5, h: 3 } as const;

/** 산책길: 점과 폭 */
export const PATHS: { p: P[]; w: number }[] = [
  {
    p: [
      [-140, -30],
      [-122, -30],
      [-104, -27.5],
      [-84, -24],
      [-66, -24.4],
      [-49, -24.8],
      [-33, -26.5],
      [-20, -26.2],
      [-4, -25.4],
      [12, -22.5],
      [27, -18.8],
      [42, -20],
      [66, -18],
    ],
    w: 3,
  },
  {
    p: [
      [-13.6, -7.2],
      [-15.2, -12],
      [-19.5, -19],
      [-22.4, -26],
      [-24, -34],
      [-24, -45],
      [-24, -64],
    ],
    w: 4,
  },
  {
    p: [
      [5, -3.4],
      [12.5, -4],
      [18.6, -7.4],
    ],
    w: 2.6,
  },
  {
    p: [
      [24.4, -15],
      [25.6, -17],
      [27, -18.8],
    ],
    w: 2.6,
  },
  {
    p: [
      [28.8, -8.4],
      [34, -5],
      [44, -3],
      [66, -2],
    ],
    w: 2.6,
  },
  {
    p: [
      [-48, -10.6],
      [-58, -8.2],
      [-67, -4],
      [-76, -0.8],
      [-90, 0.8],
    ],
    w: 3,
  },
];
const LAWNS: P[][] = [
  [
    [-150, -30],
    [-122, -30],
    [-90, -25.6],
    [-64, -24.6],
    [-40, -26],
    [-10, -25.8],
    [10, -23],
    [28, -19],
    [80, -19],
    [80, -64],
    [-150, -64],
  ],
  [
    [-64, -20.4],
    [-57, -15.4],
    [-46, -14.6],
    [-33, -13.8],
    [-25, -14.2],
    [-21.4, -18],
    [-22, -25.6],
    [-36, -25.8],
    [-50, -24.4],
    [-63, -24],
  ],
  [
    [-12.4, -10.9],
    [-4, -11.6],
    [2.6, -12.8],
    [6, -17],
    [4, -23.6],
    [-6, -25],
    [-18, -25.6],
    [-20, -21],
    [-15, -14],
  ],
  [
    [8.6, 10.6],
    [24, 11.4],
    [44, 10.9],
    [80, 11],
    [80, -18],
    [40, -17.4],
    [28, -15.6],
    [14, -18.6],
    [8, -15],
    [6.8, -8],
    [8.6, 0],
  ],
  [
    [-86, -23.6],
    [-68, -24],
    [-67, -18.6],
    [-72, -15.6],
    [-85, -15.4],
  ],
  [
    [-66, 3.2],
    [-57, 3.6],
    [-54, 1],
    [-54.4, -3],
    [-60, -5.4],
    [-66, -1.6],
  ],
];
const BEDS: P[][] = [
  [
    [-29.6, -46],
    [-29.2, -41],
    [-29.6, -36.6],
    [-31.4, -36.8],
    [-32, -41],
    [-31.6, -46],
  ],
  [
    [-18.4, -46],
    [-18.8, -41],
    [-18.4, -36.6],
    [-16.6, -36.8],
    [-16, -41],
    [-16.4, -46],
  ], // 나들목 가는 길 양쪽
  [
    [-55.6, -26.2],
    [-54.8, -26.2],
    [-54.6, -29],
    [-54.8, -32.4],
    [-56.2, -32.4],
    [-56.4, -29],
  ],
  [
    [-42.4, -26.9],
    [-41.6, -26.9],
    [-41, -29.4],
    [-41.4, -32.6],
    [-42.8, -32.6],
    [-43, -29.6],
  ], // 화장실 양옆
  [
    [-32.6, -16.3],
    [-30.2, -13.3],
    [-26.4, -13.6],
    [-25.2, -15.4],
    [-28.6, -17.2],
  ], // 거치대 뒤
  [
    [-0.4, -13.5],
    [2.2, -14.4],
    [4.4, -17],
    [2.8, -17.4],
    [0.4, -15.4],
  ], // 앉음벽 뒤
  [
    [-66.8, -14.6],
    [-64, -15.8],
    [-61.6, -13.6],
    [-63.6, -11.8],
    [-66.4, -12.2],
  ],
];
/** 고무 바닥: 가운데 x, z, 폭, 깊이, 모서리 둥글기 */
export const RUBBER: [number, number, number, number, number][] = [
  [COURT.x, COURT.z + COURT.d / 2, COURT.w + 1.8, COURT.d + 2, 0.4],
  [-76.2, -9.6, 11, 7.4, 1.6],
];
/** 잔디와 화단을 비우는 포장: 가운데 x, z, 폭, 깊이 */
const PADS: [number, number, number, number][] = [
  [-5, -18.6, 9, 5],
  [-48.6, -29.6, 11.6, 8.4],
  [-24, -49, 5.4, 12],
];

export const ZONES = { x0: -125, x1: 60, z0: -60, z1: 20, cell: 0.25 } as const;
const W = (ZONES.x1 - ZONES.x0) / ZONES.cell,
  H = (ZONES.z1 - ZONES.z0) / ZONES.cell;
/** 선분까지 거리의 제곱 */
const seg = (x: number, z: number, a: P, b: P) => {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)));
  const p = x - a[0] - u * t,
    q = z - a[1] - v * t;
  return p * p + q * q;
};
interface Shape {
  box: [number, number, number, number];
  d: (x: number, z: number) => number;
}
const bounds = (p: P[], m: number): Shape['box'] => [
  Math.min(...p.map((q) => q[0])) - m,
  Math.max(...p.map((q) => q[0])) + m,
  Math.min(...p.map((q) => q[1])) - m,
  Math.max(...p.map((q) => q[1])) + m,
];
/** 안쪽이 양수인 거리 */
const loop = (c: P[]): Shape => {
  const p = curve(c, true);
  return {
    box: bounds(p, 2),
    d: (x, z) => {
      let m = 1e18,
        inn = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        m = Math.min(m, seg(x, z, p[j], p[i]));
        if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inn = !inn;
      }
      m = Math.sqrt(m);
      return inn ? m : -m;
    },
  };
};
const line = (c: P[], w: number): Shape => {
  const p = curve(c, false);
  return {
    box: bounds(p, w / 2 + 2),
    d: (x, z) => {
      let m = 1e18;
      for (let i = 1; i < p.length; i++) m = Math.min(m, seg(x, z, p[i - 1], p[i]));
      return w / 2 - Math.sqrt(m);
    },
  };
};
const rect = ([cx, cz, w, d, r = 0]: readonly number[]): Shape => ({
  box: [cx - w / 2 - 2, cx + w / 2 + 2, cz - d / 2 - 2, cz + d / 2 + 2],
  d: (x, z) => {
    const a = Math.abs(x - cx) - w / 2 + r,
      b = Math.abs(z - cz) - d / 2 + r;
    return r - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0);
  },
});
const disc = (cx: number, cz: number, r: number): Shape => ({
  box: [cx - r - 2, cx + r + 2, cz - r - 2, cz + r + 2],
  d: (x, z) => r - Math.hypot(x - cx, z - cz),
});
const best = (s: Shape[], x: number, z: number) => {
  let m = -2;
  for (const q of s) if (x > q.box[0] && x < q.box[1] && z > q.box[2] && z < q.box[3]) m = Math.max(m, q.d(x, z));
  return m;
};
const lawns = LAWNS.map(loop),
  paths = [...PATHS.map((q) => line(q.p, q.w)), disc(MOON.x, MOON.z, MOON.plaza)],
  rubber = RUBBER.map(rect),
  beds = BEDS.map(loop),
  pads = PADS.map(rect);
/** 한 점의 구역 거리(m, 안쪽이 양수): 잔디, 길, 고무, 화단 */
export function zoneAt(x: number, z: number): [number, number, number, number] {
  const p = best(paths, x, z),
    r = best(rubber, x, z),
    hard = Math.max(p, r, best(pads, x, z)),
    b = Math.min(best(beds, x, z), -hard);
  return [Math.min(best(lawns, x, z), -hard, -b), p, r, b];
}
let cache: Uint8Array | null = null;
/** 거리 ±2m를 0..255에 담은 네 채널 지도 */
export function zoneMap(): { data: Uint8Array; w: number; h: number } {
  if (!cache) {
    cache = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const v = zoneAt(ZONES.x0 + (i + 0.5) * ZONES.cell, ZONES.z0 + (j + 0.5) * ZONES.cell),
          o = (j * W + i) * 4;
        for (let c = 0; c < 4; c++) cache[o + c] = Math.round(Math.max(0, Math.min(1, 0.5 + v[c] / 4)) * 255);
      }
  }
  return { data: cache, w: W, h: H };
}
