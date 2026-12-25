/**
 * 편의점 안. 편의점 로컬 좌표를 쓴다. 상호와 상품은 지어낸 것이다.
 *  room: 밖에서도 보이는 모양(진열대, 냉장고, 계산대와 그 위의 물건, 천장, 의자)
 *  detail: 매장 안이나 문 앞에서만 그리는 세부(값표, 손잡이와 경첩, 천장 설비)
 */
import { clerk, tag } from './clerk';
import { GLOW, Geo, rgb, v3 } from './geo';
import { BACK_Y, FRIDGE_Y, RAMEN_Y, ROW_Y, SHELVES, bag, card, disc, lathe, tags } from './goods';
import { SHOP as S } from './layout';

const DARK = rgb(0x2c2f34),
  GALV = rgb(0x9a9ea2),
  WHITE = rgb(0xe6e4dc),
  WARM = rgb(0xffe9c8),
  WALL = rgb(0xd9d5c9),
  OAK = rgb(0x9a7a58),
  F = S.floor,
  FZ = -3.32,
  RX = (S.rows.x0 + S.rows.x1) / 2,
  RW = S.rows.x1 - S.rows.x0,
  CX = (S.counter.x0 + S.counter.x1) / 2,
  TOP = F + 0.99;

export function room(g: Geo, W: number, D: number) {
  const w = W * 2,
    d = D * 2,
    H = S.ceil;
  g.use('tile', rgb(0xb8b4aa));
  g.box(w - 0.3, 0.02, d - 0.2, 0, F - 0.01, 0, { seg: 0.32 }, 'b'); // 줄눈은 재질에서 긋는다
  // 안쪽 벽: 도장한 판. 강 쪽은 창 둘레만
  const R = S.river,
    X0 = S.x0,
    wall = (z0: number, z1: number, y0: number, y1: number) =>
      g.quad(v3(X0, y0, z1), v3(X0, y0, z0), v3(X0, y1, z0), v3(X0, y1, z1), { seg: 0.24 });
  g.use('paint', WALL);
  wall(S.z0, R.z0, F, H);
  wall(R.z1, S.z1, F, H);
  wall(R.z0, R.z1, F, R.y0);
  wall(R.z0, R.z1, R.y1, H);
  g.quad(v3(S.x1, F, S.z0), v3(S.x1, F, S.z1), v3(S.x1, H, S.z1), v3(S.x1, H, S.z0), { seg: 0.24 });
  g.quad(v3(S.x0, F, S.z0), v3(S.x1, F, S.z0), v3(S.x1, H, S.z0), v3(S.x0, H, S.z0), { seg: 0.3 });
  // 천장: 등판과 등, 이음
  g.glow(GLOW.store, 1.9, WARM, () => {
    for (const z of [-2.1, 0, 2.1]) for (let i = 0; i < 5; i++) g.box(1.32, 0.03, 0.22, -2.96 + i * 1.48, 2.955, z);
  });
  g.use('metal', rgb(0xb8b8b4));
  for (let x = -4; x < 4.3; x += 0.6) g.box(0.012, 0.012, d - 0.3, x, 2.965, 0);
  for (const x of [-1.9, 2.4]) {
    g.box(0.75, 0.03, 0.75, x, 2.955, 1.05);
    g.use('metal', DARK);
    for (let i = 0; i < 5; i++) g.box(0.5, 0.012, 0.012, x, 2.935, 0.85 + i * 0.1);
    g.use('metal', rgb(0xb8b8b4));
  }
  shelves(g);
  fridge(g);
  ramen(g);
  rows(g);
  counter(g);
  onCounter(g);
  microwave(g);
  // 창가 바 테이블과 의자. 강 쪽 창 아래에도 하나 둔다
  const leg = (x: number, z: number) => {
    g.use('metal', DARK);
    g.box(0.045, 0.96, 0.045, x, F + 0.48, z, {}, 'b');
  };
  g.use('wood', rgb(0xa88860));
  g.box(S.bar.x1 - S.bar.x0, 0.045, 0.42, (S.bar.x0 + S.bar.x1) / 2, F + 1.0, D - 0.5, { seg: 0.3 });
  g.box(0.42, 0.045, S.riverBar.z1 - S.riverBar.z0, S.x0 + 0.23, F + 1.0, (S.riverBar.z0 + S.riverBar.z1) / 2, { seg: 0.3 });
  for (const x of [-4.0, -2.5, -1.05]) leg(x, D - 0.36);
  for (const z of [-0.28, 1.0, 2.28]) leg(S.x0 + 0.07, z);
  for (const [x, z] of S.stools) stool(g, x, z);
  lathe(
    g,
    'cup2',
    [
      [0.036, 0],
      [0.041, 0.003],
      [0.053, 0.105],
    ],
    -3.1,
    F + 1.0225,
    D - 0.5,
    14,
    1.9,
  );
  lathe(
    g,
    'can4',
    [
      [0.026, 0],
      [0.031, 0.01],
      [0.031, 0.15],
      [0.013, 0.2],
    ],
    -2.35,
    F + 1.0225,
    D - 0.45,
    12,
    1.9,
  );
}
function stool(g: Geo, x: number, z: number) {
  g.use('metal', DARK);
  g.cyl(0.19, 0.17, 0.018, x, F, z, 22);
  g.cyl(0.03, 0.022, 0.05, x, F + 0.018, z, 12, {}, false);
  g.cyl(0.022, 0.022, 0.64, x, F + 0.06, z, 10, {}, false);
  g.tube(
    Array.from({ length: 19 }, (_, i) => v3(x + Math.cos((i / 18) * 6.283) * 0.13, F + 0.27, z + Math.sin((i / 18) * 6.283) * 0.13)),
    0.009,
    6,
  );
  for (const a of [0.4, 2.5, 4.6]) g.strut(v3(x, F + 0.27, z), v3(x + Math.cos(a) * 0.13, F + 0.27, z + Math.sin(a) * 0.13), 0.012, 0.012);
  const P = [
    [0.15, 0],
    [0.172, 0.006],
    [0.18, 0.022],
    [0.178, 0.042],
    [0.165, 0.056],
    [0.13, 0.062],
    [0, 0.06],
  ];
  g.use('paint', rgb(0xb8482e));
  g.grid(24, P.length - 1, (u, v) => {
    const j = Math.round(v * (P.length - 1)),
      a = -u * 6.28319,
      [r, h] = P[j],
      p = P[Math.max(0, j - 1)],
      q = P[Math.min(P.length - 1, j + 1)];
    return [
      v3(x + Math.cos(a) * r, F + 0.7 + h, z + Math.sin(a) * r),
      v3(Math.cos(a) * (q[1] - p[1]), p[0] - q[0], Math.sin(a) * (q[1] - p[1])),
      u,
      v * 0.2,
    ];
  });
}
/** 선반 널과 값표 띠 */
function shelves(g: Geo) {
  for (const s of SHELVES)
    if (!s.back)
      g.at(s.at[0], 0, s.at[1], s.at[2], () => {
        const w = s.x1 - s.x0,
          x = (s.x0 + s.x1) / 2;
        g.use('paint', WHITE);
        for (const y of s.hs) g.box(w, 0.025, s.dep, x, F + y, s.z + (s.dir * s.dep) / 2, { seg: 0.7 });
        g.use('paint', rgb(0xe8d48a));
        for (const y of s.hs) g.box(w, 0.035, 0.008, x, F + y - 0.005, s.z + s.dir * (s.dep + 0.004));
      });
}
const DOORS = 5,
  DW = (S.fridge.x1 - S.fridge.x0) / DOORS;
function fridge(g: Geo) {
  const x = (S.fridge.x0 + S.fridge.x1) / 2,
    w = S.fridge.x1 - S.fridge.x0 + 0.05,
    zf = FZ + 0.72;
  g.use('metal', DARK);
  g.box(w, 0.36, 0.72, x, 2.42, FZ + 0.36, { seg: 0.7 });
  g.box(w, 0.16, 0.72, x, F + 0.08, FZ + 0.36, { seg: 0.7 });
  g.sign('headDrink', 3.6, 0.27, x, 2.42, zf + 0.005, 0.85);
  g.use('paint', rgb(0xe8eef0));
  g.box(w - 0.05, 2.0, 0.03, x, 1.3, FZ + 0.03, { seg: 0.4 });
  for (const e of [S.fridge.x0, S.fridge.x1]) g.box(0.03, 2.0, 0.66, e, 1.3, FZ + 0.35, { seg: 0.5 });
  for (let i = 0; i <= DOORS; i++) {
    const q = S.fridge.x0 + i * DW;
    g.use('metal', DARK);
    g.box(0.05, 2.0, 0.05, q, 1.3, zf - 0.02);
    g.glow(GLOW.store, 1.5, rgb(0xeaf4ff), () => g.box(0.008, 1.8, 0.02, q + (i < DOORS ? 0.029 : -0.029), 1.3, FZ + 0.655));
  }
  for (let i = 0; i < DOORS; i++) {
    // 문: 얇은 테와 긴 손잡이
    const a = S.fridge.x0 + i * DW + 0.012,
      b = a + DW - 0.024,
      z = zf + 0.03;
    g.use('metal', rgb(0x3a3e43));
    for (const q of [a + 0.018, b - 0.018]) g.box(0.036, 1.94, 0.03, q, 1.3, z);
    for (const y of [0.36, 2.24]) g.box(b - a, 0.05, 0.03, (a + b) / 2, y, z);
    g.use('inox', GALV);
    g.box(0.022, 0.62, 0.018, a + 0.045, 1.32, z + 0.052);
    g.use('glass', [1, 1, 1]);
    g.quad(v3(a + 0.03, 0.38, z), v3(b - 0.03, 0.38, z), v3(b - 0.03, 2.22, z), v3(a + 0.03, 2.22, z));
  }
}
function ramen(g: Geo) {
  g.use('paint', rgb(0xd9cdb8));
  g.box(3.1, 2.3, 0.05, 1.75, 1.33, FZ + 0.03, { seg: 0.4 });
  for (const x of [S.ramen.x0, S.ramen.x1]) g.box(0.05, 2.35, 0.36, x, 1.35, FZ + 0.18, { seg: 0.5 });
  g.use('paint', rgb(0x8a2f1e));
  g.box(3.19, 0.36, 0.1, 1.75, 2.62, FZ + 0.05, { seg: 0.6 });
  g.sign('headRamen', 2.0, 0.28, 1.75, 2.62, FZ + 0.105, 0.7);
}
function rows(g: Geo) {
  for (const z of S.rows.z) {
    g.use('paint', WHITE);
    g.box(RW, S.rows.h, 0.05, RX, F + S.rows.h / 2, z, { seg: 0.35 });
    g.box(RW, 0.14, S.rows.d, RX, F + 0.07, z, { seg: 0.6 });
    for (const x of [S.rows.x0, S.rows.x1]) g.box(0.03, S.rows.h, 0.7, x, F + S.rows.h / 2, z, { seg: 0.35 });
    // 머리 간판: 두 기둥에 걸고 앞뒤에서 모두 읽힌다
    g.use('metal', GALV);
    for (const s of [-0.6, 0.6]) g.cyl(0.01, 0.01, 0.3, RX + s, F + S.rows.h, z, 8, {}, false);
    g.use('paint', rgb(0xc98a26));
    g.box(1.54, 0.25, 0.02, RX, F + 1.62, z);
    for (const s of [0, Math.PI]) g.at(RX, 0, z, s, () => g.sign('headSnack', 1.5, 0.22, 0, F + 1.62, 0.012, 0.2));
  }
}
function counter(g: Geo) {
  const { x0, x1, z0, z1 } = S.counter,
    w = x1 - x0,
    d = z1 - z0,
    cz = (z0 + z1) / 2;
  g.use('wood', OAK);
  g.box(w - 0.08, 0.95, d - 0.06, CX, F + 0.475, cz, { seg: 0.35 });
  g.box(S.x1 - x1 + 0.04, 0.95, 0.44, (x1 + S.x1) / 2, F + 0.475, z0 + 0.25, { seg: 0.35 });
  g.use('paint', rgb(0x2f3438));
  g.box(w, 0.04, d, CX, F + 0.97, cz, { seg: 0.3 });
  g.box(S.x1 - x1, 0.04, 0.5, (x1 + S.x1) / 2, F + 0.97, z0 + 0.25, { seg: 0.3 });
  g.use('paint', rgb(0x1f5f68));
  g.box(0.012, 0.16, d - 0.06, x0 + 0.032, F + 0.85, cz, { seg: 0.5 });
  g.use('metal', DARK);
  g.box(0.02, 0.1, d - 0.06, x0 + 0.034, F + 0.05, cz);
  // 점원 쪽으로 드나드는 낮은 문
  g.use('wood', OAK);
  g.box(S.x1 - x1 - 0.06, 0.62, 0.03, (x1 + S.x1) / 2, F + 0.62, S.gateZ, { seg: 0.35 });
  g.use('metal', DARK);
  g.box(S.x1 - x1, 0.03, 0.05, (x1 + S.x1) / 2, F + 0.945, S.gateZ);
  // 금전 출납기: 점원 쪽 화면과 손님 쪽 화면
  g.use('paint', rgb(0x1e2023));
  g.at(2.62, TOP, 0.42, 0, () => {
    g.rbox(0.22, 0.018, 0.26, 0, 0, 0, 0.03, {}, 0.006);
    g.cyl(0.024, 0.02, 0.2, 0, 0.015, 0, 12);
    g.at(
      0,
      0.32,
      0,
      Math.PI / 2 - 0.06,
      () => {
        g.box(0.42, 0.29, 0.03, 0, 0, 0);
        g.glow(GLOW.store, 0.55, rgb(0xa8d0ff), () => g.box(0.38, 0.25, 0.004, 0, 0, 0.016));
      },
      -0.12,
    );
  });
  // 온장고
  g.at(2.5, 0, 1.6, 0, () => {
    g.use('metal', GALV);
    g.box(0.44, 0.05, 0.6, 0, TOP + 0.025, 0);
    g.box(0.44, 0.04, 0.6, 0, TOP + 0.43, 0);
    for (const a of [-0.2, 0.2]) for (const b of [-0.28, 0.28]) g.box(0.018, 0.36, 0.018, a, TOP + 0.23, b);
    g.glow(GLOW.store, 1.2, rgb(0xffb35a), () => g.box(0.36, 0.012, 0.5, 0, TOP + 0.404, 0));
    g.use('glass', [1, 1, 1]);
    g.quad(v3(-0.205, TOP + 0.05, -0.28), v3(-0.205, TOP + 0.05, 0.28), v3(-0.205, TOP + 0.41, 0.28), v3(-0.205, TOP + 0.41, -0.28));
    for (const s of [-1, 1])
      g.quad(v3(-0.2, TOP + 0.05, s * 0.29), v3(0.2, TOP + 0.05, s * 0.29), v3(0.2, TOP + 0.41, s * 0.29), v3(-0.2, TOP + 0.41, s * 0.29));
  });
  // 뒤쪽 선반의 등판
  g.at(S.x1 - 0.01, 0, 1.55, -Math.PI / 2, () => {
    g.use('wood', OAK);
    g.box(3.0, 2.1, 0.02, 0, F + 1.05, 0.005, { seg: 0.4 });
  });
  void BACK_Y;
}
/** 전자레인지와 온수기, 벽 안내, 시계. 컵라면 벽 옆이다 */
function microwave(g: Geo) {
  const z = (S.micro.z0 + S.micro.z1) / 2;
  g.at(S.x1 - 0.01, 0, z, -Math.PI / 2, () => {
    g.use('wood', OAK);
    g.box(1.35, 0.9, 0.5, 0, F + 0.45, 0.25, { seg: 0.3 });
    g.use('paint', rgb(0xe4e2da));
    g.box(1.4, 0.035, 0.54, 0, F + 0.92, 0.26, { seg: 0.3 });
    for (const x of [-0.42, 0.08]) {
      g.use('paint', rgb(0x2a2c30));
      g.box(0.46, 0.28, 0.36, x, F + 1.08, 0.22, { seg: 0.2 });
      g.use('metal', rgb(0x0c0d10));
      g.box(0.31, 0.21, 0.006, x - 0.05, F + 1.08, 0.403);
      g.use('inox', GALV);
      g.box(0.014, 0.19, 0.016, x + 0.125, F + 1.08, 0.418);
    }
    g.use('inox', GALV);
    g.cyl(0.11, 0.11, 0.34, 0.52, F + 0.94, 0.24, 24);
    g.cyl(0.112, 0.1, 0.03, 0.52, F + 1.28, 0.24, 24);
    g.sign('p3', 0.36, 0.5, -0.36, F + 1.75, 0.006);
    g.sign('notice', 0.42, 0.29, 0.2, F + 1.75, 0.006);
    g.at(
      0.02,
      F + 2.32,
      0.006,
      0,
      () => {
        g.use('paint', rgb(0x202226));
        g.cyl(0.14, 0.14, 0.03, 0, 0, 0, 32);
        g.use('paint', rgb(0xf0efe8));
        g.cyl(0.125, 0.125, 0.004, 0, 0.03, 0, 32);
        g.use('paint', rgb(0x101010));
        g.box(0.012, 0.004, 0.08, 0, 0.036, -0.035);
        g.box(0.09, 0.004, 0.008, 0.035, 0.036, 0);
        for (let i = 0; i < 12; i++) g.at(0, 0.034, 0, (i * Math.PI) / 6, () => g.box(0.005, 0.002, i % 3 ? 0.012 : 0.022, 0, 0, -0.108));
      },
      Math.PI / 2,
    );
  });
}

export function detail(g: Geo, _W: number, D: number) {
  tags(g);
  // 걸레받이와 벽 모서리
  g.use('paint', rgb(0x5a5d60));
  g.box(0.012, 0.08, S.z1 - S.z0, S.x0 + 0.006, F + 0.04, 0, { seg: 0.6 });
  g.box(0.012, 0.08, S.z1 - S.z0, S.x1 - 0.006, F + 0.04, 0, { seg: 0.6 });
  g.use('metal', rgb(0xb8b8b4));
  for (let z = -3.0; z < 3.3; z += 0.6) g.box(8.4, 0.008, 0.01, 0, 2.967, z);
  // 등 테두리, 물뿌리개, 감지기, 카메라, 비상구 표시
  g.use('metal', rgb(0xd8d8d2));
  for (const z of [-2.1, 0, 2.1])
    for (let i = 0; i < 5; i++) {
      const x = -2.96 + i * 1.48;
      for (const s of [-1, 1]) {
        g.box(1.36, 0.022, 0.014, x, 2.952, z + s * 0.118);
        g.box(0.014, 0.022, 0.236, x + s * 0.668, 2.952, z);
      }
    }
  for (const [x, z] of [
    [-3.2, 1.0],
    [-0.4, 1.05],
    [-0.4, -1.05],
    [-3.2, -1.05],
    [3.2, -1.05],
  ]) {
    g.use('inox', GALV);
    g.cyl(0.032, 0.036, 0.008, x, 2.958, z, 16);
    g.cyl(0.007, 0.007, 0.035, x, 2.925, z, 8);
    g.cyl(0.016, 0.016, 0.003, x, 2.922, z, 12);
  }
  g.use('paint', rgb(0xe8e6de));
  for (const [x, z] of [
    [0.9, 1.05],
    [-2.6, -1.0],
  ]) {
    g.cyl(0.045, 0.052, 0.03, x, 2.938, z, 20);
    g.cyl(0.02, 0.03, 0.012, x, 2.927, z, 14);
  }
  for (const [x, z] of [
    [1.7, 2.6],
    [-3.9, -2.2],
  ]) {
    g.use('paint', rgb(0xe8e6de));
    g.cyl(0.055, 0.06, 0.022, x, 2.945, z, 20);
    g.use('metal', rgb(0x0c0d10));
    g.at(x, 2.945, z, 0, () =>
      g.grid(18, 5, (u, v) => {
        const a = u * 6.28319,
          b = (v * Math.PI) / 2,
          n = v3(Math.cos(a) * Math.cos(b), -Math.sin(b), Math.sin(a) * Math.cos(b));
        return [n.clone().multiplyScalar(0.043), n, u, v];
      }),
    );
  }
  g.at((S.door.x0 + S.door.x1) / 2, 2.72, S.z1 - 0.14, Math.PI, () => {
    g.use('paint', rgb(0xe8e6de));
    g.box(0.46, 0.15, 0.05, 0, 0, 0);
    card(g, 'exit', 0.43, 0.12, 0, 0, 0.026, 0.9);
  });
  // 냉장고: 손잡이 받침, 경첩, 고무 테, 온도 표시, 문 안쪽 이슬 닦는 줄 대신 안내 띠
  for (let i = 0; i < DOORS; i++) {
    const a = S.fridge.x0 + i * DW + 0.012,
      b = a + DW - 0.024,
      z = FZ + 0.75;
    g.use('inox', GALV);
    for (const y of [1.06, 1.58]) g.box(0.016, 0.016, 0.045, a + 0.045, y, z + 0.03);
    g.use('metal', rgb(0x0f1012));
    for (const q of [a + 0.039, b - 0.039]) g.box(0.006, 1.84, 0.012, q, 1.3, z);
    g.use('metal', GALV);
    for (const y of [0.4, 2.2]) g.cyl(0.009, 0.009, 0.05, b - 0.012, y, z + 0.018, 8);
    card(g, 'open', 0.32, 0.075, (a + b) / 2, 1.86, z + 0.004);
  }
  for (const i of [0, 1, 2, 3, 4, 5])
    for (const y of FRIDGE_Y) {
      g.use('metal', GALV);
      g.box(0.01, 0.02, 0.36, S.fridge.x0 + i * DW * 0.98 + 0.05, F + y - 0.02, FZ + 0.42);
    }
  // 진열대: 선반 받침과 뒤판의 걸이 구멍
  g.use('metal', rgb(0x8d9194));
  for (const z of S.rows.z)
    for (const s of [-1, 1])
      for (const x of [S.rows.x0 + 0.03, RX, S.rows.x1 - 0.03]) {
        for (const y of ROW_Y.slice(1))
          g.quad(
            v3(x, F + y - 0.012, z + s * 0.03),
            v3(x, F + y - 0.012, z + s * 0.3),
            v3(x, F + y - 0.022, z + s * 0.3),
            v3(x, F + y - 0.07, z + s * 0.03),
          );
      }
  void RAMEN_Y;
  // 진열대 끝: 묶음 할인 바구니와 신문
  g.at(S.rows.x1 + 0.016, 0, S.rows.z[1], Math.PI / 2, () => {
    card(g, 'bread', 0.42, 0.21, 0, F + 1.22, 0.002);
    for (const y of [0.55, 0.9]) {
      g.use('metal', GALV);
      g.tube([v3(-0.24, F + y, 0), v3(-0.24, F + y - 0.02, 0.13), v3(0.24, F + y - 0.02, 0.13), v3(0.24, F + y, 0)], 0.004, 5);
      g.tube([v3(-0.24, F + y - 0.1, 0), v3(-0.24, F + y - 0.12, 0.11), v3(0.24, F + y - 0.12, 0.11), v3(0.24, F + y - 0.1, 0)], 0.003, 5);
      g.box(0.48, 0.003, 0.11, 0, F + y - 0.122, 0.055);
      for (let i = 0; i < 6; i++)
        g.at(
          -0.2 + i * 0.08,
          F + y - 0.12,
          0.05 + (i % 2) * 0.012,
          0.15 * Math.sin(i * 4),
          () => bag(g, `pack${(i * 5 + Math.round(y * 10)) % 12}`, 0.085, 0.13, 0.02, 6, 8, i),
          -0.12,
        );
    }
  });
  nearClerk(g);
  // 전자레인지의 조작판과 시계, 온수기 꼭지, 젓가락과 냅킨
  g.at(S.x1 - 0.01, 0, (S.micro.z0 + S.micro.z1) / 2, -Math.PI / 2, () => {
    for (const x of [-0.42, 0.08]) {
      card(g, 'micro', 0.075, 0.24, x + 0.182, F + 1.08, 0.4015, 0.22);
      g.use('paint', rgb(0x111214));
      for (const s of [-0.19, 0.19]) g.cyl(0.012, 0.012, 0.012, x + s, F + 0.9375, 0.34, 8);
    }
    g.use('paint', DARK);
    g.tube([v3(0.52, F + 1.04, 0.34), v3(0.52, F + 1.045, 0.4), v3(0.52, F + 1.0, 0.41)], 0.011, 8);
    g.box(0.03, 0.02, 0.03, 0.52, F + 1.075, 0.37);
    g.use('inox', GALV);
    g.box(0.16, 0.008, 0.1, 0.52, F + 0.943, 0.42);
    g.use('paint', rgb(0xf0ece0));
    g.cyl(0.035, 0.04, 0.1, -0.14, F + 0.9375, 0.44, 16);
    g.use('wood', rgb(0xc8a878));
    for (let i = 0; i < 12; i++)
      g.cyl(0.0032, 0.0032, 0.17, -0.14 + Math.cos(i * 2.4) * 0.022, F + 0.95, 0.44 + Math.sin(i * 2.4) * 0.022, 5);
  });
  // 창가 자리: 냅킨통, 다 먹은 그릇, 놓고 간 신문, 콘센트
  g.use('inox', GALV);
  g.box(0.1, 0.11, 0.09, -1.7, F + 1.0775, D - 0.45);
  g.use('paint', rgb(0xf4f2ea));
  g.box(0.075, 0.045, 0.004, -1.7, F + 1.085, D - 0.497);
  g.at(S.x0 + 0.25, F + 1.024, 0.62, 1.2, () => card(g, 'news', 0.2, 0.32, 0, 0, 0), -Math.PI / 2);
  lathe(
    g,
    'cup4',
    [
      [0.036, 0],
      [0.041, 0.003],
      [0.053, 0.105],
    ],
    S.x0 + 0.24,
    F + 1.0225,
    1.5,
    20,
    1.2,
  );
  disc(g, 'lid1', 0.05, S.x0 + 0.24, F + 1.131, 1.5, 20, 0.8);
  g.use('wood', rgb(0xc8a878));
  for (const s of [0, 0.012]) g.at(S.x0 + 0.24, F + 1.136, 1.5 + s, 0.4, () => g.box(0.2, 0.005, 0.005, 0, 0, 0));
}
/**
 * 계산대 위: 카드 단말기, 스캐너, 손님 화면, 껌과 사탕, 군고구마, 커피 기계.
 * 문밖에서도 보이므로 한 벌로 늘 그린다. 멀어서 한 픽셀이 안 되는 조각은 batch.ts가 뺀다
 */
function onCounter(g: Geo) {
  const x0 = S.counter.x0;
  g.at(
    2.62,
    TOP + 0.32,
    0.42,
    Math.PI / 2 - 0.06,
    () =>
      g.at(0, -0.015, -0.021, Math.PI, () => {
        card(g, 'screen', 0.36, 0.21, 0, 0, 0.0008, 0.6);
        g.use('paint', rgb(0x101113));
        g.box(0.39, 0.24, 0.014, 0, 0, -0.0075);
      }),
    -0.12,
  );
  g.at(
    x0 + 0.17,
    TOP,
    0.92,
    -Math.PI / 2 + 0.2,
    () => {
      g.use('paint', rgb(0x23262a));
      g.rbox(0.085, 0.035, 0.17, 0, 0, 0, 0.014, {}, 0.008);
      g.at(0, 0.0365, 0, 0, () => card(g, 'pad', 0.07, 0.15, 0, 0, 0, 0.12), -Math.PI / 2);
      g.use('paint', rgb(0x16181a));
      g.tube([v3(0, 0.02, -0.085), v3(0.05, 0.004, -0.17), v3(0.16, 0.004, -0.24)], 0.0035, 5);
    },
    0,
  );
  g.at(x0 + 0.33, TOP, 0.68, -Math.PI / 2 - 0.3, () => {
    g.use('paint', rgb(0x26292c));
    g.rbox(0.1, 0.012, 0.1, 0, 0, 0, 0.03, {}, 0.004);
    g.cyl(0.01, 0.01, 0.14, 0, 0.01, -0.02, 8);
    g.at(
      0,
      0.17,
      0,
      0,
      () => {
        g.rbox(0.07, 0.05, 0.1, 0, -0.025, 0, 0.02, {}, 0.015);
        g.use('metal', rgb(0x5a0f0f));
        g.box(0.05, 0.022, 0.003, 0, 0, 0.0505);
      },
      0.45,
    );
  });
  // 껌과 사탕 받침대
  g.at(x0 + 0.13, TOP, 0.12, -Math.PI / 2, () => {
    g.use('paint', rgb(0x1f5f68));
    for (let k = 0; k < 3; k++) {
      g.box(0.5, 0.012, 0.075, 0, 0.012 + k * 0.05, 0.07 - k * 0.075);
      g.box(0.5, 0.03, 0.006, 0, 0.03 + k * 0.05, 0.107 - k * 0.075);
    }
    for (const s of [-1, 1]) g.box(0.008, 0.15, 0.24, s * 0.254, 0.075, -0.005);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 8; i++) {
        const n = `gum${((i + k * 3) >> 1) & 3}`,
          y = 0.018 + k * 0.05;
        g.at(
          -0.219 + i * 0.0625,
          y,
          0.075 - k * 0.075,
          0.06 * Math.sin(i * 7 + k),
          () => {
            card(g, n, 0.056, 0.042, 0, 0.021, 0.011);
            g.at(0, 0.042, 0, 0, () => card(g, n, 0.056, 0.022, 0, 0, 0, 0, [0, 0.8, 1, 0.95]), -Math.PI / 2);
          },
          -0.12,
        );
      }
  });
  // 군고구마
  g.at(2.5, 0, 1.6, 0, () => {
    g.use('inox', GALV);
    g.box(0.36, 0.006, 0.5, 0, TOP + 0.066, 0);
    g.box(0.36, 0.006, 0.5, 0, TOP + 0.215, 0);
    for (const y of [TOP + 0.069, TOP + 0.218])
      for (let i = 0; i < 10; i++) {
        const a = -0.09 + (i % 2) * 0.17,
          b = -0.2 + (i >> 1) * 0.1;
        if (i === 3 && y > TOP + 0.2) continue;
        potato(g, a, y + 0.024, b, i * 1.7 + y * 9);
      }
    g.at(-0.212, TOP + 0.29, 0, -Math.PI / 2, () => card(g, 'potato', 0.24, 0.126, 0, 0, 0));
    g.use('paint', DARK);
    g.box(0.01, 0.05, 0.12, -0.222, TOP + 0.43, 0.15);
  });
  // 부르는 종과 안내, 영수증
  card2(g, 'bell', 0.16, 0.08, x0 + 0.1, TOP + 0.045, 1.14);
  g.use('inox', GALV);
  g.cyl(0.032, 0.03, 0.006, x0 + 0.18, TOP, 1.2, 20);
  g.grid(20, 5, (u, v) => {
    const a = -u * 6.28319,
      b = (v * Math.PI) / 2,
      n = v3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    return [v3(x0 + 0.18 + n.x * 0.027, TOP + 0.008 + n.y * 0.022, 1.2 + n.z * 0.027), n, u, v];
  });
  g.cyl(0.004, 0.004, 0.01, x0 + 0.18, TOP + 0.029, 1.2, 8);
  g.at(x0 + 0.42, TOP + 0.001, 1.08, 0.5, () =>
    g.grid(
      1,
      8,
      (u, v) => {
        const t = 2 * v - 1;
        return [v3((u - 0.5) * 0.058, 0.003 + 0.018 * t ** 4, -t * 0.08), v3(0, 1, 0.4 * t ** 3), u, v];
      },
      { mat: 'paint', col: rgb(0xf4f3ee) },
    ),
  );
  // 커피 기계: 계산대 안쪽 모서리
  g.at(3.0, TOP, S.counter.z0 + 0.25, Math.PI + 0.0, () => {
    g.use('paint', rgb(0x2a2d30));
    g.rbox(0.34, 0.5, 0.38, 0, 0, 0, 0.025, {}, 0.02);
    g.use('inox', GALV);
    for (const e of [-1, 1]) g.box(0.004, 0.36, 0.29, e * 0.171, 0.27, -0.01);
    g.use('metal', rgb(0x0c0d10));
    for (let i = 0; i < 7; i++) {
      for (const e of [-1, 1]) g.box(0.003, 0.006, 0.2, e * 0.1735, 0.13 + i * 0.018, -0.02);
      g.box(0.24, 0.006, 0.003, 0, 0.32 + i * 0.018, -0.1905);
    }
    g.box(0.2, 0.2, 0.03, 0, 0.16, 0.18);
    g.use('inox', GALV);
    g.box(0.2, 0.012, 0.14, 0, 0.05, 0.23);
    for (const s of [-0.025, 0.025]) g.cyl(0.007, 0.009, 0.04, s, 0.23, 0.2, 10);
    card(g, 'coffee', 0.18, 0.17, 0, 0.375, 0.1915, 0.55);
  });
  g.at(3.42, TOP + 0.1, S.counter.z0 + 0.12, Math.PI, () => card(g, 'coffeeSay', 0.3, 0.185, 0, 0, 0.01), -0.15);
  g.at(
    3.42,
    TOP + 0.1,
    S.counter.z0 + 0.12,
    0,
    () => {
      g.use('paint', WHITE);
      g.box(0.3, 0.185, 0.004, 0, 0, 0);
    },
    0.15,
  );
  for (let k = 0; k < 2; k++) {
    const x = 3.72 + k * 0.1;
    g.use('paint', rgb(0xe9e2d2));
    g.cyl(0.03, 0.041, 0.18 - k * 0.05, x, TOP, S.counter.z0 + 0.22, 18, {}, false);
    for (let i = 0; i < 9 - k * 2; i++)
      g.cyl(0.0425, 0.0425, 0.004, x, TOP + 0.165 - k * 0.05 + i * 0.011, S.counter.z0 + 0.22, 18, {}, i === 8 - k * 2);
  }
  g.at((S.counter.x1 + S.x1) / 2, F + 0.66, S.gateZ + 0.017, 0, () => card(g, 'staff', 0.42, 0.12, 0, 0, 0));
  g.at((S.counter.x1 + S.x1) / 2, F + 0.66, S.gateZ - 0.017, Math.PI, () => card(g, 'staff', 0.42, 0.12, 0, 0, 0));
}
const card2 = (g: Geo, n: string, w: number, h: number, x: number, y: number, z: number) =>
  g.at(
    x,
    y,
    z,
    -Math.PI / 2,
    () => {
      card(g, n, w, h, 0, 0, 0.002);
      g.use('paint', WHITE);
      g.box(w, h, 0.003, 0, 0, 0);
      g.box(w * 0.8, 0.004, 0.05, 0, -h / 2, -0.02);
    },
    -0.2,
  );
/** 구운 고구마: 양 끝이 가늘고 조금 휜 덩어리 */
function potato(g: Geo, x: number, y: number, z: number, s: number) {
  const L = 0.062 + 0.012 * Math.sin(s * 3),
    bend = 0.008 * Math.sin(s * 5),
    col = [0x5c4438, 0x4e3a33, 0x66503f][Math.floor(Math.abs(s * 7)) % 3];
  g.at(x, y, z, Math.sin(s) * 0.35, () =>
    g.grid(
      10,
      8,
      (u, v) => {
        const a = u * 6.28319,
          t = v * 2 - 1,
          r =
            0.024 * Math.max(0, 1 - Math.abs(t) ** 2.4) ** 0.62 * (1 + 0.05 * Math.sin(t * 4 + s * 4 + a) + 0.035 * Math.sin(a * 2 + s)) +
            0.0006,
          dr = -t * 0.55;
        return [v3(t * L, Math.cos(a) * r, Math.sin(a) * r + bend * (1 - t * t)), v3(-dr, Math.cos(a), Math.sin(a)), u, v];
      },
      { mat: 'bark', col: rgb(col) },
    ),
  );
}
/** 점원. 가까이서 볼 것과 멀리서 볼 것을 따로 만든다 */
export const staff = (g: Geo, near: boolean) => g.at(S.clerk[0], F, S.clerk[1], -Math.PI / 2 + 0.12, () => clerk(g, near));
/** 점원의 이름표처럼 계산대 너머에서만 읽히는 것 */
function nearClerk(g: Geo) {
  g.at(S.clerk[0], F, S.clerk[1], -Math.PI / 2 + 0.12, () => tag(g, () => card(g, 'name', 0.056, 0.0167, 0, 0, 0.0021)));
}
