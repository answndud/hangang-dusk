/**
 * 진열대의 상품. 자리와 종류는 한 번만 정하고, 두 가지 모양으로 만든다.
 *  - 멀리서 보는 모양: 그림 한 장과 상자. 빛을 구울 때도 이것을 쓴다.
 *  - 가까이서 보는 모양: 부푼 봉지, 뚜껑 달린 컵, 병과 캔. 빛은 같은 자리의 먼 모양에서 빌려 온다(render/borrow.ts).
 */
import { rng } from '../core/rng';
import { goodsUv } from './goodsMap';
import { type Geo, type MatKey, rgb, v3 } from './geo';
import { SHOP } from './layout';

const F = SHOP.floor,
  WHITE = rgb(0xe6e4dc);
export type Kind = 'pack' | 'box' | 'cup' | 'can';
/** 선반 한 면. at은 놓인 자리와 방향, 상품은 로컬 +Z(dir이 -1이면 -Z)를 본다 */
export interface Shelf {
  at: [number, number, number];
  x0: number;
  x1: number;
  z: number;
  dir: 1 | -1;
  hs: number[];
  dep: number;
  kind: Kind;
  seed: number;
  /** 뒷줄이면 자세히 만들지 않는다 */ back?: boolean;
}
const fz = -3.32; // 뒷벽에 붙은 진열장의 등판
export const FRIDGE_Y = [0.2, 0.55, 0.9, 1.25, 1.6],
  ROW_Y = [0.16, 0.5, 0.82, 1.12],
  RAMEN_Y = [0.25, 0.52, 0.79, 1.06, 1.33, 1.6, 1.87],
  BACK_Y = [0.9, 1.2, 1.5, 1.8];
export const SHELVES: Shelf[] = [
  { at: [0, 0, 0], x0: -4.1, x1: -0.1, z: fz + 0.22, dir: 1, hs: FRIDGE_Y, dep: 0.42, kind: 'can', seed: 11 },
  { at: [0, 0, 0], x0: -4.1, x1: -0.1, z: fz + 0.08, dir: 1, hs: FRIDGE_Y, dep: 0.42, kind: 'can', seed: 11, back: true },
  { at: [0, 0, 0], x0: 0.2, x1: 3.3, z: fz + 0.05, dir: 1, hs: RAMEN_Y, dep: 0.28, kind: 'cup', seed: 13 },
  ...SHOP.rows.z.flatMap((z, i): Shelf[] =>
    ([1, -1] as const).map((dir) => ({
      at: [0, 0, 0],
      x0: SHOP.rows.x0 + 0.02,
      x1: SHOP.rows.x1 - 0.02,
      z: z + dir * 0.03,
      dir,
      hs: ROW_Y,
      dep: 0.32,
      kind: i && dir > 0 ? 'pack' : i || dir > 0 ? 'box' : 'pack',
      seed: 17 + i * 2 + (dir > 0 ? 1 : 0),
    })),
  ),
  {
    at: [SHOP.x0 + 0.02, (SHOP.low.z0 + SHOP.low.z1) / 2, Math.PI / 2],
    x0: -0.62,
    x1: 0.62,
    z: 0,
    dir: 1,
    hs: [0.08, 0.34],
    dep: 0.29,
    kind: 'pack',
    seed: 23,
  },
  { at: [SHOP.x1 - 0.02, 1.55, -Math.PI / 2], x0: -1.45, x1: 1.45, z: 0, dir: 1, hs: BACK_Y, dep: 0.2, kind: 'box', seed: 29 },
];
interface Item {
  kind: Kind;
  id: number;
  x: number;
  y: number;
  z: number;
  dir: 1 | -1;
  dep: number;
  k: number;
  tw: number;
  turn: number;
  back: boolean;
  /** 같은 상품의 첫 자리면 몇 개짜리 줄인지 */ run: number;
}
export const STEP: Record<Kind, number> = { pack: 0.17, box: 0.15, cup: 0.125, can: 0.075 };
const cache = new Map<Shelf, Item[]>();
/** 선반마다 난수를 따로 쓰므로 하나를 고쳐도 다른 선반은 그대로다 */
export function itemsOf(s: Shelf): Item[] {
  let out = cache.get(s);
  if (out) return out;
  cache.set(s, (out = []));
  const r = rng(s.seed * 97),
    step = STEP[s.kind];
  s.hs.forEach((h, k) => {
    let id = Math.floor(r() * 12),
      left = 0,
      n = 0;
    for (let x = s.x0 + step * 0.6; x < s.x1 - step * 0.4; x += step) {
      n = 0;
      if (left-- <= 0) {
        id = (id + 1 + Math.floor(r() * 11)) % 12;
        left = 2 + Math.floor(r() * (s.kind === 'can' ? 5 : 3));
        n = left + 1;
      }
      const gone = r() < 0.05,
        tw = (r() - 0.5) * 0.3,
        dz = r() * 0.022,
        turn = r(),
        slip = r() < 0.12;
      out!.push({
        kind: s.kind,
        id: gone ? -1 : id,
        x: x + (s.kind === 'pack' ? (r() - 0.5) * 0.014 : 0),
        y: F + h + 0.0125,
        z: s.z + s.dir * (s.dep - 0.045 - dz - (slip && s.kind === 'pack' ? 0.08 : 0)),
        dir: s.dir,
        dep: s.dep,
        k,
        tw,
        turn,
        back: !!s.back,
        run: n,
      });
    }
  });
  return out;
}
/** 크기 */
const PACK_W = [0.15, 0.13, 0.165, 0.14],
  PACK_K = [1.4, 1.5, 1.34, 1.46];
export const packSize = (id: number) => {
  const w = PACK_W[id % 4];
  return [w, w * PACK_K[id % 4]] as const;
};
const canH = (id: number) => 0.13 + (id % 3) * 0.045,
  boxH = (k: number) => 0.12 + (k % 2) * 0.05;
/** 상품마다 어느 재질의 몇 번째 정점부터 어디까지인지 */
export type Ranges = Map<MatKey, [number, number]>[];

function each(g: Geo, f: (i: Item) => void): Ranges {
  const out: Ranges = [];
  for (const s of SHELVES)
    g.at(s.at[0], 0, s.at[1], s.at[2], () => {
      for (const i of itemsOf(s)) {
        if (i.id < 0) continue;
        const a = new Map([...g.parts].map(([k, p]) => [k, p.pos.length / 3]));
        f(i);
        const m = new Map<MatKey, [number, number]>();
        for (const [k, p] of g.parts) {
          const b = p.pos.length / 3;
          if (b > (a.get(k) ?? 0)) m.set(k, [a.get(k) ?? 0, b]);
        }
        out.push(m);
      }
    });
  return out;
}
/** 멀리서 보는 모양 */
export function farGoods(g: Geo): Ranges {
  return each(g, (i) => {
    const { id, x, y, z, dir, dep } = i,
      skip = dir > 0 ? 'bs' : 'bn',
      face = dir > 0 ? 0 : Math.PI;
    if (i.kind === 'pack') {
      const [w, h] = packSize(id);
      g.sign(`pack${id}`, w, h, x, y + h / 2, z, 0, 0, face + i.tw);
      g.use('paint', rgb(0x8f7a5c));
      g.box(w * 0.86, h * 0.86, dep * 0.55, x, y + h * 0.43, z - dir * dep * 0.32, {}, skip);
    } else if (i.kind === 'box') {
      const h = boxH(i.k);
      g.sign(`box${id}`, 0.135, h, x, y + h / 2, z, 0, 0, face);
      g.use('paint', rgb(0x8a6a4a));
      g.box(0.133, h, dep * 0.7, x, y + h / 2, z - dir * dep * 0.352, {}, skip);
    } else if (i.kind === 'cup') {
      g.signCyl(`cup${id}`, 0.041, 0.053, 0.105, x, y, z - dir * 0.02, 9, Math.PI + i.tw * 2);
      g.use('paint', WHITE);
      g.cyl(0.056, 0.054, 0.008, x, y + 0.105, z - dir * 0.02, 9);
    } else {
      const h = canH(id);
      g.signCyl(`can${id}`, 0.031, 0.031, h, x, y, z, 8, i.turn * 6);
      g.use('paint', id % 2 ? WHITE : rgb(0x3a6a8a));
      if (id % 3) g.cyl(0.026, 0.012, 0.05, x, y + h, z, 8);
      else g.cyl(0.031, 0.028, 0.01, x, y + h, z, 8);
    }
  });
}
type P2 = [number, number];
/** 돌려 깎은 모양에 그림을 두른다. prof는 [반지름, 높이], v는 그림의 세로 자리(높이 비율) */
export function lathe(
  g: Geo,
  name: string,
  prof: P2[],
  x: number,
  y: number,
  z: number,
  n: number,
  turn = 0,
  y0 = prof[0][1],
  y1 = prof[prof.length - 1][1],
) {
  const [u0, v0, u1, v1] = goodsUv(name),
    m = prof.length - 1;
  g.grid(
    n,
    m,
    (u, v) => {
      const j = Math.round(v * m),
        [r, h] = prof[j],
        a = -u * Math.PI * 2 + turn,
        p = prof[Math.max(0, j - 1)],
        q = prof[Math.min(m, j + 1)],
        dr = q[0] - p[0],
        dh = q[1] - p[1];
      return [
        v3(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r),
        v3(Math.cos(a) * dh, -dr, Math.sin(a) * dh),
        u0 + (u1 - u0) * u,
        v0 + (v1 - v0) * Math.min(1, Math.max(0, (h - y0) / (y1 - y0))),
      ];
    },
    { mat: 'goods', col: [0, 0, 1] },
  );
}
/** 원판에 붙인 그림. 위를 본다 */
export function disc(g: Geo, name: string, r: number, x: number, y: number, z: number, n = 16, turn = 0) {
  const [u0, v0, u1, v1] = goodsUv(name);
  g.grid(
    n,
    1,
    (u, v) => {
      const a = -u * Math.PI * 2 + turn,
        q = 1 - v;
      return [
        v3(x + Math.cos(a) * r * q, y, z + Math.sin(a) * r * q),
        v3(0, 1, 0),
        (u0 + u1) / 2 + (Math.cos(a) * q * (u1 - u0)) / 2,
        (v0 + v1) / 2 - (Math.sin(a) * q * (v1 - v0)) / 2,
      ];
    },
    { mat: 'goods', col: [0, 0, 1] },
  );
}
/** 그림을 붙인 네모판. 로컬 +Z를 본다. part는 그림 안의 일부 [왼쪽, 아래, 오른쪽, 위] */
export function card(
  g: Geo,
  name: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  em = 0,
  part: [number, number, number, number] = [0, 0, 1, 1],
) {
  const [u0, v0, u1, v1] = goodsUv(name);
  g.grid(
    1,
    1,
    (u, v) => [
      v3(x + (u - 0.5) * w, y + (v - 0.5) * h, z),
      v3(0, 0, 1),
      u0 + (u1 - u0) * (part[0] + (part[2] - part[0]) * u),
      v0 + (v1 - v0) * (part[1] + (part[3] - part[1]) * v),
    ],
    { mat: 'goods', col: [em, 0, 1] },
  );
}
/** 공기가 찬 봉지. 위아래는 눌러 붙인 자리라 납작하고, 그 언저리에 잔주름이 진다. 밑면 가운데가 원점 */
export function bag(g: Geo, name: string, w: number, h: number, t: number, nu: number, nv: number, seed = 0) {
  const [u0, v0, u1, v1] = goodsUv(name);
  const S = (u: number, v: number, s: number) => {
    const e = Math.min(v, 1 - v),
      puff = Math.min(1, Math.max(0, (e - 0.055) / 0.3)),
      a = 1 - Math.abs(2 * u - 1) ** 2.6,
      b = Math.sin(puff * 1.5708) ** 0.8,
      fold = Math.exp(-(((e - 0.1) / 0.07) ** 2)) * Math.sin(u * 23 + seed * 7 + v * 3) * 0.0022;
    return v3((u - 0.5) * w * (1 - 0.07 * b), v * h, s * (t * Math.max(0, a) ** 0.75 * b + 0.0008) + fold * a);
  };
  for (const s of [1, -1])
    g.grid(
      nu,
      nv,
      (p, q) => {
        const c = (k: number) => Math.min(1, Math.max(0, k)),
          row = q < 0.5 ? 0.5 * (2 * q) ** 1.35 : 1 - 0.5 * (2 - 2 * q) ** 1.35,
          u = s > 0 ? p : 1 - p,
          e = 0.012;
        const n = S(c(u + e), row, s)
          .sub(S(c(u - e), row, s))
          .cross(S(u, c(row + e), s).sub(S(u, c(row - e), s)))
          .multiplyScalar(s);
        return [S(u, row, s), n, u0 + (u1 - u0) * (s > 0 ? u : 1 - u), v0 + (v1 - v0) * row];
      },
      { mat: 'goods', col: [0, 0, 1] },
    );
}
/** 병과 캔의 옆모습. h는 그림이 둘린 높이 */
const bottle = (h: number, fine: boolean): P2[] =>
  fine
    ? [
        [0.024, 0],
        [0.0295, 0.004],
        [0.031, 0.012],
        [0.031, h * 0.3],
        [0.0298, h * 0.32],
        [0.0298, h * 0.66],
        [0.031, h * 0.68],
        [0.0308, h * 0.8],
        [0.0275, h * 0.88],
        [0.019, h * 0.97],
        [0.0135, h + 0.006],
        [0.0128, h + 0.016],
      ]
    : [
        [0.028, 0],
        [0.031, 0.01],
        [0.031, h * 0.8],
        [0.02, h * 0.96],
        [0.0128, h + 0.012],
      ];
const canProf = (h: number, fine: boolean): P2[] =>
  fine
    ? [
        [0.024, 0],
        [0.0305, 0.007],
        [0.0312, 0.011],
        [0.0312, h - 0.013],
        [0.0285, h - 0.003],
        [0.0272, h],
      ]
    : [
        [0.027, 0],
        [0.0312, 0.009],
        [0.0312, h - 0.012],
        [0.0272, h],
      ];
/** 가까이서 보는 모양 */
export function nearGoods(g: Geo): Ranges {
  const METAL = rgb(0xb9bcbe);
  return each(g, (i) => {
    const { id, x, y, z, dir, dep } = i,
      face = dir > 0 ? 0 : Math.PI;
    if (i.kind === 'pack') {
      const [w, h] = packSize(id),
        n = Math.floor((dep - 0.05) / 0.085);
      for (let k = 0; k < n; k++)
        g.at(
          x + (k ? Math.sin(i.turn * 40 + k) * 0.006 : 0),
          y,
          z - dir * (0.034 + k * 0.085),
          face + i.tw * (k ? 0.5 : 1),
          () => bag(g, `pack${id}`, w, h, 0.036, k ? 4 : 9, k ? 5 : 11, i.turn * 9 + k),
          -0.05 - i.turn * 0.05,
        );
    } else if (i.kind === 'box') {
      // 앞은 그림, 옆과 위는 그림의 가장자리 색을 늘려 쓴다. 깊이 방향으로 두세 개
      const h = boxH(i.k),
        one = 0.062,
        n = Math.min(3, Math.floor((dep * 0.8) / (one + 0.004)));
      for (let k = 0; k < n; k++)
        g.at(x, y, z - dir * (one / 2 + k * (one + 0.004)), face + i.tw * 0.12, () => {
          if (!k) card(g, `box${id}`, 0.135, h, 0, h / 2, one / 2);
          for (const s of [-1, 1])
            g.at((s * 0.135) / 2, 0, 0, (s * Math.PI) / 2, () => card(g, `box${id}`, one, h, 0, h / 2, 0, 0, [0.02, 0, 0.12, 1]));
          g.at(
            0,
            h,
            0,
            0,
            () => {
              card(g, `box${id}`, 0.135, one, 0, 0, 0, 0, [0, 0.93, 1, 0.99]);
              if (!k) {
                g.use('paint', rgb(0x5a4634));
                g.box(0.036, 0.0008, 0.012, 0, 0, 0, {}, 'n');
              }
            },
            -Math.PI / 2,
          );
          if (k) return;
        });
    } else if (i.kind === 'cup') {
      const n = 20,
        zz = z - dir * 0.02;
      lathe(
        g,
        `cup${id}`,
        [
          [0.036, 0],
          [0.0408, 0.0025],
          [0.0522, 0.1],
          [0.0528, 0.103],
        ],
        x,
        y,
        zz,
        n,
        (dir > 0 ? Math.PI : 0) + i.tw * 2,
      );
      g.use('paint', WHITE);
      g.grid(n, 4, (u, v) => {
        const a = -u * 6.28319,
          b = -0.7 + v * 3.6,
          r = 0.0535 + Math.cos(b) * 0.0024;
        return [
          v3(x + Math.cos(a) * r, y + 0.104 + Math.sin(b) * 0.0024, zz + Math.sin(a) * r),
          v3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)),
          u,
          v,
        ];
      });
      disc(g, `lid${id % 4}`, 0.053, x, y + 0.1056, zz, n, i.turn * 6);
    } else {
      const h = canH(id),
        fine = !i.back,
        n = fine ? 18 : 9,
        turn = Math.PI * 0.5 + (i.turn - 0.5) * (i.turn < 0.25 ? 5 : 1.1); // 거의 다 앞을 보게 놓여 있다
      if (id % 3) {
        lathe(g, `can${id}`, bottle(h, fine), x, y, z, n, turn, 0, h + 0.016);
        g.use('paint', [WHITE, rgb(0x2f6f9a), rgb(0xc8452e), rgb(0x2f7a4a)][id % 4]);
        g.cyl(0.0152, 0.0148, 0.017, x, y + h + 0.014, z, fine ? 14 : 8);
        if (fine) {
          g.use('paint', WHITE);
          g.cyl(0.0148, 0.0148, 0.004, x, y + h + 0.009, z, 12, {}, false);
        }
      } else {
        lathe(g, `can${id}`, canProf(h, fine), x, y, z, n, turn, 0, h);
        g.use('inox', METAL);
        g.cyl(0.0272, 0.0268, 0.0025, x, y + h, z, n, {}, false);
        g.cyl(0.0252, 0.0252, 0.0004, x, y + h - 0.0005, z, n);
        if (fine)
          g.at(x, y + h + 0.0012, z, i.turn * 6, () => {
            g.box(0.009, 0.0012, 0.017, 0, 0, 0.004);
            g.cyl(0.0022, 0.0022, 0.001, 0, 0, 0, 6);
          });
      }
    }
  });
}
/** 상품 이름과 값이 적힌 표가 붙을 자리: 같은 상품이 시작되는 곳마다 */
export function tags(g: Geo) {
  for (const s of SHELVES)
    if (!s.back)
      g.at(s.at[0], 0, s.at[1], s.at[2], () => {
        for (const i of itemsOf(s))
          if (i.run && i.id >= 0) {
            const w = 0.062,
              x = Math.min(s.x1 - w / 2, i.x + (STEP[s.kind] * Math.min(i.run - 1, 2)) / 2),
              t = `tag${(i.id * 5 + i.k * 3 + s.seed) % 12}`;
            g.at(x, i.y - 0.0175, s.z + s.dir * (s.dep + 0.0095), s.dir > 0 ? 0 : Math.PI, () => card(g, t, w, 0.034, 0, 0, 0));
          }
      });
}
