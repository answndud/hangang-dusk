/** Geo와 구운 빛을 화면에 올릴 메시로 바꾼다. */
import * as THREE from 'three';
import head from '../../assets/bake/light.json';
import { complete, takeBaked } from '../core/assets';
import { forgetClerk, setClerk } from '../world/clerk';
import { Geo, type MatKey, type Part } from '../world/geo';
import { nearGoods } from '../world/goods';
import { STORE, toStore } from '../world/layout';
import { FAR_RANGES } from '../world/site';
import { UNLIT, signature, staticChunks } from '../world/static';
import { Chunked, type Eye, Sorted, layout } from './batch';
import { type Lit, borrow, doorway, redo } from './borrow';
import { glassMaterial, glowMaterial, solidMaterial } from './materials';
import { split } from './planes';
import { expand } from './preview';
import { texturesLater } from './textures';

const mats = new Map<MatKey, THREE.Material>();
export const materialOf = (k: MatKey) => {
  let m = mats.get(k);
  if (!m) mats.set(k, (m = k === 'glow' ? glowMaterial() : k === 'glass' ? glassMaterial() : solidMaterial(k)));
  return m;
};

export type Bake = [Uint8Array, Uint8Array];
export function toBuffer(p: Part, bake?: Bake, index: number[] = p.idx): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(),
    n = p.pos.length / 3,
    nor = new Int8Array(n * 4),
    col = new Float32Array(n * 4); // 4바이트로 맞춰야 GPU가 그대로 읽는다
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++) {
      nor[i * 4 + c] = Math.round(p.nor[i * 3 + c] * 127);
      col[i * 4 + c] = p.col[i * 3 + c];
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
  g.setAttribute('aCol', new THREE.Float16BufferAttribute(col as unknown as number[], 4));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
  if (bake) {
    g.setAttribute('bk0', new THREE.BufferAttribute(bake[0], 4, true));
    g.setAttribute('bk1', new THREE.BufferAttribute(bake[1], 4, true));
  }
  return g;
}
/** 불빛은 작아도 눈에 띈다 */
const BOOST: Partial<Record<MatKey, number>> = { glow: 40, sign: 1.6, glass: 3, goods: 1.6 };

/** 여러 덩어리의 같은 재질을 하나로 잇는다 */
function join(list: { p: Part; x: number; bake?: Bake }[]): { p: Part; bake?: Bake } {
  const out: Part = { pos: [], nor: [], uv: [], col: [], idx: [], prims: [] };
  for (const { p, x } of list) {
    const v = out.pos.length / 3,
      o = out.idx.length;
    for (let i = 0; i < p.pos.length; i += 3) out.pos.push(p.pos[i] + x, p.pos[i + 1], p.pos[i + 2]);
    for (const n of p.nor) out.nor.push(n);
    for (const n of p.uv) out.uv.push(n);
    for (const n of p.col) out.col.push(n);
    for (const n of p.idx) out.idx.push(n + v);
    for (let i = 0; i < p.prims.length; i += 3) out.prims.push(p.prims[i] + o, p.prims[i + 1] + v, p.prims[i + 2]);
  }
  if (!list[0].bake) return { p: out };
  const n = out.pos.length / 3,
    a = new Uint8Array(n * 4),
    b = new Uint8Array(n * 4);
  let o = 0;
  for (const { bake } of list) {
    a.set(bake![0], o);
    b.set(bake![1], o);
    o += bake![0].length;
  }
  return { p: out, bake: [a, b] };
}
/** 이어 붙인 뒤의 빛을 원래 덩어리들의 빛에서 다시 옮긴다 */
function refill(g: THREE.BufferGeometry, list: Bake[]) {
  (['bk0', 'bk1'] as const).forEach((name, i) => {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    let o = 0;
    for (const b of list) {
      if (b[i] !== a.array) (a.array as Uint8Array).set(b[i], o);
      o += b[i].length;
    }
    a.needsUpdate = true;
  });
}
export interface Static {
  group: THREE.Group;
  ground: Uint8Array[];
  look: (eye: Eye, near?: boolean) => void;
  /** 미리보기로 열었을 때만 있다. 본 빛으로 바꾸는 일을 잘게 나눈 목록과 새 바닥 빛을 준다 */
  relight?: (bin: ArrayBuffer) => { ground: Uint8Array[]; steps: (() => void)[] };
}
const slices = (bin: ArrayBuffer) => {
  const raw = new Map<string, Uint8Array>();
  let o = 0;
  for (const p of head.parts) {
    raw.set(p.key, new Uint8Array(bin, o, p.bytes));
    o += p.bytes;
  }
  return raw;
};
export async function loadStatic(): Promise<Static> {
  const full = await complete();
  if (!full) texturesLater();
  const [clerk, bin] = await Promise.all([
    takeBaked('clerk'),
    full ? takeBaked('light') : takeBaked('preview').then((b) => expand(new Uint8Array(b), head.parts).buffer),
  ]);
  redo.on = !full;
  redo.doors.length = 0;
  const lit: { key: string; bake: Bake }[] = [],
    lend: (() => void)[] = [],
    fill: (() => void)[] = [];
  setClerk(clerk);
  const chunks = staticChunks(),
    raw = slices(bin);
  if (signature(chunks) !== head.signature) console.warn('형태가 바뀐 뒤 빛을 다시 굽지 않았습니다. npm run bake 를 실행하세요.');
  // 어디서나 그리는 것, 매장 가까이에서만 그리는 것, 그 밖에서만 그리는 것을 따로 묶는다
  type One = { p: Part; x: number; bake?: Bake };
  type Set = 'all' | 'near' | 'far';
  const group = new THREE.Group(),
    all: Record<Set, Chunked[]> = { all: [], near: [], far: [] },
    single: Record<Set, Map<MatKey, One[]>> = { all: new Map(), near: new Map(), far: new Map() };
  const add = (g: THREE.BufferGeometry, k: MatKey, cells: ConstructorParameters<typeof Chunked>[2], x: number, z: number, to: Set) => {
    const m = new Chunked(g, materialOf(k), cells);
    m.position.set(x, 0, z);
    if (k === 'glass') m.renderOrder = 5;
    m.name = k;
    group.add(m);
    all[to].push(m);
  };
  const put = (to: Set, k: MatKey, o: One) => {
    let l = single[to].get(k);
    if (!l) single[to].set(k, (l = []));
    l.push(o);
  };
  const goods = new Map<MatKey, { p: Part; bake: Bake }>();
  doorway.length = 0;
  chunks.forEach((c) => {
    for (const [k, p] of c.geo.parts) {
      const n = p.pos.length / 3,
        r = raw.get(`${c.name}/${k}`),
        bake: Bake | undefined = UNLIT.has(k)
          ? undefined
          : r?.length === n * 8
            ? split(r)
            : [new Uint8Array(n * 4).fill(90), new Uint8Array(n * 4)];
      if (!full && bake && r) lit.push({ key: `${c.name}/${k}`, bake });
      if (c.name === 'goods' && bake) goods.set(k, { p, bake });
      if (c.name === 'store' && k === 'metal' && bake)
        for (let i = 0; i < n; i++) {
          const [x, z] = toStore(p.pos[i * 3], p.pos[i * 3 + 2]);
          if (Math.abs(x) < 1.3 && Math.abs(z - 3.35) < 0.2 && p.pos[i * 3 + 1] < 3) {
            const l = doorway[doorway.length - 1];
            if (l && l.to === i) l.to++;
            else doorway.push({ p, bake, from: i, to: i + 1 });
          }
        }
      if (c.z.length === 1) put(c.show ?? 'all', k, { p, x: c.x, bake });
      else {
        const l = layout(p, BOOST[k] ?? 1, false),
          g = toBuffer(p, bake, l.index);
        if (!full && bake) fill.push(() => refill(g, [bake]));
        for (const z of c.z) add(g, k, l.cells, c.x, z, 'all');
      } // 다리 경간: 형태 하나를 여러 자리에
    }
  });
  {
    // 가까이서 보는 상품은 굽지 않고, 같은 자리에 있는 먼 모양의 빛을 빌린다
    const g = new Geo();
    let ranges: ReturnType<typeof nearGoods> = [];
    g.at(STORE.x, 0, STORE.z, STORE.rot, () => {
      ranges = nearGoods(g);
    });
    const bakes = new Map<MatKey, Bake>();
    for (const [k, p] of g.parts) {
      const n = p.pos.length / 3;
      bakes.set(k, [new Uint8Array(n * 4), new Uint8Array(n * 4)]);
    }
    ranges.forEach((m, i) => {
      const src: Lit[] = [...FAR_RANGES[i]].map(([k, [from, to]]) => ({ ...goods.get(k)!, from, to }));
      for (const [k, [a, b]] of m) {
        const run = () => borrow(g.parts.get(k)!, a, b, src, bakes.get(k)!, 0.04);
        run();
        if (!full) lend.push(run);
      }
    });
    for (const [k, p] of g.parts) put('near', k, { p, x: 0, bake: bakes.get(k) });
  }
  for (const to of ['all', 'near', 'far'] as const)
    for (const [k, list] of single[to]) {
      const { p, bake } = join(list),
        l = layout(p, BOOST[k] ?? 1, true),
        g = toBuffer(p, bake, l.index);
      if (!full && bake) {
        const parts = list.map((o) => o.bake!);
        fill.push(() => refill(g, parts));
      }
      add(g, k, l.cells, 0, 0, to);
    }
  forgetClerk();
  return {
    group,
    ground: GROUND_KEYS.map((k) => raw.get(k)!),
    look: looker(all),
    relight: full ? undefined : relighter(lit, lend, fill),
  };
}
/** 순서가 중요하다: 덩어리의 빛 → 그 빛을 빌리는 상품과 문 → 이어 붙인 메시. 형태의 원본은 다 바꾸면 함께 놓아준다 */
function relighter(lit: { key: string; bake: Bake }[], lend: (() => void)[], fill: (() => void)[]) {
  return (bin: ArrayBuffer) => {
    const raw = slices(bin);
    return {
      ground: GROUND_KEYS.map((k) => raw.get(k)!),
      steps: [
        ...lit.map(
          ({ key, bake }) =>
            () =>
              split(raw.get(key)!).forEach((v, i) => bake[i].set(v)),
        ),
        ...lend,
        ...redo.doors.splice(0),
        ...fill,
      ],
    };
  };
}
/** near: 매장 상품을 자세한 모양으로 그릴지. 만드는 데 쓴 원본을 붙잡지 않도록 따로 둔다 */
function looker(all: Record<'all' | 'near' | 'far', Chunked[]>) {
  return (eye: Eye, near = false) => {
    for (const m of all.all) m.look(eye);
    for (const m of all.near)
      if (near) m.look(eye);
      else m.visible = false;
    for (const m of all.far)
      if (near) m.visible = false;
      else m.look(eye);
  };
}
const GROUND_KEYS = ['ground0', 'ground1'];
export const dynamicMeshes = (g: Geo, bake: (nor: number[]) => [Uint8Array, Uint8Array]) =>
  [...g.parts].map(([k, p]) => {
    const l = layout(p, BOOST[k] ?? 1, false);
    return new Sorted(new THREE.Mesh(toBuffer(p, UNLIT.has(k) ? undefined : bake(p.nor), l.index), materialOf(k)), l.cells[0]);
  });
