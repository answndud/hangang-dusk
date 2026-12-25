/** 물결편의점. 로컬 +Z가 정면(동쪽 광장), 로컬 -X가 강 쪽. 상호와 상품은 지어낸 것이다. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { SHOP, STORE } from './layout';
import { room } from './shop';

const DARK = rgb(0x2c2f34),
  GALV = rgb(0x9a9ea2),
  PANEL = rgb(0xa9adb0),
  WHITE = rgb(0xe6e4dc),
  WARM = rgb(0xffe9c8),
  F = SHOP.floor;

/** 매장 안의 세부와 상품. 가까울 때와 멀 때 다른 모양을 그리려고 덩어리를 나눈다 */
export const atStore = (g: Geo, fn: () => void) => g.at(STORE.x, 0, STORE.z, STORE.rot, fn);
export function store(g: Geo, lights: Light[]) {
  const { w, d, h } = STORE,
    W = w / 2,
    D = d / 2,
    r = rng(404);
  const world = (x: number, y: number, z: number) =>
    v3(STORE.x + x * Math.cos(STORE.rot) + z * Math.sin(STORE.rot), y, STORE.z - x * Math.sin(STORE.rot) + z * Math.cos(STORE.rot));
  const out = v3(Math.sin(STORE.rot), 0, Math.cos(STORE.rot)),
    side = v3(Math.cos(STORE.rot), 0, -Math.sin(STORE.rot));
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => {
    shell(g, W, D, h);
    room(g, W, D);
    front(g, W, D);
    outside(g, W, D, h);
    upstairs(g, W, D, r);
  });
  upstairsLights(W, D, (x, y, z, dir, power, n, range) =>
    lights.push({
      basis: 'store',
      pos: world(x, y, z),
      dir: side
        .clone()
        .multiplyScalar(dir[0])
        .addScaledVector(out, dir[2])
        .add(v3(0, dir[1], 0))
        .normalize(),
      power,
      n,
      range,
    }),
  );
  // 천장 등, 냉장고 등, 간판과 차양 아래 등
  for (const z of [-2.1, 0, 2.1])
    lights.push({
      basis: 'store',
      pos: world(0, 2.93, z),
      dir: v3(0, -1, 0),
      power: 1.9,
      n: 1,
      rect: [side.clone().multiplyScalar(w - 1.4), out.clone().multiplyScalar(0.7)],
      range: 40,
    });
  lights.push({
    basis: 'store',
    pos: world(-0.7, 3.72, D + 0.24),
    dir: out.clone(),
    power: 0.55,
    n: 1,
    rect: [side.clone().multiplyScalar(6), v3(0, 0.7, 0)],
    range: 40,
  });
  lights.push({
    basis: 'store',
    pos: world(-2.1, 1.5, -2.55),
    dir: out.clone(),
    power: 0.7,
    n: 1,
    rect: [side.clone().multiplyScalar(4), v3(0, 1.8, 0)],
    range: 12,
  });
  g.at(STORE.x, 0, STORE.z, STORE.rot, () =>
    g.glow(GLOW.store, 4, WARM, () => {
      for (let i = 0; i < 4; i++) g.box(0.16, 0.02, 0.16, -3.3 + i * 2.2, 3.055, D + 0.85, {}, 't');
    }),
  );
  for (let i = 0; i < 4; i++)
    lights.push({ basis: 'store', pos: world(-3.3 + i * 2.2, 3.0, D + 0.85), dir: v3(0, -1, 0), power: 7, n: 1.2, range: 30 });
}

function shell(g: Geo, W: number, D: number, h: number) {
  const w = W * 2,
    d = D * 2,
    y0 = 3.05;
  g.use('conc', rgb(0x8d8983));
  g.box(w + 0.5, 0.16, d + 0.9, 0, 0.08, 0.1, { seg: 0.6 }, 'b');
  g.use('paint', PANEL);
  // 2층은 창을 뚫은 외벽: 정면에 창 넷
  const win = [
      [0.45, 1.25],
      [1.35, 2.15],
      [2.25, 3.05],
      [3.15, 3.95],
    ],
    a = 4.42,
    b = 5.42;
  g.box(w, a - y0, 0.14, 0, (a + y0) / 2, D - 0.07, { seg: 0.4 });
  g.box(w, h - b, 0.14, 0, (h + b) / 2, D - 0.07, { seg: 0.2 });
  let x = -W;
  for (const [p, q] of [...win, [W, W]]) {
    g.box(p - x, b - a, 0.14, (p + x) / 2, (a + b) / 2, D - 0.07, { seg: 0.4 });
    x = q;
  }
  g.use('panel', PANEL); // 옆벽과 뒷벽은 골판
  g.box(0.14, h - y0, d, -W + 0.07, (h + y0) / 2, 0, { seg: 0.7 });
  g.box(0.14, h - y0, d, W - 0.07, (h + y0) / 2, 0, { seg: 0.7 });
  g.box(w, h - y0, 0.14, 0, (h + y0) / 2, -D + 0.07, { seg: 0.7 });
  g.use('paint', PANEL);
  g.box(w, 0.12, d, 0, h - 0.2, 0, { seg: 0.9 });
  g.use('panel', PANEL);
  // 1층 옆벽과 뒷벽. 안쪽 면은 shop.ts의 도장한 벽이 덮는다. 강 쪽 벽은 넓은 창을 뚫었다
  const R = SHOP.river,
    wall = (z0: number, z1: number, y0: number, y1: number) =>
      g.box(0.15, y1 - y0, z1 - z0, -W + 0.075, (y0 + y1) / 2, (z0 + z1) / 2, { seg: 0.6 }, 'eb');
  wall(-D, R.z0, 0.15, 3.05);
  wall(R.z1, D, 0.15, 3.05);
  wall(R.z0, R.z1, 0.15, R.y0);
  wall(R.z0, R.z1, R.y1, 3.05);
  g.box(0.15, 2.9, d, W - 0.075, 1.6, 0, { seg: 0.6 }, 'bw');
  g.box(w, 2.9, 0.15, 0, 1.6, -D + 0.075, { seg: 0.6 }, 'bs');
  g.use('metal', DARK);
  {
    const xm = -W + 0.08,
      n = 3,
      L = (R.z1 - R.z0) / n;
    for (let i = 0; i <= n; i++)
      g.box(0.17, R.y1 - R.y0, 0.05, xm, (R.y0 + R.y1) / 2, R.z0 + i * L + (i === 0 ? 0.025 : i === n ? -0.025 : 0), { seg: 0.6 });
    for (const [y, t] of [
      [R.y0 + 0.02, 0.04],
      [R.y1 - 0.025, 0.05],
    ])
      g.box(0.17, t, R.z1 - R.z0, xm, y, (R.z0 + R.z1) / 2, { seg: 0.6 });
    g.use('metal', rgb(0x8d9194));
    g.box(0.12, 0.02, R.z1 - R.z0 + 0.1, -W - 0.05, R.y0 - 0.005, (R.z0 + R.z1) / 2, { seg: 0.6 });
    g.use('glass', [1, 1, 1]);
    for (let i = 0; i < n; i++) {
      const a = R.z0 + i * L + 0.03,
        b = a + L - 0.06;
      g.quad(v3(xm - 0.02, R.y0 + 0.04, a), v3(xm - 0.02, R.y0 + 0.04, b), v3(xm - 0.02, R.y1 - 0.05, b), v3(xm - 0.02, R.y1 - 0.05, a));
    }
  }
  g.use('paint', WHITE);
  g.box(w, 0.1, d, 0, 3.02, 0, { seg: 0.35 }, 't'); // 천장
  // 2층 창: 안쪽은 불 켜진 식당
  for (const [i, [p, q]] of win.entries()) {
    g.use('metal', DARK);
    for (const e of [p, q]) g.box(0.05, b - a, 0.18, e, (a + b) / 2, D - 0.06);
    for (const e of [a, b]) g.box(q - p, 0.05, 0.18, (p + q) / 2, e, D - 0.06);
    g.box(0.03, b - a, 0.05, (p + q) / 2, (a + b) / 2, D - 0.06);
    g.use('cloth', rgb(0xcdb993));
    const roll = [0.34, 0.12, 0.12, 0.22][i];
    g.box(q - p - 0.07, roll, 0.012, (p + q) / 2, b - roll / 2, D - 0.17, { seg: 0.3 });
    g.box(q - p - 0.06, 0.025, 0.025, (p + q) / 2, b - roll, D - 0.17); // 말아 올린 가림천
    g.use('glass', [1, 1, 1]);
    g.quad(v3(p, a, D - 0.05), v3(q, a, D - 0.05), v3(q, b, D - 0.05), v3(p, b, D - 0.05));
  }
  // 외벽 패널 이음과 물끊기, 지붕 턱
  g.use('metal', rgb(0x7d8184));
  for (let q = -W; q <= W + 0.01; q += 1.1)
    for (const s of [-1, 1]) if (s < 0 || q < 0.4) g.box(0.025, h - y0, 0.02, q, (h + y0) / 2, s * (D + 0.004));
  for (let q = -D; q <= D + 0.01; q += 1.1)
    for (const s of [-1, 1]) {
      g.box(0.02, h - y0, 0.025, s * (W + 0.004), (h + y0) / 2, q);
      const cut = s < 0 && q > SHOP.river.z0 && q < SHOP.river.z1;
      g.box(0.02, cut ? 0.62 : 2.8, 0.025, s * (W + 0.004), cut ? 0.51 : 1.6, q);
    }
  g.box(w + 0.16, 0.14, 0.16, 0, h, D);
  g.box(w + 0.16, 0.14, 0.16, 0, h, -D);
  g.box(0.16, 0.14, d, W, h, 0);
  g.box(0.16, 0.14, d, -W, h, 0);
  g.box(w + 0.1, 0.06, d + 0.1, 0, 3.07, 0);
}

function front(g: Geo, W: number, D: number) {
  const w = W * 2,
    z = D - 0.15,
    d = SHOP.door,
    xs = [-W + 0.2, -2.5, d.x0, d.x1, 2.55, W - 0.2],
    mid = (d.x0 + d.x1) / 2;
  g.use('metal', DARK);
  for (const x of xs) g.box(0.07, 2.75, 0.12, x, 1.55, z, { seg: 0.7 }, 'bt');
  g.box(w, 0.1, 0.14, 0, 2.95, z, { seg: 0.9 });
  for (const [a, b] of [
    [-W + 0.15, d.x0],
    [d.x1, W - 0.15],
  ])
    g.box(b - a, 0.12, 0.14, (a + b) / 2, F + 0.05, z, { seg: 0.9 }); // 문이 지나는 자리에는 아래 틀이 없다
  g.use('glass', [1, 1, 1]);
  for (let i = 0; i < 5; i++) {
    const y = i === 2 ? d.top + 0.2 : F + 0.1;
    g.quad(v3(xs[i] + 0.03, y, z), v3(xs[i + 1] - 0.03, y, z), v3(xs[i + 1] - 0.03, 2.9, z), v3(xs[i] + 0.03, 2.9, z));
  }
  // 자동문의 틀: 문짝(door.ts)은 안쪽 레일에 매달려 옆 유리 뒤로 들어간다
  g.use('metal', GALV);
  g.box(d.x1 - d.x0, 0.18, 0.13, mid, d.top + 0.11, z, { seg: 0.5 });
  g.box(d.x1 - d.x0 + 1.5, 0.18, 0.1, mid, d.top + 0.11, z - 0.112, { seg: 0.5 });
  g.use('metal', DARK);
  g.box(0.16, 0.07, 0.1, mid, d.top + 0.24, z + 0.08);
  g.box(0.16, 0.06, 0.08, mid, d.top + 0.235, z - 0.13);
  g.use('inox', GALV);
  g.box(d.x1 - d.x0, 0.006, 0.2, mid, F + 0.001, z - 0.04);
  g.use('floor', rgb(0x3a3c3e));
  g.box(1.5, 0.015, 0.62, mid, 0.168, D + 0.18, { seg: 0.5 }, 'b');
  // 문 앞 경사판
  {
    const { z0, z1 } = SHOP.ramp,
      a = d.x0 - 0.1,
      b = d.x1 + 0.1;
    g.use('floor', rgb(0x6c7074));
    g.quad(v3(a, 0.012, z1), v3(b, 0.012, z1), v3(b, 0.166, z0 - 0.02), v3(a, 0.166, z0 - 0.02), { seg: 0.4 });
    g.use('metal', GALV);
    for (const [x, s] of [
      [a, -1],
      [b, 1],
    ] as const) {
      const p = [v3(x, 0, z0 - 0.02), v3(x, 0, z1), v3(x, 0.02, z1), v3(x, 0.174, z0 - 0.02)];
      if (s < 0) g.quad(p[0], p[1], p[2], p[3]);
      else g.quad(p[1], p[0], p[3], p[2]);
    }
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      g.at(0, 0.166 * (1 - t) + 0.013 * t, z0 - 0.02 + (z1 - z0 + 0.02) * t, 0, () => g.box(b - a - 0.06, 0.005, 0.012, mid, 0, 0), 0.21);
    }
  }
  // 유리 안쪽에 테이프로 붙인 포스터: 안이 들여다보이도록 양 끝에 하나씩만. 안에서 보면 뒷면에 그림이 옅게 비친다
  for (const [n, pw, ph, x, y] of [
    ['p0', 0.44, 0.62, -3.95, 1.75],
    ['p2', 0.4, 0.56, 3.95, 1.75],
  ] as const) {
    g.sign(n, pw, ph, x, F + y, z - 0.008);
    g.sign(`${n}b`, pw, ph, x, F + y, z - 0.01, 0, 0, Math.PI);
    g.use('paint', rgb(0xb3ad9c));
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        g.at(
          x + a * (pw / 2 - 0.004),
          F + y + b * (ph / 2 - 0.004),
          z - 0.0115,
          0,
          () => g.box(0.062, 0.019, 0.0006, 0, 0, 0),
          0,
          -a * b * 0.79,
        );
  }
  // 차양과 간판
  g.use('paint', rgb(0x35393d));
  g.box(w + 0.3, 0.09, 1.5, 0, 3.115, D + 0.72, { seg: 0.5 });
  g.use('paint', rgb(0x0f6f78));
  g.box(w + 0.32, 0.2, 0.04, 0, 3.1, D + 1.48, { seg: 0.8 });
  for (const x of [-4.2, 4.2]) {
    g.use('metal', DARK);
    g.strut(v3(x, 4.0, D + 0.02), v3(x, 3.17, D + 1.25), 0.03, 0.03);
  }
  g.use('metal', rgb(0x5d6266));
  g.box(6.1, 0.8, 0.16, -0.75, 3.76, D + 0.1, { seg: 0.7 });
  g.sign('store', 6.0, 0.71, -0.75, 3.76, D + 0.185, 0.85);
  g.use('metal', rgb(0x5d6266));
  g.box(2.35, 0.66, 0.12, 3.15, 5.86, D + 0.08);
  g.sign('chicken', 2.28, 0.6, 3.15, 5.86, D + 0.145, 0.5);
  g.sign('poster2f', 1.55, 1.62, -3.3, 5.1, D + 0.03);
  g.use('metal', rgb(0x55595d));
  g.box(1.62, 1.69, 0.02, -3.3, 5.1, D + 0.014);
  g.box(0.03, 0.05, 0.3, -3.7, 6.02, D + 0.17);
  g.box(0.03, 0.05, 0.3, -2.9, 6.02, D + 0.17);
}

function outside(g: Geo, W: number, D: number, h: number) {
  // 외부 계단: 광장 반대편 옆벽을 따라 2층 문으로
  const n = 16,
    rise = 3.25 / n,
    run = 0.28,
    x0 = W + 0.12,
    x1 = W + 1.12,
    zAt = (i: number) => D - 0.5 - i * run;
  g.use('floor', rgb(0x6c7074));
  for (let i = 0; i < n; i++) g.box(1.0, 0.04, 0.29, W + 0.62, (i + 1) * rise, zAt(i), { seg: 0.5 });
  g.use('metal', GALV);
  for (const x of [x0, x1]) {
    g.strut(v3(x, 0.02, zAt(-0.6)), v3(x, n * rise, zAt(n - 0.4)), 0.05, 0.22, 0.05, 0.22, v3(1, 0, 0), { seg: 0.7 });
  }
  const L = D - 0.5 - n * run;
  g.use('floor', rgb(0x6c7074));
  g.box(1.1, 0.06, 1.5, W + 0.6, 3.25, L - 0.65, { seg: 0.5 });
  g.use('metal', GALV);
  for (const z of [L - 1.3]) g.box(0.1, 3.2, 0.1, x1, 1.6, z, { seg: 0.7 });
  g.box(0.1, 3.2, 0.1, x1, 1.6, L, { seg: 0.7 });
  for (let i = 0; i <= n; i += 2) g.cyl(0.016, 0.016, 0.95, x1, i * rise + 0.05, zAt(i - 0.5), 6, {}, false);
  for (const q of [0.5, 0.98])
    g.tube(
      [v3(x1, q + 0.05, zAt(-0.5)), v3(x1, n * rise + q, zAt(n - 0.5)), v3(x1, n * rise + q, L - 1.38), v3(x0, n * rise + q, L - 1.38)],
      0.02,
      6,
    );
  for (let z = L - 1.38; z < L; z += 0.35) g.cyl(0.013, 0.013, 0.95, x1, 3.28, z, 6, {}, false);
  g.use('paint', rgb(0x4a5a60));
  g.box(0.04, 1.95, 0.85, W + 0.02, 4.26, L - 0.7);
  g.use('metal', GALV);
  g.box(0.05, 0.03, 0.12, W + 0.06, 4.2, L - 0.4);
  g.glow(GLOW.store, 2.2, WARM, () => g.box(0.1, 0.12, 0.2, W + 0.06, 5.45, L - 0.7));
  // 실외기: 강 쪽 벽과 바닥
  const unit = (x: number, y: number, z: number, ry: number) =>
    g.at(x, y, z, ry, () => {
      g.use('paint', rgb(0xc4c6c2));
      g.box(0.84, 0.62, 0.32, 0, 0.34, 0, { seg: 0.35 });
      g.use('metal', DARK);
      g.cyl(0.26, 0.26, 0.012, -0.12, 0, 0, 20);
      g.at(
        -0.12,
        0.34,
        0.163,
        0,
        () => {
          g.cyl(0.25, 0.25, 0.01, 0, 0, 0, 22);
          g.use('metal', rgb(0xb0b2b0));
          for (const q of [0.08, 0.14, 0.2, 0.255])
            g.tube(
              Array.from({ length: 21 }, (_, i) => v3(Math.cos((i / 20) * 6.283) * q, 0.014, Math.sin((i / 20) * 6.283) * q)),
              0.004,
              4,
            );
          g.box(0.52, 0.006, 0.012, 0, 0.014, 0);
          g.box(0.012, 0.006, 0.52, 0, 0.014, 0);
        },
        Math.PI / 2,
      );
      g.use('metal', GALV);
      for (const s of [-0.3, 0.3]) g.box(0.05, 0.04, 0.36, s, 0.015, 0);
    });
  unit(-W - 0.42, 0.1, 0.6, -Math.PI / 2);
  unit(-W - 0.42, 0.1, -0.5, -Math.PI / 2);
  unit(-W - 0.35, 3.6, 0.2, -Math.PI / 2);
  g.use('metal', GALV);
  for (const z of [-0.1, 0.5]) {
    g.box(0.55, 0.04, 0.04, -W - 0.28, 3.58, z);
    g.strut(v3(-W, 3.25, z), v3(-W - 0.5, 3.56, z), 0.03, 0.03);
  }
  g.use('conc', rgb(0x8d8983));
  g.box(0.5, 0.1, 2.2, -W - 0.42, 0.05, 0.05, { seg: 0.5 }, 'b');
  g.use('paint', rgb(0xd2cfc4)); // 배관은 창을 피해 벽 끝으로 돌린다
  for (const [z, y, q] of [
    [0.75, 0.66, -2.12],
    [-0.35, 0.6, -2.2],
  ])
    g.tube(
      [
        v3(-W - 0.3, y - 0.02, z),
        v3(-W - 0.07, y, z),
        v3(-W - 0.05, y, z - 0.12),
        v3(-W - 0.05, y, q + 0.1),
        v3(-W - 0.05, y + 0.1, q),
        v3(-W - 0.05, 4.9, q),
      ],
      0.026,
      7,
    );
  g.tube([v3(-W - 0.3, 4.0, 0.35), v3(-W - 0.06, 4.1, 0.35), v3(-W - 0.05, 4.5, 0.35), v3(-W - 0.05, 4.9, 0.47)], 0.028, 7);
  // 홈통, 가스관, 전기함, 케이블
  g.use('paint', rgb(0x8f9396));
  for (const [x, z] of [
    [-W - 0.07, D - 0.18],
    [W + 0.07, -D + 0.3],
  ]) {
    g.cyl(0.05, 0.05, h - 0.3, x, 0.2, z, 10, { seg: 0.9 }, false);
    g.use('metal', DARK);
    for (const y of [1, 2.6, 4.2, 5.6]) g.box(0.13, 0.03, 0.13, x, y, z);
    g.use('paint', rgb(0x8f9396));
  }
  g.use('paint', rgb(0xc9a63a));
  g.tube([v3(-W - 0.05, 0.3, -3.1), v3(-W - 0.05, 2.9, -3.1), v3(-W - 0.05, 2.9, -3.3)], 0.02, 6);
  g.use('paint', rgb(0xa9aca8));
  g.box(0.2, 0.7, 0.5, -W - 0.1, 1.5, -2.6);
  g.box(0.16, 0.34, 0.26, -W - 0.08, 0.5, 2.6);
  g.use('metal', DARK);
  g.tube([v3(-W - 0.04, 1.85, -2.6), v3(-W - 0.04, 5.8, -2.55), v3(-W - 0.02, 5.85, 1.2), v3(-W + 0.4, 6.1, 2.0)], 0.014, 5);
  // 지붕: 배기통, 안테나, 물탱크
  g.use('metal', GALV);
  g.cyl(0.14, 0.14, 0.8, -2.6, h - 0.1, -1.2, 12);
  g.cyl(0.21, 0.21, 0.16, -2.6, h + 0.7, -1.2, 12);
  g.at(1.8, h + 0.55, 0.6, 0.9, () => g.cyl(0.02, 0.36, 0.13, 0, 0, 0, 18, {}, false), 1.0);
  g.cyl(0.025, 0.025, 0.6, 1.8, h - 0.1, 0.55, 6);
  g.use('paint', rgb(0x7f9aa8));
  g.cyl(0.55, 0.55, 0.9, -0.6, h - 0.1, -2.0, 18);
  g.cyl(0.55, 0.1, 0.18, -0.6, h + 0.8, -2.0, 18);
}

/** 벽을 비추는 갓등 자리: 정면은 로컬 x, 옆벽은 로컬 z */
const FRONT_LAMPS = [-3.7, -2.9, -1.75, -0.45, 1.0],
  SIDE_LAMPS = [1.3, 2.7],
  LAMP_Y = 6.02,
  SIDE_Y = 5.62,
  PENDANTS = [0.85, 2.2, 3.55];
type Push = (x: number, y: number, z: number, dir: [number, number, number], power: number, n: number, range: number) => void;
function upstairsLights(W: number, D: number, push: Push) {
  for (const x of FRONT_LAMPS) {
    const wall = x > 0;
    push(x, LAMP_Y - 0.12, D + 0.42, [0, -1, wall ? -0.15 : -0.4], wall ? 0.4 : 1.5, wall ? 0.6 : 1.1, 14);
  } // 창 위는 밝은 벽이라 약하게
  for (const z of SIDE_LAMPS) push(W + 0.42, SIDE_Y - 0.12, z, [-0.4, -1, 0], 1.1, 1.1, 14);
  for (const x of [2.6, 3.7]) push(x, 5.5, D + 0.2, [0, -1, -0.35], 0.5, 0.8, 10); // 간판 아래에 숨긴 등
  for (const x of PENDANTS) (push(x, 5.0, D - 1.3, [0, -1, 0], 1.6, 0.4, 8), push(x, 5.3, D - 1.3, [0, 1, 0], 0.7, 0.4, 8));
}
/** 2층: 창 안의 식당, 나무 외장, 갓등, 화분, 계단 쪽 벽의 창과 간판 */
function upstairs(g: Geo, W: number, D: number, r: () => number) {
  // 창 안: 아래에서 올려다보므로 천장과 벽 윗부분이 보인다
  const x0 = 0.2,
    x1 = W - 0.16,
    zb = D - 3.0,
    cx = (x0 + x1) / 2,
    L = x1 - x0;
  g.use('paint', rgb(0xc9b592));
  g.box(L, 2.75, 0.04, cx, 4.45, zb, { seg: 0.45 });
  g.box(0.04, 2.75, 2.85, x0, 4.45, D - 1.57, { seg: 0.45 });
  g.box(0.04, 2.75, 2.85, x1, 4.45, D - 1.57, { seg: 0.45 });
  g.use('paint', rgb(0xd8d0c0));
  g.box(L, 0.04, 2.85, cx, 5.8, D - 1.57, { seg: 0.45 });
  g.use('wood', rgb(0x8a6a4c));
  g.box(L, 0.04, 2.85, cx, 3.12, D - 1.57, { seg: 0.7 });
  for (let i = 0; i < 4; i++) g.box(0.1, 0.12, 2.8, x0 + 0.5 + i * 1.02, 5.72, D - 1.57, { seg: 0.5 });
  g.sign('headRamen', 1.7, 0.255, 1.3, 5.42, zb + 0.03, 0.12);
  g.sign('p3', 0.4, 0.56, 2.75, 5.25, zb + 0.03);
  g.sign('p1', 0.4, 0.56, 3.35, 5.25, zb + 0.03);
  for (const x of PENDANTS) {
    g.use('metal', DARK);
    g.cyl(0.006, 0.006, 0.52, x, 5.27, D - 1.3, 6, {}, false);
    g.use('paint', rgb(0xb0472c));
    g.cyl(0.17, 0.04, 0.15, x, 5.12, D - 1.3, 20);
    g.glow(GLOW.store, 1.9, rgb(0xffd9a0), () => g.cyl(0.055, 0.07, 0.07, x, 5.06, D - 1.3, 12));
  }
  // 나무 외장: 폭이 조금씩 다른 세로 널
  g.use('metal', DARK);
  g.box(2.86, 1.86, 0.02, -1.02, 5.13, D + 0.012, { seg: 0.5 });
  for (let x = -2.42; x < 0.34;) {
    const w = Math.min(0.4 - x, 0.085 + r() * 0.05);
    g.use('wood', rgb([0xa07852, 0x94694a, 0xab845c, 0x8a6245][Math.floor(r() * 4)]));
    g.box(w - 0.014, 1.8, 0.03, x + w / 2, 5.13, D + 0.036, { seg: 0.3 }, 'n');
    x += w;
  }
  g.use('metal', rgb(0x55595d));
  for (const y of [4.21, 6.05]) g.box(2.9, 0.035, 0.07, -1.02, y, D + 0.035);
  // 갓등
  const barn = (x: number, y: number) => {
    g.use('metal', DARK);
    g.cyl(0.05, 0.05, 0.02, x, y - 0.01, 0.01, 10);
    g.tube([v3(x, y, 0), v3(x, y + 0.1, 0.1), v3(x, y + 0.13, 0.26), v3(x, y + 0.08, 0.39), v3(x, y + 0.02, 0.42)], 0.012, 7);
    g.cyl(0.125, 0.035, 0.12, x, y - 0.09, 0.42, 18);
    g.glow(GLOW.store, 2.4, WARM, () => g.cyl(0.095, 0.095, 0.006, x, y - 0.1, 0.42, 16));
  };
  g.at(0, 0, D, 0, () => {
    for (const x of FRONT_LAMPS) barn(x, LAMP_Y);
  });
  // 창 아래 화분
  g.use('wood', rgb(0x7a5a40));
  g.box(3.5, 0.17, 0.2, 2.2, 4.29, D + 0.14, { seg: 0.35 });
  g.use('metal', DARK);
  for (const x of [0.7, 1.7, 2.7, 3.7]) g.box(0.03, 0.2, 0.22, x, 4.28, D + 0.14);
  for (let i = 0; i < 260; i++) {
    const x = 0.5 + r() * 3.4,
      z = D + 0.08 + r() * 0.13,
      a = r() * 6.28,
      up = 0.09 + r() * 0.13,
      hang = r() < 0.3 ? 1 : 0,
      w = 0.012 + r() * 0.012,
      dx = Math.cos(a) * (0.03 + r() * 0.05),
      dz = hang ? 0.1 + r() * 0.05 : Math.sin(a) * 0.04,
      ty = hang ? -0.08 - r() * 0.12 : up;
    const dry = r(),
      c = dry > 0.86 ? rgb(0xb8543a) : dry > 0.5 ? rgb(0x5d7a35) : rgb(0x44642e),
      sx = -Math.sin(a) * w,
      sz = Math.cos(a) * w;
    g.grid(
      1,
      3,
      (u, v) => {
        const k = Math.sin(Math.PI * (0.12 + v * 0.86)),
          s = (u - 0.5) * 2 * k;
        return [
          v3(x + dx * v + sx * s, 4.37 + (hang ? 0.05 * Math.sin(v * 3.1) + ty * v * v : ty * v), z + dz * v + sz * s),
          v3(dx, 0.08, 0.1),
          0.015 * v,
          v,
        ];
      },
      { mat: 'leaf', col: c },
    );
  }
  // 계단 쪽 벽: 간판, 불 켜진 창, 환기구
  g.at(W, 0, 0, Math.PI / 2, () => {
    g.use('metal', rgb(0x5d6266));
    g.box(2.35, 0.66, 0.1, -2.0, 4.95, 0.06);
    g.sign('chicken', 2.28, 0.6, -2.0, 4.95, 0.115, 0.3);
    for (const z of SIDE_LAMPS) barn(-z, SIDE_Y);
    const c = 0.45,
      w = 1.0,
      a = 4.4,
      b = 5.35;
    g.use('metal', DARK);
    for (const e of [c - w / 2, c, c + w / 2]) g.box(0.05, b - a + 0.05, 0.09, e, (a + b) / 2, 0.045);
    for (const e of [a, b]) g.box(w, 0.05, 0.09, c, e, 0.045);
    g.box(w + 0.16, 0.03, 0.16, c, a - 0.035, 0.08);
    g.glow(GLOW.store, 0.42, rgb(0xffc98a), () => g.box(w, b - a, 0.01, c, (a + b) / 2, 0.012));
    g.use('cloth', rgb(0xcdb993));
    g.box(w - 0.06, 0.4, 0.008, c, b - 0.2, 0.03, { seg: 0.3 });
    g.use('glass', [1, 1, 1]);
    g.quad(v3(c - w / 2, a, 0.06), v3(c + w / 2, a, 0.06), v3(c + w / 2, b, 0.06), v3(c - w / 2, b, 0.06));
    g.use('inox', GALV);
    g.box(0.4, 0.4, 0.2, -0.45, 5.55, 0.1, { seg: 0.3 });
    g.use('metal', DARK);
    for (let i = 0; i < 5; i++) g.box(0.34, 0.012, 0.03, -0.45, 5.42 + i * 0.065, 0.21);
  });
}
