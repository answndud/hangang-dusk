/** 편의점 앞마당: 라면 조리기, 나무 테이블, 파라솔, 분리수거함, 메뉴판, 돗자리 묶음. 편의점 로컬 좌표를 쓰는 것과 현장 좌표를 쓰는 것이 섞여 있다. */
import { Geo, rgb, v3, type Light } from './geo';
import { STORE } from './layout';
import { rng } from '../core/rng';

const WOOD = rgb(0x8a6547),
  DARK = rgb(0x2c2f34),
  GALV = rgb(0x9a9ea2);
/** 테이블 자리: x, z, 방향 */
export const TABLES: [number, number, number][] = [
  [-36.6, 5.6, 1.35],
  [-34.9, 10.6, 1.5],
  [-38.3, 11.1, 1.12],
];
/** 분리수거함 묶음의 한가운데 (편의점 로컬) */
export const BINS: [number, number] = [7.15, STORE.d / 2 - 0.1];
/** 김이 나는 곳 (현장 좌표) */
export const STEAM: [number, number, number, number][] = [];

export function yard(g: Geo, lights: Light[]) {
  const D = STORE.d / 2,
    r = rng(77);
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => {
    cooker(g, -3.05, D + 0.62);
    // 아이스크림 냉동고
    g.use('paint', rgb(0xd8dcdc));
    g.box(1.35, 0.78, 0.66, 3.35, 0.5, D + 0.5, { seg: 0.35 });
    g.use('metal', DARK);
    g.box(1.37, 0.05, 0.68, 3.35, 0.91, D + 0.5);
    g.box(1.3, 0.1, 0.6, 3.35, 0.06, D + 0.5);
    g.sign('ice', 0.36, 0.5, 3.0, 0.52, D + 0.835);
    g.sign('iceHead', 0.75, 0.12, 3.6, 0.6, D + 0.835);
    g.use('glass', [1, 1, 1]);
    g.box(1.2, 0.03, 0.56, 3.35, 0.95, D + 0.5);
    // 분리수거함 네 칸: 정면 유리를 가리지 않게 바깥 계단 옆에 둔다
    for (let i = 0; i < 4; i++) {
      const x = BINS[0] + (i - 1.5) * 0.52,
        z = BINS[1];
      g.use('metal', rgb(0x7b8084));
      g.box(0.5, 0.92, 0.5, x, 0.5, z, { seg: 0.35 });
      g.use('metal', rgb(0x55595d));
      g.box(0.52, 0.05, 0.52, x, 0.98, z);
      g.use('paint', rgb(0x0c0c0e));
      g.cyl(0.12, 0.12, 0.006, x, 1.005, z, 14);
      g.box(0.3, 0.11, 0.01, x, 0.82, z + 0.252);
      g.sign(`bin${i}`, 0.34, 0.34, x, 0.5, z + 0.254);
    }
    // 세움 메뉴판
    g.at(1.55, 0, D + 1.75, 0.16, () => {
      for (const s of [1, -1]) {
        g.at(0, 0, 0, s > 0 ? 0 : Math.PI, () =>
          g.at(
            0,
            0,
            0.27,
            0,
            () => {
              g.use('wood', rgb(0x7a5a40));
              g.box(0.66, 0.05, 0.03, 0, 1.12, 0);
              g.box(0.66, 0.05, 0.03, 0, 0.14, 0);
              for (const q of [-0.32, 0.32]) g.box(0.045, 1.14, 0.03, q, 0.57, 0);
              g.sign('menu', 0.6, 0.94, 0, 0.63, 0.004);
              g.use('paint', rgb(0x24302c));
              g.box(0.6, 0.94, 0.012, 0, 0.63, -0.006);
            },
            -0.21,
          ),
        );
      }
    });
    // 돗자리 묶음
    g.use('metal', GALV);
    for (const [x, z] of [
      [-1.62, D + 0.32],
      [-1.02, D + 0.32],
      [-1.62, D + 0.72],
      [-1.02, D + 0.72],
    ])
      g.cyl(0.01, 0.01, 0.62, x, 0.17, z, 5, {}, false);
    for (const y of [0.32, 0.55, 0.78])
      g.tube(
        [v3(-1.62, y, D + 0.32), v3(-1.02, y, D + 0.32), v3(-1.02, y, D + 0.72), v3(-1.62, y, D + 0.72), v3(-1.62, y, D + 0.32)],
        0.007,
        4,
      );
    const mat = [0xb7bcc4, 0x3f7a9a, 0xc25a3a, 0xd8b04a, 0x4a8a62, 0xb7bcc4, 0x8a5a9a, 0xc4c8cc, 0x3f6a9a];
    mat.forEach((c, i) => {
      const x = -1.5 + (i % 3) * 0.18,
        z = D + 0.4 + Math.floor(i / 3) * 0.12;
      g.at(
        x,
        0.19,
        z,
        r() * 6,
        () => {
          g.use('paint', rgb(c));
          g.cyl(0.055, 0.055, 0.86 + r() * 0.1, 0, 0, 0, 10);
          g.use('paint', rgb(0x222222));
          g.cyl(0.057, 0.057, 0.02, 0, 0.3, 0, 10, {}, false);
          g.cyl(0.057, 0.057, 0.02, 0, 0.65, 0, 10, {}, false);
        },
        (r() - 0.5) * 0.12,
        (r() - 0.5) * 0.12,
      );
    });
    g.sign('mat', 0.4, 0.26, -1.32, 0.68, D + 0.732);
    // 음료 상자와 물 상자, 빗자루
    for (let i = 0; i < 5; i++) {
      g.use('paint', rgb([0x3a6fa8, 0xb8402c, 0x3a6fa8, 0x2f7a4a, 0xb8402c][i]));
      g.at(4.75 + (i % 2) * 0.02, 0.0 + i * 0.27, 1.9, (r() - 0.5) * 0.1 + 1.57, () => {
        for (const s of [-1, 1]) {
          g.box(0.46, 0.25, 0.02, 0, 0.13, s * 0.16);
          g.box(0.02, 0.25, 0.32, s * 0.22, 0.13, 0);
        }
        g.box(0.44, 0.02, 0.32, 0, 0.02, 0);
      });
    }
  });
  TABLES.forEach(([x, z, ry], i) => table(g, x, z, ry, i));
  void lights;
}

/** 즉석 라면 조리기: 조리대 위에 두 대, 물 나오는 관과 화면, 차림표 */
function cooker(g: Geo, x: number, z: number) {
  g.at(x, 0, z, 0, () => {
    g.use('inox', rgb(0xb0b2b2));
    g.box(1.9, 0.82, 0.62, 0, 0.44, 0, { seg: 0.3 });
    g.box(1.98, 0.045, 0.7, 0, 0.875, 0.02, { seg: 0.3 });
    g.box(1.98, 0.62, 0.05, 0, 1.2, -0.3, { seg: 0.3 });
    g.use('metal', DARK);
    g.box(1.8, 0.05, 0.56, 0, 0.03, 0);
    for (const s of [-0.48, 0.48]) {
      g.box(0.86, 0.6, 0.012, s, 0.46, 0.313);
      g.use('inox', rgb(0x9da0a0));
      g.box(0.83, 0.57, 0.016, s, 0.46, 0.316, { seg: 0.3 });
      g.use('metal', GALV);
      g.box(0.22, 0.025, 0.03, s, 0.7, 0.335);
      g.use('metal', DARK);
    }
    for (const s of [-0.5, 0.5]) {
      // 몸통, 가열판, 물 나오는 관, 조작판
      g.use('inox', rgb(0xc4c6c6));
      g.box(0.46, 0.09, 0.44, s, 0.94, 0.06, { seg: 0.2 });
      g.use('metal', rgb(0x15161a));
      g.cyl(0.15, 0.15, 0.008, s, 0.986, 0.1, 24);
      g.use('metal', rgb(0x7a2a1c));
      g.tube(
        Array.from({ length: 25 }, (_, i) => v3(s + Math.cos((i / 24) * 6.283) * 0.12, 0.996, 0.1 + Math.sin((i / 24) * 6.283) * 0.12)),
        0.003,
        4,
      );
      g.use('inox', rgb(0xc4c6c6));
      g.box(0.4, 0.44, 0.13, s, 1.2, -0.2, { seg: 0.2 });
      g.tube([v3(s, 1.4, -0.14), v3(s, 1.44, -0.05), v3(s, 1.42, 0.05), v3(s, 1.34, 0.08)], 0.016, 8);
      g.sign('panel', 0.32, 0.22, s, 1.24, -0.133, 0.9);
    }
    // 빗금 난 물받이, 나사, 냉각 틈, 전선과 배수관, 안내 스티커, 쓰레기통 구멍
    g.use('metal', rgb(0x2a2c30));
    for (let i = 0; i < 9; i++) g.box(0.012, 0.004, 0.3, -0.08 + i * 0.02, 0.9, 0.12);
    for (const s of [-0.48, 0.48]) for (let i = 0; i < 6; i++) g.box(0.2, 0.008, 0.004, s, 0.2 + i * 0.022, 0.326);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.box(0.004, 0.01, 0.34, s * 0.951, 0.3 + i * 0.03, 0);
    g.use('metal', GALV);
    for (const a of [-0.88, -0.08, 0.08, 0.88])
      for (const b of [0.2, 0.72]) g.at(a, b, 0.326, 0, () => g.cyl(0.007, 0.007, 0.004, 0, 0, 0, 6), Math.PI / 2);
    for (const s of [-0.94, 0.94])
      for (const y of [0.95, 1.46]) g.at(s * 0.985, y, -0.272, 0, () => g.cyl(0.008, 0.008, 0.005, 0, 0, 0, 6), Math.PI / 2);
    g.use('paint', rgb(0x1a1a1c));
    g.tube([v3(-0.72, 1.3, -0.26), v3(-0.8, 1.6, -0.27), v3(-0.9, 1.9, -0.27)], 0.008, 5);
    g.tube([v3(0.98, 0.35, -0.2), v3(1.05, 0.2, -0.22), v3(1.05, 0.02, -0.3), v3(1.05, 0.02, -0.6)], 0.018, 6);
    g.sign('ramenGuide', 0.34, 0.25, 0, 1.24, -0.272);
    g.sign('hot', 0.12, 0.12, -0.18, 0.62, 0.327);
    g.sign('hot', 0.12, 0.12, 0.78, 0.62, 0.327);
    // 끓고 있는 그릇 하나
    g.use('paint', rgb(0xe4ddc8));
    g.cyl(0.085, 0.115, 0.075, 0.5, 0.995, 0.1, 18, {}, false);
    g.use('paint', rgb(0xa8441c));
    g.cyl(0.105, 0.105, 0.004, 0.5, 1.052, 0.1, 18);
    // 지붕 간판, 안내
    g.use('metal', DARK);
    for (const s of [-0.94, 0.94]) g.box(0.04, 1.3, 0.04, s, 1.5, -0.28);
    g.box(1.94, 0.42, 0.06, 0, 2.05, -0.28);
    g.sign('ramen', 1.88, 0.37, 0, 2.05, -0.247, 0.95);
    g.use('paint', rgb(0xf0ece0));
    g.cyl(0.05, 0.05, 0.11, -0.02, 0.9, 0.18, 10);
    g.use('wood', rgb(0xc8a878));
    for (let i = 0; i < 9; i++) g.cyl(0.004, 0.004, 0.2, -0.02 + Math.cos(i * 2.4) * 0.025, 0.93, 0.18 + Math.sin(i * 2.4) * 0.025, 4); // 젓가락 통
    for (let i = 0; i < 3; i++) g.signCyl(`cup${i + 3}`, 0.048, 0.062, 0.1, -0.93 + i * 0.0 + i * 0.125, 0.9, -0.14, 12, 1.4);
  });
  const wx = STORE.x + (x + 0.5) * Math.cos(STORE.rot) + (z + 0.1) * Math.sin(STORE.rot),
    wz = STORE.z - (x + 0.5) * Math.sin(STORE.rot) + (z + 0.1) * Math.cos(STORE.rot);
  STEAM[1] = [wx, 1.06, wz, 1];
}

function table(g: Geo, x: number, z: number, ry: number, i: number) {
  const r = rng(i * 13 + 5);
  g.at(x, 0, z, ry, () => {
    const tone = () => WOOD.map((v) => v * (0.8 + r() * 0.4)) as [number, number, number];
    for (let k = 0; k < 5; k++) {
      g.use('wood', tone());
      g.box(1.8, 0.04, 0.142, (r() - 0.5) * 0.012, 0.75 + (r() - 0.5) * 0.004, -0.31 + k * 0.155, { seg: 0.3 });
    }
    for (const s of [-1, 1]) {
      for (const k of [0, 1]) {
        g.use('wood', tone());
        g.box(1.8, 0.04, 0.138, (r() - 0.5) * 0.012, 0.45, s * (0.62 + k * 0.15), { seg: 0.3 });
      }
      g.use('wood', tone());
      for (const q of [-0.62, 0.62]) g.strut(v3(q, 0, s * 0.62), v3(q, 0.73, s * 0.22), 0.05, 0.1, 0.05, 0.1, v3(1, 0, 0), { seg: 0.3 });
    }
    g.use('wood', tone());
    for (const q of [-0.62, 0.62]) {
      g.box(0.05, 0.1, 1.55, q * 1.08, 0.38, 0, { seg: 0.3 });
      g.box(0.05, 0.08, 0.7, q, 0.69, 0, { seg: 0.3 });
    }
    g.use('metal', GALV);
    for (const q of [-0.62, 0.62])
      for (const s of [-1, 1]) {
        g.cyl(0.011, 0.011, 0.006, q, 0.771, s * 0.3, 6);
        g.cyl(0.011, 0.011, 0.006, q, 0.771, s * 0.02, 6);
      }
    if (i === 2) {
      g.use('metal', DARK);
      g.cyl(0.03, 0.03, 0.006, 0, 0.771, 0, 14);
    } else {
      // 조리기 간판을 가리는 자리에는 파라솔을 꽂지 않고 구멍 마개만 둔다
      // 접은 파라솔: 주름진 천
      g.use('metal', GALV);
      g.cyl(0.022, 0.022, 2.72, 0, 0, 0, 10, { seg: 0.4 });
      g.use('conc', rgb(0x6e6c68));
      g.cyl(0.24, 0.2, 0.09, 0, 0, 0, 18, { seg: 0.2 });
      const cloth = [rgb(0x8e3a2c), rgb(0x2c5a5e), rgb(0x8e3a2c)][i],
        prof = (v: number) => {
          const y = [
            [0, 0.085],
            [0.06, 0.12],
            [0.2, 0.105],
            [0.235, 0.088],
            [0.28, 0.112],
            [0.5, 0.098],
            [0.8, 0.06],
            [1, 0.026],
          ];
          let k = 0;
          while (k < y.length - 2 && v > y[k + 1][0]) k++;
          const u = (v - y[k][0]) / (y[k + 1][0] - y[k][0]),
            q = u * u * (3 - 2 * u);
          return y[k][1] + (y[k + 1][1] - y[k][1]) * q;
        };
      const C = (u: number, v: number) => {
        const a = -u * 6.2832,
          f = 0.5 + 0.5 * Math.cos(a * 8 + v * 2.2 + Math.sin(a * 3) * 0.4),
          R = prof(v) * (0.62 + 0.38 * f ** 0.6);
        return v3(Math.cos(a) * R, 1.2 + v * 1.42 - (v < 0.02 ? 0.03 * f : 0), Math.sin(a) * R);
      };
      g.grid(
        64,
        22,
        (u, v) => {
          const p = C(u, v),
            n = C(u + 0.004, v)
              .sub(C(u - 0.004, v))
              .cross(C(u, Math.min(1, v + 0.01)).sub(C(u, Math.max(0, v - 0.01))))
              .normalize();
          return [p, n, u * 0.9, v * 1.42];
        },
        { mat: 'cloth', col: cloth },
      );
      g.use('paint', rgb(0xd8d4c8));
      g.cyl(0.094, 0.094, 0.03, 0, 1.52, 0, 14, {}, false);
      g.use('metal', GALV);
      g.cyl(0.03, 0.004, 0.08, 0, 2.64, 0, 8);
    }
    if (i === 2) {
      // 막 끓인 라면 한 그릇
      const cx = 0.42,
        cz = 0.16;
      g.signCyl('cup2', 0.072, 0.092, 0.085, cx, 0.771, cz, 24, 0.6);
      g.use('paint', rgb(0xf0ebdd));
      g.cyl(0.094, 0.094, 0.007, cx, 0.856, cz, 24, {}, false);
      g.use('paint', rgb(0xa04a1c));
      g.cyl(0.087, 0.087, 0.004, cx, 0.84, cz, 24);
      for (let k = 0; k < 26; k++) {
        const a = r() * 6.3,
          q = r() * 0.055,
          b = r() * 6.3;
        g.use('paint', k % 2 ? rgb(0xe8c477) : rgb(0xd9b062));
        g.tube(
          Array.from({ length: 7 }, (_, j) => {
            const t = j / 6 - 0.5;
            return v3(
              cx + Math.cos(a) * q + Math.cos(b) * t * 0.06 + Math.sin(b) * Math.sin(t * 9) * 0.008,
              0.848 + Math.cos(t * 7) * 0.006 * r(),
              cz + Math.sin(a) * q + Math.sin(b) * t * 0.06 - Math.cos(b) * Math.sin(t * 9) * 0.008,
            );
          }),
          0.0022,
          4,
        );
      }
      g.use('paint', rgb(0x4a8a3a));
      for (let k = 0; k < 9; k++) g.cyl(0.006, 0.006, 0.004, cx + (r() - 0.5) * 0.09, 0.852, cz + (r() - 0.5) * 0.09, 6);
      g.use('paint', rgb(0xe8b23a));
      g.cyl(0.026, 0.02, 0.007, cx + 0.02, 0.85, cz - 0.02, 12);
      g.use('wood', rgb(0xd0b080));
      g.strut(v3(cx - 0.1, 0.87, cz - 0.1), v3(cx + 0.11, 0.872, cz + 0.05), 0.006, 0.006);
      g.strut(v3(cx - 0.09, 0.87, cz - 0.115), v3(cx + 0.12, 0.872, cz + 0.03), 0.006, 0.006);
      g.signCyl('can3', 0.031, 0.031, 0.13, cx - 0.28, 0.771, cz + 0.08, 14, 1);
      g.use('paint', rgb(0xb8babc));
      g.cyl(0.031, 0.027, 0.008, cx - 0.28, 0.901, cz + 0.08, 14);
      g.use('paint', rgb(0xe6e2d6));
      g.box(0.14, 0.012, 0.1, cx - 0.02, 0.777, cz - 0.24);
      const c = Math.cos(ry),
        s = Math.sin(ry);
      STEAM[0] = [x + cx * c + cz * s, 0.86, z - cx * s + cz * c, 0.7];
    }
  });
}
