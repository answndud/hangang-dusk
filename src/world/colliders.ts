/** 부딪히는 것들의 바닥 모양. 현장 좌표. */
import { BRIDGE, SHOP, SHORE, STORE, toStore } from './layout';
import { MATS, RULE, SWING, TENTS } from './east';
import { DELIVERY, KIOSK, POLES, ROUNDS, TRUCK, VEND } from './food';
import { MORE_TREES, TREES } from './plants';
import { planting } from './planting';
import { BENCHES, BOLLARDS, CCTV, GUIDES, LAMPS, LITTER, PARK_SIGN, RACK, WALLS } from './props';
import { BLOCK_Z, PERGOLA, TOILET, WATER } from './rear';
import { DECKS, FLOODS, GYM, JANGGI, UNDER_BENCHES } from './under';
import { BINS, TABLES } from './yard';
import { COURT, GATE, MOON, curve } from './zones';

interface Box {
  x: number;
  z: number;
  hw: number;
  hd: number;
  c: number;
  s: number;
}
const boxes: Box[] = [],
  circles: [number, number, number][] = [];
const box = (x: number, z: number, w: number, d: number, ry = 0) =>
  boxes.push({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
const inStore = (x: number, z: number, w: number, d: number) => {
  const c = Math.cos(STORE.rot),
    s = Math.sin(STORE.rot);
  box(STORE.x + x * c + z * s, STORE.z - x * s + z * c, w, d, STORE.rot);
  return boxes[boxes.length - 1];
};
/** 편의점 로컬에서 x0~x1, z0~z1을 채우는 상자 */
const span = (x0: number, x1: number, z0: number, z1: number) => inStore((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);
const W = STORE.w / 2,
  D = STORE.d / 2;
// 편의점: 벽 넷, 정면 유리와 기둥, 안의 가구
span(-W - 0.25, SHOP.x0 + 0.02, -D - 0.35, D + 0.3);
span(SHOP.x1 - 0.02, W + 0.25, -D - 0.35, D + 0.3);
span(-W, W, -D - 0.35, SHOP.z0 + 0.02);
span(-W, SHOP.door.x0 + 0.02, SHOP.z1 - 0.06, D + 0.3);
span(SHOP.door.x1 - 0.02, W, SHOP.z1 - 0.06, D + 0.3);
{
  const S = SHOP,
    C = S.counter;
  span(S.fridge.x0 - 0.1, S.fridge.x1 + 0.02, S.z0, S.fridge.z);
  span(S.ramen.x0, S.ramen.x1 + 0.02, S.z0, S.ramen.z);
  for (const z of S.rows.z) span(S.rows.x0 - 0.015, S.rows.x1 + 0.015 + (z > 0 ? 0.1 : 0), z - S.rows.d / 2, z + S.rows.d / 2);
  span(C.x0, S.x1, C.z0, D);
  span(S.micro.x, S.x1, S.micro.z0, C.z0);
  span(S.ramen.x1, S.x1, S.z0, S.micro.z0); // 계산대부터 오른쪽 벽까지는 점원 자리라 통째로 막는다
  span(S.x0, S.low.x, S.fridge.z, S.low.z1);
  span(S.x0, S.riverBar.x, S.riverBar.z0, D);
  span(S.x0, S.bar.x1, S.bar.z0, D);
  for (const [x, z] of S.stools) span(x - 0.13, x + 0.13, z - 0.13, z + 0.13);
}
/** 자동문 두 짝. 밀려난 거리에 따라 자리가 바뀐다 */
const leaves = [-1, 1].map(() => inStore(0, SHOP.door.leafZ, 1, 0.05));
/** open: 한 짝이 옆으로 밀려난 거리(m) */
export function setDoor(open: number) {
  const { x0, x1, leafZ } = SHOP.door,
    mid = (x0 + x1) / 2,
    w = (x1 - x0) / 2;
  leaves.forEach((b, i) => {
    const s = i ? 1 : -1,
      x = mid + s * (w / 2 + open),
      c = Math.cos(STORE.rot),
      k = Math.sin(STORE.rot);
    b.x = STORE.x + x * c + leafZ * k;
    b.z = STORE.z - x * k + leafZ * c;
    b.hw = w / 2;
  });
}
setDoor(0);
/** 딛고 선 바닥의 높이: 매장과 바닥 턱, 문 앞 경사판, 그 밖은 땅 */
export function floorAt(x: number, z: number) {
  const [a, b] = toStore(x, z),
    { z0, z1 } = SHOP.ramp;
  if (Math.abs(a) < W + 0.25 && b > -D - 0.35 && b < z0) return b < D ? SHOP.floor : 0.17;
  return a > SHOP.door.x0 - 0.1 && a < SHOP.door.x1 + 0.1 && b >= z0 && b < z1 ? 0.17 * (1 - (b - z0) / (z1 - z0)) : 0;
}
inStore(W + 0.62, -0.4, 1.3, STORE.d);
inStore(-W - 0.42, 0.05, 0.6, 2.4);
inStore(-3.05, D + 0.62, 2, 0.75);
inStore(3.35, D + 0.5, 1.4, 0.75);
inStore(BINS[0], BINS[1], 2.1, 0.55);
inStore(1.55, D + 1.75, 0.7, 0.65);
inStore(-1.32, D + 0.52, 0.65, 0.45);
inStore(4.75, 1.9, 0.4, 0.5);
TABLES.forEach(([x, z, r]) => box(x, z, 1.85, 1.75, r));
BENCHES.forEach(([x, z, r]) => box(x, z - 0.05, 1.85, 0.6, r));
box(PARK_SIGN[0], PARK_SIGN[1], 2, 0.3, PARK_SIGN[2]);
box(RACK.x, RACK.z + 0.35, RACK.n * 0.62 + 1.6, 2.1, RACK.ry);
TREES.forEach(([x, z]) => box(x, z, 1.75, 1.75));
LAMPS.forEach(([x, z]) => circles.push([x, z, 0.15]));
circles.push([CCTV[0], CCTV[1], 0.1]);
box(-30.5, 18.4, 0.95, 0.35);
box(-70, 18.4, 0.95, 0.35);
for (const s of [-1, 1]) circles.push([BRIDGE.x + s * 8.3, -20, 1.92]);
// 먹거리 자리
{
  const local = (o: { x: number; z: number; ry: number }, x: number, z: number, w: number, d: number) => {
    const c = Math.cos(o.ry),
      s = Math.sin(o.ry);
    box(o.x + x * c + z * s, o.z - x * s + z * c, w, d, o.ry);
  };
  local(TRUCK, 0, 0, 5.5, 2.0);
  local(TRUCK, 0.71, 1.05, 2.9, 0.42);
  local(KIOSK, 0, 0.1, 3.0, 2.6);
  for (const s of [-1.62, 1.62]) local(KIOSK, s, 1.15, 0.46, 0.46);
  local(VEND, 0, 0, 2.05, 0.8);
  local(DELIVERY, 0, 0, 1.8, 0.6);
}
for (const [x, z] of ROUNDS) circles.push([x, z, 0.62]);
for (const [x, z] of POLES) box(x, z, 0.44, 0.44);
box(-39.8, -1.6, 0.66, 0.6, 0.35);
box(-34.9, -9.7, 0.66, 0.6, 0.2);
// 다리 아래
circles.push([COURT.x, COURT.z - 1, 0.32]);
box(COURT.x, COURT.z - 2.55, 13.8, 0.9);
for (const [k, x, z, ry] of GYM)
  if (k === 4) box(x, z, 3.2, 0.2, ry);
  else circles.push([x, z, k === 0 ? 0.8 : 0.62]);
for (const [x, z, ry] of DECKS) box(x, z, 2.66, 1.95, ry);
box(-79.07, 4.6, 0.7, 1.5);
box(-28.2, -14.9, 1.8, 1.2);
box(-106.4, 0.2, 1.4, 0.9);
for (const [x, z] of JANGGI) circles.push([x, z, 0.98]);
for (const [x, z, r] of UNDER_BENCHES) box(x, z, 1.85, 0.6, r);
for (const [x, z] of FLOODS) circles.push([x, z, 0.16]);
box(-89.4, -13.6, 0.85, 0.12, -0.5);
box(-82.4, -5.4, 0.85, 0.12, 0.7);
// 광장 뒤쪽
for (const x of [-1, 0, 1])
  for (const z of [-1, 1]) box(PERGOLA.x + x * (PERGOLA.w / 2 - 0.5), PERGOLA.z + z * (PERGOLA.d / 2 - 0.4), 0.2, 0.2);
for (const x of [-2, 1]) box(PERGOLA.x + x, PERGOLA.z - 0.95, 1.85, 0.6);
box(PERGOLA.x + 3.05, PERGOLA.z + 0.25, 0.6, 1.85);
for (const s of [-1, 1]) box(TOILET.x + s * (TOILET.w / 2 - 1.85), TOILET.z, 3.8, TOILET.d + 0.1);
box(TOILET.x, TOILET.z - TOILET.d / 2 + 0.5, 2.2, 0.9);
box(WATER[0], WATER[1], 1.2, 0.6, WATER[2]);
box(GATE.x, BLOCK_Z - 0.2, 4.6, 1.3);
// 동쪽
circles.push([MOON.x, MOON.z, 1.3]);
for (const [a0, a1] of [
  [0.2, 1.75],
  [2.35, 3.9],
  [4.5, 5.8],
])
  for (let i = 0; i <= 8; i++) {
    const a = a0 + ((a1 - a0) * i) / 8;
    circles.push([MOON.x + Math.cos(a) * 3.37, MOON.z + Math.sin(a) * 3.37, 0.27]);
  }
for (const [x, z, r] of SWING) box(x, z, 2.5, 1.7, r);
for (const [x, z, r] of TENTS) box(x, z, 1.9, 0.9, r);
for (const [x, z, r] of MATS) box(x, z - 0.9, 1.5, 0.2, r);
box(RULE[0], RULE[1], 1.0, 0.35, RULE[2]);
// 여러 곳의 작은 것들
for (const [x, z] of BOLLARDS) circles.push([x, z, 0.12]);
for (const [x, z] of GUIDES) circles.push([x, z, 0.12]);
for (const [x, z, r] of LITTER) box(x, z, 1.15, 0.52, r);
for (const [p] of WALLS) {
  const c = curve(p, false, 5);
  for (let i = 1; i < c.length; i++) {
    const dx = c[i][0] - c[i - 1][0],
      dz = c[i][1] - c[i - 1][1];
    box((c[i][0] + c[i - 1][0]) / 2, (c[i][1] + c[i - 1][1]) / 2, Math.hypot(dx, dz) + 0.05, 0.48, Math.atan2(-dz, dx));
  }
}
for (const [x, z, k] of MORE_TREES) circles.push([x, z, 0.2 * k]);
{
  const { shrubs } = planting();
  for (const [x, z, k] of shrubs) circles.push([x, z, k * 0.75]);
}

export const WALK = { x0: -106, x1: 40, z0: -34, z1: SHORE.railZ - 0.06 };
const R = 0.27;
/** 걸어간 자리를 물체 밖으로 밀어낸다. 모서리에서는 미끄러진다. */
export function resolve(p: { x: number; z: number }) {
  for (let it = 0; it < 10; it++) {
    const ox0 = p.x,
      oz0 = p.z;
    for (const b of boxes) {
      const dx = p.x - b.x,
        dz = p.z - b.z,
        u = dx * b.c - dz * b.s,
        v = dx * b.s + dz * b.c,
        ox = b.hw + R - Math.abs(u),
        oz = b.hd + R - Math.abs(v);
      if (ox <= 0 || oz <= 0) continue;
      let nu = u,
        nv = v;
      if (ox < oz) nu = Math.sign(u || 1) * (b.hw + R);
      else nv = Math.sign(v || 1) * (b.hd + R);
      p.x = b.x + nu * b.c + nv * b.s;
      p.z = b.z - nu * b.s + nv * b.c;
    }
    for (const [x, z, r] of circles) {
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz);
      if (d < r + R) {
        const k = (r + R) / (d || 1e-6);
        p.x = x + dx * k;
        p.z = z + dz * k;
      }
    }
    p.x = Math.min(WALK.x1, Math.max(WALK.x0, p.x));
    p.z = Math.min(WALK.z1 - R, Math.max(WALK.z0, p.z));
    if (Math.abs(p.x - ox0) + Math.abs(p.z - oz0) < 1e-5) break;
  }
}
