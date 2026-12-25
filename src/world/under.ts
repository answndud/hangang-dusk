/** 다리 아래 쉼터: 반코트, 운동기구, 장기 탁자와 평상, 기둥 조명. 현장 좌표. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { BRIDGE } from './layout';
import { bench, seatWall } from './props';
import { COURT, RUBBER } from './zones';

const DARK = rgb(0x2a2d31),
  GALV = rgb(0x8d9196),
  YEL = rgb(0xc99a2e),
  BLUE = rgb(0x2f5f86),
  GREEN = rgb(0x3b7058),
  GREY = rgb(0x6d7276);
type P3 = ReturnType<typeof v3>;
/** 운동기구 자리: 종류, x, z, 방향 */
export const GYM: [number, number, number, number][] = [
  [0, -79.6, -11.2, 0.2],
  [1, -76.6, -8.2, -0.5],
  [2, -73.4, -10.8, 0.9],
  [3, -79.0, -7.6, 1.2],
  [4, -72.9, -7.9, -0.3],
];
export const DECKS: [number, number, number][] = [
  [-80.6, 5.6, 0.12],
  [-84.6, 7.6, -0.2],
];
export const JANGGI: [number, number, number][] = [
  [-76.4, 6.8, 0.5],
  [-73.4, 4.4, 1.1],
];
export const UNDER_BENCHES: [number, number, number][] = [
  [-88.2, -9.6, -1.571],
  [-88.2, -5.6, -1.571],
  [-82.4, -3.6, 0.15],
];
/** 조명 기둥: x, z, 비추는 방향 */
export const FLOODS: [number, number, number][] = [
  [-105.6, 0.2, 2.35],
  [-88.6, 0.6, -2.5],
  [-83.2, -13.2, 0.85],
  [-70.2, -13.2, -0.7],
  [-79.4, 9.2, 2.9],
];

export function under(g: Geo, lights: Light[]) {
  hoop(g);
  for (const [k, x, z, ry] of GYM) g.at(x, 0, z, ry, () => MACHINES[k](g));
  for (const [x, z, ry] of UNDER_BENCHES) g.at(x, 0, z, ry, () => bench(g));
  DECKS.forEach(([x, z, ry], i) => g.at(x, 0, z, ry, () => deck(g, i)));
  JANGGI.forEach(([x, z, ry], i) => g.at(x, 0, z, ry, () => table(g, i)));
  for (const [x, z, a] of FLOODS) flood(g, lights, x, z, a);
  g.at(-89.4, 0, -13.6, -0.5, () => board(g, 'courtRule'));
  g.at(RUBBER[1][0] - 6.2, 0, -5.4, 0.7, () => board(g, 'gymGuide'));
  // 교각 밑동의 고리 등과 보호대
  for (const s of [-1, 1]) {
    const x = BRIDGE.x + s * 8.3,
      z = -20;
    g.use('conc', rgb(0x8b867c));
    g.cyl(1.9, 1.8, 0.42, x, 0, z, 32, { seg: 0.4 });
    g.use('metal', DARK);
    g.cyl(1.56, 1.56, 0.1, x, 3.0, z, 32);
    g.glow(GLOW.orange, 4, rgb(0xffb468), () => g.cyl(1.53, 1.53, 0.025, x, 3.1, z, 32));
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785,
        c = Math.cos(a),
        q = Math.sin(a);
      g.use('metal', DARK);
      g.at(
        x + c * 2.7,
        0.14,
        z + q * 2.7,
        -a - 1.571,
        () => {
          g.rbox(0.3, 0.16, 0.2, 0, 0, 0, 0.03);
          g.box(0.36, 0.14, 0.03, 0, -0.07, 0.12);
          g.glow(GLOW.orange, 9, rgb(0xffb468), () => g.box(0.24, 0.012, 0.14, 0, 0.165, 0));
        },
        0.3,
      );
      lights.push({
        basis: 'orange',
        pos: v3(x + c * 2.7, 0.34, z + q * 2.7),
        dir: v3(-c * 0.2, 1, -q * 0.2).normalize(),
        power: 95,
        n: 7,
        range: 13.5,
        fade: true,
      });
    }
  }
  seatWall(
    g,
    lights,
    [
      [-104.4, -14.6],
      [-101, -15.1],
      [-97.6, -15.2],
      [-94, -15.1],
      [-90.8, -14.6],
    ],
    1,
  );
  // 공 하나, 물병, 벗어 둔 겉옷
  g.use('paint', rgb(0xb0572a));
  g.grid(18, 10, (u, v) => {
    const a = u * 6.283,
      b = v * Math.PI,
      n = v3(Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a));
    return [v3(-93.2, 0.12, -8.8).addScaledVector(n, 0.12), n, 0, 0];
  });
  g.use('paint', rgb(0x1a1412));
  for (const rx of [0, 1.57])
    g.at(
      -93.2,
      0.12,
      -8.8,
      0.6,
      () =>
        g.tube(
          Array.from({ length: 21 }, (_, i) => v3(Math.cos(i * 0.31416) * 0.1205, 0, Math.sin(i * 0.31416) * 0.1205)),
          0.0025,
          4,
        ),
      rx,
      0.3,
    );
  g.signCyl('can1', 0.034, 0.034, 0.2, -88.0, 0.47, -9.1, 12, 1);
}
/** 6m 조명 기둥 */
function flood(g: Geo, lights: Light[], x: number, z: number, a: number) {
  const H = 6;
  g.at(x, 0, z, a, () => {
    g.use('metal', DARK);
    g.cyl(0.09, 0.06, H, 0, 0, 0, 14, { seg: 1 }, false);
    g.cyl(0.14, 0.13, 0.45, 0, 0, 0, 14);
    g.box(0.4, 0.03, 0.4, 0, 0.015, 0, {}, 'b');
    g.box(1.0, 0.06, 0.06, 0, H, 0.05);
    for (const s of [-0.32, 0.32])
      g.at(
        s,
        H + 0.08,
        0.16,
        0,
        () => {
          g.use('metal', DARK);
          g.rbox(0.4, 0.07, 0.3, 0, 0, 0, 0.03);
          g.glow(GLOW.park, 7, rgb(0xffe6bc), () => g.box(0.34, 0.012, 0.24, 0, -0.008, 0, {}, 't'));
        },
        0.42,
      );
  });
  const d = v3(Math.sin(a) * 0.62, -1, Math.cos(a) * 0.62).normalize();
  lights.push({ basis: 'park', pos: v3(x + Math.sin(a) * 0.3, H - 0.02, z + Math.cos(a) * 0.3), dir: d, power: 15, n: 1.5, range: 32 });
}
function board(g: Geo, art: string) {
  g.use('metal', DARK);
  for (const s of [-0.38, 0.38]) g.box(0.05, 1.7, 0.05, s, 0.85, 0, { seg: 0.6 });
  g.box(0.74, 0.98, 0.04, 0, 1.2, 0, { seg: 0.4 });
  g.sign(art, 0.69, 0.92, 0, 1.2, 0.022);
}
function hoop(g: Geo) {
  g.at(COURT.x, 0, COURT.z, 0, () => {
    // 기둥과 팔, 충격 완화 덮개
    g.use('paint', rgb(0x22556a));
    g.rbox(0.22, 3.0, 0.22, 0, 0, -1.0, 0.03, { seg: 0.6 });
    g.strut(v3(0, 2.86, -1.0), v3(0, 3.5, 1.0), 0.14, 0.14, 0.12, 0.12, v3(1, 0, 0), { seg: 0.6 });
    g.strut(v3(0, 2.2, -0.95), v3(0, 3.18, 0.5), 0.07, 0.07);
    g.use('cloth', rgb(0x1f4a5e));
    g.rbox(0.42, 1.7, 0.42, 0, 0.12, -1.0, 0.08, { seg: 0.3 }, 0.05);
    g.use('metal', GALV);
    g.box(0.7, 0.03, 0.7, 0, 0.015, -1.0);
    // 백보드 1.8 x 1.05
    const z = 1.2,
      y = 3.42;
    g.use('paint', rgb(0xd9dcd8));
    g.box(1.8, 1.05, 0.035, 0, y, z, { seg: 0.35 });
    g.use('metal', DARK);
    for (const s of [-1, 1]) {
      g.box(0.05, 1.12, 0.06, s * 0.91, y, z);
      g.box(1.8, 0.05, 0.06, 0, y + s * 0.535, z);
      g.strut(v3(s * 0.12, 3.46, 0.96), v3(s * 0.6, 3.72, z - 0.03), 0.04, 0.04);
      g.strut(v3(s * 0.12, 3.42, 0.96), v3(s * 0.6, 3.1, z - 0.03), 0.04, 0.04);
    }
    g.use('paint', rgb(0xa8321e));
    const zz = z + 0.019;
    for (const s of [-1, 1]) {
      g.box(0.05, 0.45, 0.002, s * 0.27, 3.27, zz);
      g.box(0.59, 0.05, 0.002, 0, 3.27 + s * 0.2, zz);
    }
    // 림과 그물
    g.use('paint', rgb(0xc24a1c));
    const R = 0.23,
      cz = 1.575,
      ry = 3.05;
    g.tube(
      Array.from({ length: 33 }, (_, i) => v3(Math.cos(i * 0.19635) * R, ry, cz + Math.sin(i * 0.19635) * R)),
      0.0105,
      8,
    );
    g.box(0.2, 0.1, 0.13, 0, ry - 0.02, z + 0.08);
    g.box(0.12, 0.015, 0.06, 0, ry, cz - R - 0.02);
    g.use('cloth', rgb(0xc9c6bb));
    const N = 12,
      L = 0.42,
      P = (i: number, v: number): P3 => {
        const a = (i / N) * 6.283,
          q = R * (1 - 0.42 * Math.sin(Math.min(1, v * 1.15) * 1.5708) + (v > 0.85 ? (v - 0.85) * 0.5 : 0));
        return v3(Math.cos(a) * q, ry - 0.01 - L * v, cz + Math.sin(a) * q);
      };
    for (let i = 0; i < N; i++)
      for (const s of [-1, 1])
        g.tube(
          Array.from({ length: 7 }, (_, k) => P(i + (s * k) / 2 + 0.0, k / 6)),
          0.0032,
          4,
        );
  });
}
/** 운동기구 다섯: 허리 돌리기, 공중 걷기, 당겨 내리기, 노 젓기, 철봉 */
const base = (g: Geo, x: number, z: number) => {
  g.use('metal', GALV);
  g.cyl(0.15, 0.15, 0.015, x, 0, z, 20);
  for (let i = 0; i < 4; i++) g.cyl(0.014, 0.014, 0.03, x + Math.cos(i * 1.571) * 0.115, 0, z + Math.sin(i * 1.571) * 0.115, 6);
};
const post = (g: Geo, x: number, z: number, h: number, c = GREY, r = 0.055) => {
  base(g, x, z);
  g.use('paint', c);
  g.cyl(r, r, h, x, 0, z, 16, { seg: 0.4 }, false);
  g.cyl(r, r * 0.4, 0.05, x, h, z, 16);
};
const pipe = (g: Geo, p: number[][], r: number, c = YEL) => {
  g.use('paint', c);
  g.tube(
    p.map(([x, y, z]) => v3(x, y, z)),
    r,
    10,
  );
};
const grip = (g: Geo, a: number[], b: number[]) => {
  g.use('cloth', rgb(0x18181a));
  g.tube([v3(a[0], a[1], a[2]), v3(b[0], b[1], b[2])], 0.021, 10);
};
const seat = (g: Geo, x: number, y: number, z: number, back: boolean, ry = 0) =>
  g.at(x, y, z, ry, () => {
    g.use('paint', BLUE);
    g.rbox(0.4, 0.05, 0.38, 0, 0, 0, 0.08, {}, 0.02);
    if (back) g.at(0, 0.32, -0.23, 0, () => g.at(0, -0.2, 0, 0, () => g.rbox(0.4, 0.42, 0.045, 0, 0, 0, 0.02, {}, 0.015), -0.18));
  });
const MACHINES: ((g: Geo) => void)[] = [
  (g) => {
    post(g, 0, 0, 1.35, GREY, 0.065);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      g.at(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, -a, () => {
        base(g, 0, 0);
        g.use('paint', GREY);
        g.cyl(0.05, 0.05, 0.16, 0, 0, 0, 14, {}, false);
        g.use('paint', BLUE);
        g.cyl(0.19, 0.19, 0.03, 0, 0.16, 0, 28);
        g.use('cloth', rgb(0x1c1d1f));
        g.cyl(0.165, 0.165, 0.004, 0, 0.19, 0, 28);
      });
      const c = [Math.cos(a), Math.sin(a)],
        s = [-Math.sin(a), Math.cos(a)];
      pipe(
        g,
        [
          [c[0] * 0.05, 1.22, c[1] * 0.05],
          [c[0] * 0.3, 1.24, c[1] * 0.3],
        ],
        0.022,
      );
      pipe(
        g,
        [
          [c[0] * 0.3 - s[0] * 0.24, 1.24, c[1] * 0.3 - s[1] * 0.24],
          [c[0] * 0.3 + s[0] * 0.24, 1.24, c[1] * 0.3 + s[1] * 0.24],
        ],
        0.018,
      );
      for (const q of [-1, 1])
        grip(
          g,
          [c[0] * 0.3 + s[0] * q * 0.24, 1.24, c[1] * 0.3 + s[1] * q * 0.24],
          [c[0] * 0.3 + s[0] * q * 0.12, 1.24, c[1] * 0.3 + s[1] * q * 0.12],
        );
    }
  },
  (g) => {
    for (const s of [-1, 1]) {
      post(g, s * 0.62, 0, 1.18);
      pipe(
        g,
        [
          [s * 0.62, 1.1, 0],
          [s * 0.62, 1.32, 0.22],
          [s * 0.4, 1.34, 0.34],
          [s * 0.1, 1.34, 0.34],
        ],
        0.02,
      );
    }
    pipe(
      g,
      [
        [-0.62, 1.08, 0],
        [0.62, 1.08, 0],
      ],
      0.03,
      GREY,
    );
    pipe(
      g,
      [
        [-0.1, 1.34, 0.34],
        [0.1, 1.34, 0.34],
      ],
      0.02,
    );
    grip(g, [-0.36, 1.34, 0.34], [-0.14, 1.34, 0.34]);
    grip(g, [0.36, 1.34, 0.34], [0.14, 1.34, 0.34]);
    [
      [-0.2, 0.32],
      [0.2, -0.22],
    ].forEach(([x, a]) => {
      const y = 1.08 - Math.cos(a) * 0.88,
        z = Math.sin(a) * 0.88;
      pipe(
        g,
        [
          [x, 1.08, 0],
          [x, y + 0.04, z],
        ],
        0.024,
      );
      g.use('paint', BLUE);
      g.rbox(0.15, 0.03, 0.36, x, y, z, 0.03, {}, 0.01);
      g.use('cloth', rgb(0x1c1d1f));
      g.box(0.12, 0.004, 0.32, x, y + 0.032, z);
      g.use('metal', GALV);
      g.at(x, 1.08, 0, 0, () => g.cyl(0.045, 0.045, 0.08, 0, -0.04, 0, 14), 0, 1.571);
    });
  },
  (g) => {
    post(g, 0, -0.35, 2.0, GREY, 0.065);
    pipe(
      g,
      [
        [0, 1.92, -0.35],
        [0, 2.02, 0.1],
        [0, 1.96, 0.42],
      ],
      0.03,
    );
    pipe(
      g,
      [
        [-0.42, 1.5, 0.3],
        [-0.42, 1.78, 0.34],
        [-0.2, 1.94, 0.42],
        [0.2, 1.94, 0.42],
        [0.42, 1.78, 0.34],
        [0.42, 1.5, 0.3],
      ],
      0.02,
    );
    for (const s of [-1, 1]) grip(g, [s * 0.42, 1.5, 0.3], [s * 0.42, 1.66, 0.32]);
    pipe(
      g,
      [
        [0, 0.5, -0.35],
        [0, 0.5, 0.2],
      ],
      0.035,
      GREY,
    );
    base(g, 0, 0.2);
    pipe(
      g,
      [
        [0, 0, 0.2],
        [0, 0.5, 0.2],
      ],
      0.04,
      GREY,
    );
    seat(g, 0, 0.52, 0.16, true);
    pipe(
      g,
      [
        [-0.2, 0.2, 0.5],
        [0.2, 0.2, 0.5],
      ],
      0.018,
    );
    pipe(
      g,
      [
        [0, 0.32, 0.2],
        [0, 0.2, 0.5],
      ],
      0.018,
    );
  },
  (g) => {
    post(g, 0, 0.5, 0.6, GREY, 0.06);
    pipe(
      g,
      [
        [0, 0.32, 0.5],
        [0, 0.3, -0.7],
      ],
      0.045,
      GREY,
    );
    base(g, 0, -0.7);
    pipe(
      g,
      [
        [0, 0, -0.7],
        [0, 0.32, -0.7],
      ],
      0.045,
      GREY,
    );
    seat(g, 0, 0.36, -0.45, false);
    for (const s of [-1, 1]) {
      pipe(
        g,
        [
          [s * 0.06, 0.5, 0.5],
          [s * 0.34, 0.72, 0.28],
          [s * 0.42, 0.98, -0.04],
          [s * 0.28, 1.02, -0.12],
        ],
        0.02,
      );
      grip(g, [s * 0.4, 0.99, -0.06], [s * 0.28, 1.02, -0.12]);
      pipe(
        g,
        [
          [s * 0.04, 0.24, 0.5],
          [s * 0.24, 0.24, 0.52],
        ],
        0.016,
      );
      g.use('paint', BLUE);
      g.at(s * 0.2, 0.26, 0.5, 0, () => g.rbox(0.12, 0.02, 0.26, 0, 0, 0, 0.02), 0.7);
    }
  },
  (g) => {
    const X = [-1.5, 0, 1.5],
      H = [2.3, 1.95, 1.55];
    X.forEach((x, i) => post(g, x, 0, i === 2 ? 1.95 : 2.36, i ? GREEN : GREEN, 0.05));
    for (let i = 0; i < 2; i++) {
      g.use('inox', rgb(0xa8acae));
      g.tube([v3(X[i], H[i], 0), v3(X[i + 1], H[i], 0)], 0.017, 10);
      for (const q of [0, 1]) {
        g.use('metal', GALV);
        g.at(X[i + q], H[i], 0, 0, () => g.cyl(0.062, 0.062, 0.07, 0, -0.035, 0, 14));
      }
    }
  },
];
/** 평상: 굵은 다리 위에 널을 깐 낮은 마루 */
function deck(g: Geo, k: number) {
  const r = rng(50 + k),
    W = 2.6,
    D = 1.9;
  for (let i = 0; i < 15; i++) {
    const c = 0.8 + r() * 0.4;
    g.use('wood', [0.2 * c, 0.115 * c, 0.062 * c]);
    g.box(0.166, 0.035, D, -W / 2 + (i + 0.5) * (W / 15), 0.42, 0, { seg: 0.35 });
  }
  g.use('wood', rgb(0x6a4a33));
  for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) g.box(W + 0.04, 0.1, 0.07, 0, 0.352, z, { seg: 0.4 });
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) g.box(0.07, 0.1, D - 0.1, x, 0.352, 0, { seg: 0.4 });
  for (const x of [-1.12, 0, 1.12])
    for (const z of [-0.78, 0.78]) {
      g.use('wood', rgb(0x5e412d));
      g.box(0.11, 0.3, 0.11, x, 0.17, z, { seg: 0.2 });
      g.use('conc', rgb(0x77736c));
      g.box(0.2, 0.04, 0.2, x, 0.02, z);
    }
  if (k === 0) {
    // 두고 간 돗자리와 보온병, 귤 봉지
    g.use('cloth', rgb(0x5a7d88));
    g.grid(16, 12, (u, v) => [
      v3(-0.95 + u * 1.5, 0.441 + 0.004 * Math.sin(u * 17) * Math.sin(v * 13), 0.7 - v * 1.3),
      v3(0, 1, 0),
      u * 1.5,
      v * 1.3,
    ]);
    g.use('cloth', rgb(0xb8b09a));
    for (const z of [-0.45, 0, 0.45]) g.box(1.5, 0.002, 0.03, -0.2, 0.446, z);
    g.use('inox', rgb(0x8a3d30));
    g.cyl(0.042, 0.042, 0.2, 0.25, 0.445, 0.2, 16);
    g.use('inox', GALV);
    g.cyl(0.038, 0.034, 0.05, 0.25, 0.645, 0.2, 16);
    g.use('paint', rgb(0xc8762a));
    for (const [x, z] of [
      [-0.05, 0.3],
      [0.03, 0.22],
      [-0.02, 0.16],
      [0.09, 0.32],
    ])
      g.grid(12, 7, (u, v) => {
        const a = u * 6.283,
          b = v * Math.PI,
          n = v3(Math.sin(b) * Math.cos(a), -Math.cos(b) * 0.8, Math.sin(b) * Math.sin(a));
        return [v3(x, 0.476, z).addScaledVector(n, 0.034), n.clone(), 0, 0];
      });
  } else {
    g.use('paint', rgb(0x2a2a2c));
    for (const s of [-1, 1])
      g.at(0.5 + s * 0.09, 0.0, 1.16, s * 0.12, () => {
        g.rbox(0.095, 0.03, 0.27, 0, 0, 0, 0.045, {}, 0.01);
        g.grid(8, 3, (u, v) => [
          v3((u - 0.5) * 0.1, 0.03 + 0.04 * Math.sin(u * Math.PI), 0.04 + v * 0.08),
          v3((u - 0.5) * 2, 1, 0).normalize(),
          0,
          0,
        ]);
      });
  }
}
/** 장기판을 새긴 돌 탁자와 둥근 돌 의자 */
function table(g: Geo, k: number) {
  const r = rng(80 + k);
  g.use('conc', rgb(0x9a958b));
  g.rbox(0.82, 0.09, 0.82, 0, 0.63, 0, 0.05, { seg: 0.2 }, 0.015);
  g.cyl(0.2, 0.16, 0.63, 0, 0, 0, 20, { seg: 0.2 }, false);
  g.cyl(0.34, 0.3, 0.06, 0, 0, 0, 24);
  g.at(0, 0.7215, 0, 0, () => g.sign('janggi', 0.5, 0.55, 0, 0, 0), -Math.PI / 2);
  for (const a of k ? [0, 1.571, 3.1416, 4.712] : [0.05, 3.1]) {
    g.use('conc', rgb(0x8f8a80));
    g.cyl(0.17, 0.2, 0.36, Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82, 22, { seg: 0.2 });
    g.cyl(0.2, 0.185, 0.04, Math.cos(a) * 0.82, 0.36, Math.sin(a) * 0.82, 22);
  }
  if (k === 0)
    for (let i = 0; i < 17; i++) {
      const x = -0.21 + Math.floor(r() * 9) * 0.0525,
        z = -0.23 + Math.floor(r() * 10) * 0.0511,
        big = r() < 0.25;
      g.use('wood', rgb(0xd8b67c));
      g.cyl(big ? 0.022 : 0.016, big ? 0.02 : 0.0145, 0.011, x, 0.723, z, 8);
      g.use('paint', i % 2 ? rgb(0x9a2a1c) : rgb(0x1f5a3a));
      g.box(0.014, 0.001, 0.003, x, 0.7345, z);
      g.box(0.003, 0.001, 0.014, x, 0.7345, z);
    }
}
