/** 편의점 옆 먹거리 자리: 붕어빵 푸드트럭, 작은 커피 매대, 자동판매기, 전구 줄 아래의 탁자, 배달존. 현장 좌표. */
import { rng } from '../core/rng';
import { GLOW, Geo, rgb, v3, type Light, type RGB } from './geo';
import { STEAM } from './yard';

const DARK = rgb(0x26282c),
  GALV = rgb(0x8d9196),
  CREAM = rgb(0xd9cfb4),
  MUSTARD = rgb(0xc98f2e),
  WOOD = rgb(0x8a6547),
  WARM = rgb(0xffcf8a);
export const TRUCK = { x: -46.4, z: -6.2, ry: 1.16 } as const,
  KIOSK = { x: -37.4, z: -11.6, ry: -0.12 } as const,
  VEND = { x: -41.6, z: -12.6, ry: 0.02 } as const,
  DELIVERY = { x: -32.2, z: -10.6, ry: -0.06 } as const;
/** 탁자: x, z, 의자 수 */
export const ROUNDS: [number, number, number][] = [
  [-41.6, -4.0, 3],
  [-38.9, -6.3, 4],
  [-41.3, -8.2, 3],
  [-36.2, -4.7, 3],
];
export const POLES: [number, number][] = [
  [-43.4, -1.2],
  [-33.4, -1.0],
  [-33.6, -8.4],
  [-43.9, -11.4],
];
export const out = (o: { x: number; z: number; ry: number }, x: number, y: number, z: number) =>
  v3(o.x + x * Math.cos(o.ry) + z * Math.sin(o.ry), y, o.z - x * Math.sin(o.ry) + z * Math.cos(o.ry));
export const turn = (ry: number, x: number, y: number, z: number) =>
  v3(x * Math.cos(ry) + z * Math.sin(ry), y, -x * Math.sin(ry) + z * Math.cos(ry));

export function food(g: Geo, lights: Light[]) {
  g.at(TRUCK.x, 0, TRUCK.z, TRUCK.ry, () => truck(g));
  g.at(KIOSK.x, 0, KIOSK.z, KIOSK.ry, () => kiosk(g));
  g.at(VEND.x, 0, VEND.z, VEND.ry, () => {
    vending(g, -0.52, 0);
    vending(g, 0.52, 1);
  });
  g.at(DELIVERY.x, 0, DELIVERY.z, DELIVERY.ry, () => delivery(g));
  const rect = (
    o: typeof TRUCK | typeof KIOSK | typeof VEND | typeof DELIVERY,
    p: [number, number, number],
    d: [number, number, number],
    w: number,
    h: [number, number, number],
    power: number,
    range = 16,
  ) =>
    lights.push({
      basis: 'store',
      pos: out(o, ...p),
      dir: turn(o.ry, ...d).normalize(),
      power,
      n: 1,
      rect: [turn(o.ry, w, 0, 0), turn(o.ry, ...h)],
      range,
    });
  rect(TRUCK, [0.7, 2.6, 0.1], [0, -1, 0], 2.8, [0, 0, 0.3], 7);
  rect(TRUCK, [0.7, 2.66, 1.35], [0, -1, 0.12], 2.8, [0, 0, 0.3], 9, 20);
  rect(KIOSK, [0, 2.42, 0.1], [0, -1, 0], 1.9, [0, 0, 0.4], 6);
  rect(KIOSK, [0, 2.34, 1.5], [0, -1, 0.1], 2.1, [0, 0, 0.3], 6, 18);
  rect(VEND, [0, 1.15, 0.42], [0, 0, 1], 1.7, [0, 1.0, 0], 1.1, 12);
  rect(DELIVERY, [0, 1.98, 0.34], [0, -0.7, 0.7], 1.5, [0, 0, 0.2], 7, 10);
  ROUNDS.forEach(([x, z, n], i) => round(g, x, z, n, i));
  festoon(g, lights);
  g.at(-39.8, 0, -1.6, 0.35, () => aBoard(g, 'truckMenu'));
  g.at(-34.9, 0, -9.7, 0.2, () => aBoard(g, 'coffeeMenu'));
}
/** 세움판 */
export function aBoard(g: Geo, art: string) {
  for (const s of [0, Math.PI])
    g.at(0, 0, 0, s, () =>
      g.at(
        0,
        0,
        0.25,
        0,
        () => {
          g.use('wood', rgb(0x6d4c33));
          for (const q of [-0.3, 0.3]) g.box(0.045, 1.1, 0.03, q, 0.55, 0);
          for (const y of [0.16, 1.08]) g.box(0.6, 0.045, 0.03, 0, y, 0);
          g.use('paint', rgb(0x1f2a27));
          g.box(0.56, 0.9, 0.012, 0, 0.62, -0.006);
          g.sign(art, 0.55, 0.88, 0, 0.62, 0.003);
        },
        -0.2,
      ),
    );
}

/** 1톤 트럭을 고친 푸드트럭. 앞(운전석)이 -X, 손님 쪽이 +Z */
function truck(g: Geo) {
  const wheel = (x: number, z: number, dual = false) => {
    const s = Math.sign(z);
    g.at(
      x,
      0.32,
      z,
      0,
      () => {
        g.use('paint', rgb(0x141415));
        g.cyl(0.32, 0.32, dual ? 0.34 : 0.19, 0, 0, 0, 28);
        g.cyl(0.32, 0.27, 0.025, 0, dual ? 0.34 : 0.19, 0, 28);
        g.use('inox', rgb(0x8f9294));
        g.cyl(0.19, 0.15, 0.03, 0, dual ? 0.345 : 0.2, 0, 20);
        g.use('metal', DARK);
        g.cyl(0.06, 0.05, 0.05, 0, dual ? 0.36 : 0.215, 0, 12);
        for (let i = 0; i < 5; i++) g.cyl(0.014, 0.014, 0.02, Math.cos(i * 1.257) * 0.1, dual ? 0.37 : 0.225, Math.sin(i * 1.257) * 0.1, 6);
      },
      (s * Math.PI) / 2,
    );
  };
  for (const s of [-1, 1]) {
    wheel(-1.72, s * 0.62);
    wheel(1.35, s * 0.5, true);
  }
  g.use('metal', rgb(0x1d1e20));
  g.box(4.9, 0.14, 0.8, 0.1, 0.56, 0);
  for (const s of [-1, 1]) {
    g.box(1.5, 0.3, 0.05, -0.1, 0.5, s * 0.82);
    g.box(0.62, 0.02, 0.3, 1.35, 0.7, s * 0.7);
  }
  // 운전석: 둥근 앞모서리, 누운 앞유리, 어두운 창
  g.use('paint', CREAM);
  g.rbox(1.42, 0.86, 1.66, -1.82, 0.42, 0, 0.13, { seg: 0.3 }, 0.03);
  const F = -2.53,
    B2 = -1.14,
    y1 = 1.26,
    y2 = 1.96;
  g.hexa(
    [
      v3(F + 0.03, y1, -0.8),
      v3(B2, y1, -0.82),
      v3(B2, y1, 0.82),
      v3(F + 0.03, y1, 0.8),
      v3(F + 0.42, y2, -0.7),
      v3(B2, y2, -0.74),
      v3(B2, y2, 0.74),
      v3(F + 0.42, y2, 0.7),
    ],
    { seg: 0.3 },
    'b',
  );
  g.rbox(0.98, 0.07, 1.42, -1.6, y2 - 0.01, 0, 0.12, {}, 0.05);
  const pane = (a: number[][], n: [number, number, number]) => {
    const q = a.map((p) => v3(p[0] + n[0] * 0.006, p[1] + n[1] * 0.006, p[2] + n[2] * 0.006));
    g.use('paint', rgb(0x0b0d10));
    g.quad(q[0], q[1], q[2], q[3]);
    g.use('glass', [1, 1, 1]);
    const r = a.map((p) => v3(p[0] + n[0] * 0.014, p[1] + n[1] * 0.014, p[2] + n[2] * 0.014));
    g.quad(r[0], r[1], r[2], r[3]);
  };
  const at = (u: number, v: number) => [F + 0.03 + 0.39 * v, y1 + 0.7 * v, u * (0.8 - 0.1 * v)];
  pane([at(-0.92, 0.08), at(0.92, 0.08), at(0.92, 0.92), at(-0.92, 0.92)], [-0.87, 0.49, 0]);
  for (const s of [-1, 1]) {
    const w = (x: number, v: number) => [x, y1 + 0.7 * v, s * (0.815 - 0.085 * v)],
      q = [w(F + 0.24, 0.1), w(B2 - 0.16, 0.1), w(B2 - 0.16, 0.88), w(F + 0.5, 0.88)];
    pane(s > 0 ? q : [q[1], q[0], q[3], q[2]], [0, 0.12, s]);
    g.use('metal', DARK);
    g.box(0.006, 0.8, 0.012, B2 - 0.1, 0.86, s * 0.828);
    g.box(0.006, 0.7, 0.012, F + 0.34, 0.92, s * 0.828);
    g.box(0.12, 0.03, 0.025, B2 - 0.24, 1.12, s * 0.838);
    g.tube([v3(F + 0.2, 1.36, s * 0.8), v3(F + 0.02, 1.42, s * 0.96)], 0.012, 6);
    g.rbox(0.05, 0.3, 0.16, F, 1.34, s * 1.0, 0.024);
  }
  g.use('paint', DARK);
  g.rbox(0.12, 0.2, 1.68, F + 0.03, 0.36, 0, 0.05);
  g.box(0.012, 0.11, 0.8, F - 0.004, 0.86, 0);
  g.use('metal', GALV);
  for (let i = 0; i < 3; i++) g.box(0.014, 0.008, 0.78, F - 0.008, 0.83 + i * 0.03, 0);
  for (const s of [-1, 1]) {
    g.use('inox', rgb(0xc8ccd0));
    g.box(0.02, 0.15, 0.27, F - 0.002, 0.86, s * 0.56);
    g.use('glass', [1, 1, 1]);
    g.box(0.02, 0.15, 0.27, F - 0.012, 0.86, s * 0.56);
    g.use('paint', rgb(0xc8641e));
    g.box(0.02, 0.05, 0.27, F - 0.002, 0.745, s * 0.56);
    g.use('metal', DARK);
    g.at(F + 0.06, 1.31, s * 0.3, 0, () => g.tube([v3(0, 0, 0), v3(0.06, 0.1, -0.3), v3(0.14, 0.26, -0.36)], 0.006, 4));
  }
  g.use('paint', rgb(0xe8e8e2));
  g.box(0.008, 0.11, 0.33, F - 0.035, 0.46, 0);
  // 조리실 상자: 손님 쪽 벽은 아래와 위, 양옆만 막히고 가운데가 열려 있다
  const X0 = -1.02,
    X1 = 2.5,
    cx = (X0 + X1) / 2,
    L = X1 - X0,
    y0 = 0.72,
    H = 2.86;
  g.use('paint', MUSTARD);
  g.box(L, 0.08, 1.8, cx, y0, 0);
  g.box(L, H - y0, 0.05, cx, (H + y0) / 2, -0.88, { seg: 0.35 });
  for (const x of [X0, X1]) g.box(0.05, H - y0, 1.76, x, (H + y0) / 2, 0, { seg: 0.35 });
  g.rbox(L + 0.08, 0.1, 1.88, cx, H, 0, 0.05, { seg: 0.4 }, 0.04);
  g.box(L, 0.5, 0.05, cx, 0.99, 0.88, { seg: 0.3 });
  g.box(L, 0.18, 0.05, cx, H - 0.09, 0.88, { seg: 0.3 });
  for (const [a, b] of [
    [X0, -0.72],
    [2.14, X1],
  ])
    g.box(b - a, 1.46, 0.05, (a + b) / 2, 1.96, 0.88, { seg: 0.3 });
  g.use('paint', CREAM);
  g.box(L + 0.01, 0.09, 0.012, cx, 0.8, 0.91);
  g.box(L + 0.01, 0.05, 0.012, cx, 1.22, 0.91);
  g.use('metal', GALV);
  for (const x of [X0, X1]) for (const z of [-0.9, 0.9]) g.box(0.04, H - y0 + 0.04, 0.04, x, (H + y0) / 2, z);
  g.sign('truckBelly', 2.9, 0.36, cx, 1.01, 0.912, 0.12);
  g.sign('truckMenu', 0.3, 0.48, 2.32, 1.9, 0.912, 0.7);
  g.sign('hot', 0.13, 0.13, -0.87, 1.5, 0.912);
  // 들어올린 덮개와 아래쪽 등
  g.at(
    0.71,
    H - 0.17,
    0.92,
    0,
    () => {
      g.use('paint', CREAM);
      g.box(2.9, 0.035, 1.12, 0, 0, 0.56, { seg: 0.3 });
      g.use('metal', GALV);
      for (const x of [-1.44, 1.44]) g.box(0.03, 0.06, 1.12, x, -0.01, 0.56);
      g.box(2.9, 0.06, 0.03, 0, -0.01, 1.12);
      for (let i = 0; i < 17; i++) {
        g.use('cloth', i % 2 ? rgb(0xd8d0bc) : rgb(0xa83e24));
        const x = -1.36 + i * 0.17;
        g.grid(4, 3, (u, v) => [
          v3(x + (0.5 - u) * -0.17, -0.03 - v * (0.16 + 0.05 * Math.sin(u * Math.PI)), 1.14 + 0.012 * Math.sin(v * 5 + i)),
          v3(0, 0.1, 1),
          u * 0.17,
          v * 0.2,
        ]);
        g.grid(4, 3, (u, v) => [
          v3(x + (u - 0.5) * -0.17, -0.03 - v * (0.16 + 0.05 * Math.sin(u * Math.PI)), 1.132 + 0.012 * Math.sin(v * 5 + i)),
          v3(0, 0, -1),
          u * 0.17,
          v * 0.2,
        ]);
      }
      g.glow(GLOW.always, 5, WARM, () => {
        for (const z of [0.36, 0.86]) g.box(2.6, 0.015, 0.03, 0, -0.028, z, {}, 't');
      });
    },
    -0.2,
  );
  for (const x of [-0.7, 2.12]) {
    g.use('metal', GALV);
    g.tube([v3(x, 2.1, 0.9), v3(x, 2.52, 1.42)], 0.012, 6);
    g.tube([v3(x, 2.52, 1.42), v3(x, 2.83, 1.8)], 0.008, 6);
  }
  g.sign('truck', 2.7, 0.44, 0.71, 3.2, 0.72, 1.0);
  g.use('metal', DARK);
  g.box(2.78, 0.5, 0.06, 0.71, 3.2, 0.685);
  for (const x of [-0.4, 1.8]) g.box(0.04, 0.2, 0.04, x, 2.98, 0.66);
  // 접이 선반과 조리대, 안쪽 벽
  g.use('inox', rgb(0xb4b6b6));
  g.box(2.84, 0.03, 0.36, 0.71, 1.25, 1.08, { seg: 0.3 });
  g.box(2.84, 0.04, 0.6, 0.71, 1.24, 0.56, { seg: 0.3 });
  g.use('metal', GALV);
  for (const x of [-0.5, 0.7, 1.9]) g.tube([v3(x, 1.0, 0.92), v3(x, 1.23, 1.2)], 0.01, 5);
  g.use('paint', rgb(0xe6dcc2));
  g.box(L - 0.06, 1.9, 0.02, cx, 1.76, -0.84, { seg: 0.35 });
  g.use('inox', rgb(0x9fa2a2));
  g.box(2.4, 0.03, 0.26, 0.7, 1.95, -0.7, { seg: 0.3 });
  g.box(2.4, 0.03, 0.26, 0.7, 2.3, -0.7, { seg: 0.3 });
  g.box(1.1, 0.24, 0.5, 0.2, 2.6, -0.2);
  const r = rng(91);
  for (let i = 0; i < 15; i++) {
    g.signCyl(i % 3 ? `cup${i % 12}` : `can${i % 12}`, 0.05, 0.062, 0.12 + r() * 0.05, -0.4 + i * 0.16, 1.966, -0.7, 10, r() * 6);
    if (i % 2) {
      g.use('paint', rgb([0xd8d2c0, 0xb8452c, 0x3f7a5a, 0xd9a441][i % 4]));
      g.rbox(0.16, 0.13 + r() * 0.08, 0.16, -0.4 + i * 0.16, 2.316, -0.7, 0.02);
    }
  }
  g.glow(GLOW.always, 4.5, rgb(0xffe0b0), () => {
    for (const z of [-0.4, 0.35]) g.box(2.5, 0.02, 0.04, 0.7, 2.79, z, {}, 't');
  });
  // 붕어빵 틀, 어묵 통, 물어묵 꼬치, 봉투, 휴지
  g.use('metal', rgb(0x1a1a1c));
  g.box(0.86, 0.12, 0.4, -0.05, 1.32, 0.56);
  for (let i = 0; i < 6; i++) {
    g.use('metal', i % 3 === 1 ? rgb(0x3a3532) : rgb(0x232326));
    g.rbox(0.13, 0.035, 0.34, -0.4 + i * 0.14, 1.375, 0.56, 0.03, {}, 0.02);
    g.use('metal', GALV);
    g.box(0.014, 0.014, 0.14, -0.4 + i * 0.14, 1.4, 0.79);
  }
  const fish = (x: number, y: number, z: number, ry: number) =>
    g.at(x, y, z, ry, () => {
      g.use('paint', rgb(r() < 0.5 ? 0xb5702a : 0xc4853a));
      g.grid(10, 6, (u, v) => {
        const a = u * 6.283,
          b = v * Math.PI,
          R = Math.sin(b);
        return [
          v3(-Math.cos(b) * 0.062, 0.018 + Math.sin(a) * R * 0.018, Math.cos(a) * R * 0.034),
          v3(-Math.cos(b) * 0.3, Math.sin(a) * R, Math.cos(a) * R * 0.5),
          0,
          0,
        ];
      });
      g.hexa([
        v3(0.05, 0.006, -0.008),
        v3(0.095, 0.004, -0.034),
        v3(0.095, 0.004, 0.034),
        v3(0.05, 0.006, 0.008),
        v3(0.05, 0.03, -0.008),
        v3(0.095, 0.022, -0.034),
        v3(0.095, 0.022, 0.034),
        v3(0.05, 0.03, 0.008),
      ]);
    });
  g.use('inox', rgb(0xa8aaaa));
  g.box(0.56, 0.02, 0.3, 0.76, 1.275, 0.62);
  g.box(0.56, 0.26, 0.01, 0.76, 1.4, 0.47);
  for (let i = 0; i < 13; i++) fish(0.55 + (i % 5) * 0.105, 1.285 + Math.floor(i / 5) * 0.034, 0.56 + (i % 2) * 0.09, 1.4 + r() * 0.4);
  g.use('inox', rgb(0xb0b2b2));
  g.box(0.62, 0.2, 0.42, 1.5, 1.36, 0.56, {}, 't');
  g.use('paint', rgb(0xb08a4e));
  g.box(0.58, 0.01, 0.38, 1.5, 1.43, 0.56);
  for (let i = 0; i < 16; i++) {
    const x = 1.27 + (i % 8) * 0.066,
      z = 0.47 + Math.floor(i / 8) * 0.18;
    g.use('wood', rgb(0xd0b080));
    g.at(x, 1.38, z, 0, () => g.cyl(0.004, 0.004, 0.24, 0, 0, 0, 4), (r() - 0.5) * 0.5, (r() - 0.5) * 0.5);
    g.use('paint', rgb(0xd9b878));
    g.rbox(0.035, 0.05, 0.05, x, 1.41, z, 0.012);
  }
  for (let i = 0; i < 3; i++) {
    g.use('paint', rgb([0xb8331f, 0xd8a22c, 0x3a2a1c][i]));
    g.cyl(0.028, 0.026, 0.15, 1.98 + i * 0.07, 1.265, 1.12, 10);
    g.cyl(0.012, 0.005, 0.05, 1.98 + i * 0.07, 1.415, 1.12, 8);
  }
  g.use('paint', rgb(0xe9e4d6));
  g.rbox(0.13, 0.08, 0.1, -0.5, 1.265, 1.1, 0.015);
  g.signCyl('cup4', 0.036, 0.045, 0.11, 0.25, 1.265, 1.12, 12, 1);
  g.signCyl('cup1', 0.036, 0.045, 0.11, 0.36, 1.265, 1.08, 12, 2);
  g.sign('hot', 0.1, 0.1, 1.5, 1.36, 0.772);
  {
    const p = out(TRUCK, 1.5, 1.45, 0.56),
      q = out(TRUCK, -0.05, 1.42, 0.56);
    STEAM.push([p.x, p.y, p.z, 1.3], [q.x, q.y, q.z, 0.6]);
  }
  // 뒤쪽: 문, 발판, 가스통, 발전기 대신 전기 연결선
  g.use('paint', rgb(0xb47f28));
  g.box(0.02, 1.9, 0.72, X1 + 0.032, 1.78, -0.3);
  g.use('metal', GALV);
  g.box(0.04, 0.03, 0.14, X1 + 0.05, 1.7, 0.0);
  g.box(0.4, 0.03, 0.8, X1 + 0.22, 0.4, -0.3);
  g.use('paint', rgb(0x7a8086));
  g.cyl(0.16, 0.16, 0.62, X1 + 0.24, 0.42, 0.56, 16);
  g.cyl(0.14, 0.05, 0.08, X1 + 0.24, 1.04, 0.56, 16);
  for (const s of [-1, 1]) {
    g.use('paint', rgb(0x8c1f16));
    g.box(0.02, 0.24, 0.1, X1 + 0.03, 0.86, s * 0.82);
  }
  g.use('paint', rgb(0xc8641e));
  g.tube(
    Array.from({ length: 12 }, (_, i) => v3(X1 + 0.1 + i * 0.12, i < 2 ? 0.7 - i * 0.6 : 0.014, -0.7 - Math.sin(i * 0.8) * 0.2 - i * 0.05)),
    0.012,
    5,
  );
  for (const x of [-0.6, 2.2])
    for (const s of [-1, 1]) {
      g.use('metal', GALV);
      g.cyl(0.025, 0.025, 0.4, x, 0.03, s * 0.78, 8, {}, false);
      g.box(0.16, 0.03, 0.16, x, 0.015, s * 0.78);
    }
}

/** 커피 매대: 나무 널을 두른 작은 상자, 앞이 열려 있다 */
function kiosk(g: Geo) {
  const W = 2.5,
    D = 1.9,
    H = 2.5;
  g.use('conc', rgb(0x77746e));
  g.box(W + 0.5, 0.1, D + 0.5, 0, 0.05, 0, { seg: 0.5 }, 'b');
  g.use('metal', DARK);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.08, H, 0.08, (x * W) / 2, 0.1 + H / 2, (z * D) / 2, { seg: 0.5 });
  const r = rng(17),
    slat = (w: number, x: number, z: number, ry: number, y0: number, y1: number) =>
      g.at(x, 0, z, ry, () => {
        const n = Math.round((y1 - y0) / 0.115);
        for (let i = 0; i < n; i++) {
          const k = 0.8 + r() * 0.4;
          g.use('wood', WOOD.map((v) => v * k) as RGB);
          g.box(w, 0.104, 0.024, 0, y0 + (i + 0.5) * 0.115, 0.012, { seg: 0.35 });
        }
        g.use('paint', rgb(0x1a1613));
        g.box(w, y1 - y0, 0.03, 0, (y0 + y1) / 2, -0.02, { seg: 0.5 });
      });
  slat(W - 0.08, 0, D / 2 - 0.02, 0, 0.1, 1.06);
  slat(D - 0.08, W / 2 - 0.02, 0, Math.PI / 2, 0.1, 2.56);
  slat(D - 0.08, -W / 2 + 0.02, 0, -Math.PI / 2, 0.1, 2.56);
  slat(W - 0.08, 0, -D / 2 + 0.02, Math.PI, 0.1, 2.56);
  g.use('metal', rgb(0x2b3634));
  g.box(W + 0.7, 0.12, D + 1.3, 0, H + 0.16, 0.32, { seg: 0.4 });
  g.box(W + 0.74, 0.05, D + 1.34, 0, H + 0.245, 0.32);
  g.use('wood', WOOD);
  g.box(W + 0.6, 0.02, D + 1.2, 0, H + 0.09, 0.32, { seg: 0.4 });
  g.use('wood', rgb(0x9c7550));
  g.box(W + 0.16, 0.05, 0.5, 0, 1.1, D / 2 + 0.06, { seg: 0.3 });
  g.use('metal', DARK);
  g.box(2.2, 0.46, 0.06, 0, H + 0.52, D / 2 + 0.7);
  for (const x of [-0.9, 0.9]) g.box(0.03, 0.2, 0.03, x, H + 0.3, D / 2 + 0.66);
  g.sign('coffee', 2.14, 0.41, 0, H + 0.52, D / 2 + 0.732, 1.0);
  g.use('paint', rgb(0xd8cdb6));
  g.box(W - 0.14, 1.5, 0.02, 0, 1.82, -D / 2 + 0.06, { seg: 0.3 });
  g.use('wood', rgb(0x7a573c));
  for (const y of [1.62, 2.02]) g.box(W - 0.3, 0.03, 0.24, 0, y, -D / 2 + 0.2, { seg: 0.3 });
  for (let i = 0; i < 16; i++) {
    const x = -1.0 + i * 0.135;
    if (i % 5 !== 3) {
      g.use('paint', rgb([0xe8e2d2, 0x8a5a38, 0xe8e2d2, 0x37514a][i % 4]));
      g.cyl(0.036, 0.042, 0.1, x, 1.636, -D / 2 + 0.2, 12);
    }
    g.use('paint', rgb([0x4a2e1e, 0xb89058, 0x2f4a42][i % 3]));
    if (i % 2) g.rbox(0.11, 0.22, 0.07, x, 2.036, -D / 2 + 0.18, 0.015);
  }
  g.sign('coffeeMenu', 0.5, 0.8, 0.88, 1.86, D / 2 - 0.06, 0.45);
  // 에스프레소 기계, 원두 통, 컵 더미, 매대 위 등
  g.at(-0.4, 1.125, 0.55, Math.PI, () => {
    g.use('inox', rgb(0xb8babc));
    g.rbox(0.72, 0.36, 0.42, 0, 0.06, 0, 0.05, { seg: 0.2 });
    g.use('metal', DARK);
    g.box(0.68, 0.06, 0.4, 0, 0.03, 0.02);
    g.box(0.6, 0.16, 0.02, 0, 0.24, 0.215);
    for (const x of [-0.17, 0.17]) {
      g.use('inox', GALV);
      g.cyl(0.035, 0.035, 0.05, x, 0.18, 0.26, 12);
      g.use('metal', DARK);
      g.box(0.02, 0.02, 0.12, x, 0.18, 0.34);
    }
    g.use('paint', rgb(0xe8e2d2));
    for (let i = 0; i < 8; i++) g.cyl(0.03, 0.038, 0.05, -0.27 + i * 0.077, 0.43, 0, 10);
  });
  g.use('paint', rgb(0xe8e2d2));
  for (let i = 0; i < 2; i++) g.cyl(0.034, 0.045, 0.34 - i * 0.1, 0.28 + i * 0.12, 1.126, 0.86, 12);
  g.use('paint', rgb(0x4a2c1a));
  g.cyl(0.07, 0.07, 0.17, 0.62, 1.126, 0.62, 16);
  g.use('glass', [1, 1, 1]);
  g.cyl(0.075, 0.075, 0.22, 0.62, 1.126, 0.62, 16);
  g.signCyl('cup1', 0.032, 0.042, 0.1, 0.05, 1.126, 1.12, 14, 1);
  g.use('paint', rgb(0x241510));
  g.cyl(0.043, 0.041, 0.012, 0.05, 1.226, 1.12, 14);
  {
    const p = out(KIOSK, -0.4, 1.55, 0.55);
    STEAM.push([p.x, p.y, p.z, 0.7]);
  }
  for (const x of [-0.75, 0, 0.75]) {
    g.use('metal', DARK);
    g.cyl(0.006, 0.006, 0.36, x, H - 0.28, D / 2 + 0.3, 5, {}, false);
    g.cyl(0.11, 0.03, 0.12, x, H - 0.4, D / 2 + 0.3, 18, {}, false);
    g.glow(GLOW.always, 9, WARM, () => g.cyl(0.03, 0.045, 0.07, x, H - 0.41, D / 2 + 0.3, 10));
  }
  g.glow(GLOW.always, 5, rgb(0xffdca8), () => g.box(2.1, 0.02, 0.04, 0, H + 0.06, 0, {}, 't'));
  g.use('conc', rgb(0x8a857a));
  for (const s of [-1, 1]) {
    g.cyl(0.2, 0.24, 0.42, s * 1.62, 0, 1.15, 18, { seg: 0.2 });
  }
}
/** 음료 자동판매기: 불 켜진 진열창 */
function vending(g: Geo, x: number, k: number) {
  g.at(x, 0, 0, 0, () => {
    g.use('paint', k ? rgb(0x1f5f8a) : rgb(0xa8321e));
    g.rbox(0.98, 1.83, 0.74, 0, 0.06, 0, 0.03, { seg: 0.35 });
    g.use('metal', DARK);
    g.box(0.92, 0.07, 0.68, 0, 0.035, 0);
    g.sign(`vend${k}`, 0.9, 1.7, 0, 1.0, 0.374, 0.95);
    g.use('glass', [1, 1, 1]);
    g.box(0.84, 0.92, 0.01, 0, 1.36, 0.388);
    g.use('metal', DARK);
    g.box(0.56, 0.16, 0.02, -0.08, 0.32, 0.38);
    g.use('inox', GALV);
    g.box(0.6, 0.02, 0.03, -0.08, 0.41, 0.385);
    g.box(0.1, 0.16, 0.015, 0.36, 0.72, 0.382);
    g.use('metal', DARK);
    g.box(0.006, 0.05, 0.006, 0.36, 0.75, 0.392);
    g.glow(GLOW.always, 2, rgb(0x60ff90), () => g.box(0.05, 0.02, 0.005, 0.36, 0.66, 0.39));
  });
}
/** 배달존: 표지 기둥과 번호 붙은 선반 */
function delivery(g: Geo) {
  g.use('metal', rgb(0x3a4248));
  for (const x of [-0.85, 0.85]) for (const z of [-0.24, 0.24]) g.box(0.05, 2.1, 0.05, x, 1.05, z, { seg: 0.5 });
  g.box(1.95, 0.06, 0.8, 0, 2.13, 0.06, { seg: 0.4 });
  g.use('wood', rgb(0x9a7450));
  for (const y of [0.32, 0.86, 1.4]) g.box(1.66, 0.03, 0.46, 0, y, 0, { seg: 0.3 });
  g.use('metal', GALV);
  g.box(1.7, 1.2, 0.015, 0, 0.98, -0.25, { seg: 0.4 });
  for (const x of [-0.28, 0.28]) g.box(0.02, 1.1, 0.44, x, 0.88, 0);
  g.glow(GLOW.always, 4, rgb(0xffe6c0), () => g.box(1.5, 0.015, 0.04, 0, 2.09, 0.3, {}, 't'));
  g.use('metal', DARK);
  g.box(1.9, 0.44, 0.05, 0, 2.42, 0.36);
  g.sign('delivery', 1.84, 0.39, 0, 2.42, 0.387, 0.9);
  const bag = (x: number, y: number, w: number, h: number, c: number) => {
    g.use('paint', rgb(c));
    g.rbox(w, h, 0.22, x, y, 0.02, 0.03, {}, 0.02);
    g.tube(
      [
        v3(x - 0.06, y + h - 0.01, 0.02),
        v3(x - 0.04, y + h + 0.07, 0.02),
        v3(x + 0.04, y + h + 0.07, 0.02),
        v3(x + 0.06, y + h - 0.01, 0.02),
      ],
      0.006,
      5,
    );
  };
  bag(-0.56, 0.875, 0.26, 0.22, 0xd8d2c4);
  bag(0.52, 0.875, 0.3, 0.18, 0xc8582c);
  bag(0.02, 1.415, 0.24, 0.2, 0xe2ddd0);
  bag(0.6, 0.335, 0.34, 0.24, 0x2f6a56);
  g.sign('deliveryNote', 0.5, 0.34, 0.0, 0.62, -0.238);
}
/** 둥근 접이 탁자와 플라스틱 의자 */
function round(g: Geo, x: number, z: number, n: number, i: number) {
  const r = rng(300 + i * 7);
  g.at(x, 0, z, r() * 6, () => {
    g.use('inox', rgb(0xa9acae));
    g.cyl(0.43, 0.43, 0.018, 0, 0.7, 0, 36, { seg: 0.2 });
    g.use('metal', GALV);
    g.tube(
      Array.from({ length: 33 }, (_, k) => v3(Math.cos(k * 0.19635) * 0.43, 0.709, Math.sin(k * 0.19635) * 0.43)),
      0.012,
      6,
    );
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.4;
      g.tube([v3(Math.cos(a) * 0.36, 0.01, Math.sin(a) * 0.36), v3(-Math.cos(a) * 0.1, 0.7, -Math.sin(a) * 0.1)], 0.012, 6);
    }
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + r() * 0.6,
        d = 0.66 + r() * 0.16;
      g.at(Math.cos(a) * d, 0, Math.sin(a) * d, r() * 6, () => {
        g.use('paint', rgb([0x3a5878, 0x94473a, 0x41607c, 0x3f6656][(i + k) % 4]));
        g.cyl(0.155, 0.145, 0.03, 0, 0.41, 0, 22);
        g.cyl(0.165, 0.155, 0.05, 0, 0.37, 0, 22, {}, false);
        for (let q = 0; q < 4; q++) {
          const b = q * 1.5708 + 0.785;
          g.strut(
            v3(Math.cos(b) * 0.19, 0, Math.sin(b) * 0.19),
            v3(Math.cos(b) * 0.13, 0.38, Math.sin(b) * 0.13),
            0.045,
            0.018,
            0.06,
            0.018,
            v3(-Math.sin(b), 0, Math.cos(b)),
          );
        }
      });
    }
    if (i !== 2) {
      g.signCyl(`cup${(i * 5 + 1) % 12}`, 0.04, 0.052, 0.09, 0.12, 0.719, 0.08, 14, r() * 6);
      g.signCyl(`can${(i * 3 + 2) % 12}`, 0.031, 0.031, 0.12, -0.15, 0.719, 0.1, 12, r() * 6);
      g.use('paint', rgb(0xe4ddcb));
      g.rbox(0.17, 0.02, 0.12, -0.02, 0.719, -0.15, 0.015);
      g.use('paint', rgb(0xba7430));
      for (let k = 0; k < 3; k++) g.rbox(0.045, 0.03, 0.09, -0.07 + k * 0.05, 0.735, -0.15, 0.02);
    }
  });
}
/** 기둥 넷을 잇는 전구 줄 */
function festoon(g: Geo, lights: Light[]) {
  for (const [x, z] of POLES) {
    g.use('conc', rgb(0x6d6b67));
    g.rbox(0.44, 0.3, 0.44, x, 0, z, 0.05, { seg: 0.2 });
    g.use('wood', rgb(0x6d4c33));
    g.box(0.09, 3.3, 0.09, x, 1.7, z, { seg: 0.4 });
    g.use('metal', DARK);
    g.tube([v3(x, 3.28, z), v3(x, 3.42, z)], 0.015, 6);
  }
  const line = (a: [number, number], b: [number, number], sag: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(L / 0.62),
      P = (t: number) => v3(a[0] + (b[0] - a[0]) * t, 3.38 - sag * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t);
    g.use('metal', rgb(0x121214));
    g.tube(
      Array.from({ length: 17 }, (_, i) => P(i / 16)),
      0.007,
      5,
    );
    for (let i = 1; i < n; i++) {
      const p = P(i / n);
      g.use('metal', rgb(0x121214));
      g.cyl(0.016, 0.02, 0.05, p.x, p.y - 0.055, p.z, 7);
      g.glow(GLOW.always, 7, WARM, () => {
        g.cyl(0.024, 0.017, 0.026, p.x, p.y - 0.081, p.z, 8, {}, false);
        g.cyl(0.01, 0.024, 0.022, p.x, p.y - 0.103, p.z, 8);
      });
      if (i % 3 === 1) lights.push({ basis: 'store', pos: v3(p.x, p.y - 0.13, p.z), dir: v3(0, -1, 0), power: 1.5, n: 0.4, range: 13 });
    }
  };
  line(POLES[0], POLES[1], 0.4);
  line(POLES[1], POLES[2], 0.3);
  line(POLES[2], POLES[3], 0.42);
  line(POLES[3], POLES[0], 0.4);
  line(POLES[0], POLES[2], 0.5);
  line(POLES[1], POLES[3], 0.5);
}
