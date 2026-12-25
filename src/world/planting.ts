/** 관목과 억새 무리의 자리. 바닥 구역 지도를 보고 정한다. */
import { rng } from '../core/rng';
import { zoneAt } from './zones';

/** x, z, 크기, 돌린 각, 색 씨앗 */
export type Plant = [number, number, number, number, number];
export function planting(): { shrubs: Plant[]; pampas: Plant[]; bank: Plant[] } {
  const r = rng(2611),
    shrubs: Plant[] = [],
    pampas: Plant[] = [];
  const far = (l: Plant[], x: number, z: number, d: number) => l.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
  const fill = (x0: number, x1: number, z0: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0),
        z = z0 + r() * (z1 - z0);
      if (zoneAt(x, z)[3] > 0.28 && far(shrubs, x, z, 0.62)) shrubs.push([x, z, 0.36 + r() * 0.2, r() * 6.28, r()]);
    }
  };
  fill(-32.5, -29, -46, -36, 160);
  fill(-19, -15.5, -46, -36, 160);
  fill(-57, -54, -33, -26, 90);
  fill(-43.5, -40.5, -33, -26, 90);
  fill(-33, -25, -17.5, -13, 130);
  fill(-1, 5, -18, -13, 110);
  fill(-67, -61, -16, -11.5, 120);
  // 억새: 잔디 가장자리에 몇 무리씩 모아 심는다
  for (const [cx, cz, R, n] of [
    [-24.2, -20.4, 1.8, 6],
    [-59.5, -19.2, 2, 6],
    [8.9, -13.6, 1.6, 5],
    [30.6, -11.8, 1.6, 5],
    [10.2, 8.6, 1.4, 4],
    [-60.6, 1.8, 1.6, 4],
    [-20, -33.2, 1.3, 4],
    [-28.4, -32.8, 1.3, 4],
    [38, -12.4, 1.8, 5],
    [-83, -17.6, 1.6, 5],
    [18.4, -20.6, 1.4, 4],
  ] as const)
    for (let i = 0, k = 0; i < 60 && k < n; i++) {
      const x = cx + (r() - 0.5) * 2 * R,
        z = cz + (r() - 0.5) * 2 * R;
      if (zoneAt(x, z)[0] > 0.35 && far(pampas, x, z, 0.7)) {
        pampas.push([x, z, 0.75 + r() * 0.4, r() * 6.28, r()]);
        k++;
      }
    }
  // 제방 비탈의 낮은 관목. 두 줄로 길게 모아 심는다
  const bank: Plant[] = [];
  for (let i = 0; i < 420; i++) {
    const x = -73 + r() * 120,
      row = Math.floor(r() * 2),
      z = (row ? -54.6 : -49.4) + Math.sin(x * 0.21 + row * 2) * 0.9 + (r() - 0.5) * 1.5;
    if (Math.sin(x * 0.16 + row * 2.4) < -0.1 || Math.abs(x + 24) < 5 || Math.abs(x + 9) < 2.2 || !far(bank, x, z, 0.85)) continue;
    bank.push([x, z, 0.5 + r() * 0.32, r() * 6.28, r()]);
  }
  return { shrubs, pampas, bank };
}
