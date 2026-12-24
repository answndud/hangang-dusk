/** Geo와 구운 빛을 화면에 올릴 메시로 바꾼다. */
import * as THREE from 'three';
import type { Geo, MatKey, Part } from '../world/geo';
import { UNLIT, signature, staticChunks } from '../world/static';
import { Chunked, type Eye, Sorted, layout } from './batch';
import { glassMaterial, glowMaterial, solidMaterial } from './materials';

const mats = new Map<MatKey, THREE.Material>();
export const materialOf = (k: MatKey) => { let m = mats.get(k); if (!m) mats.set(k, (m = k === 'glow' ? glowMaterial() : k === 'glass' ? glassMaterial() : solidMaterial(k))); return m; };

type Bake = [Uint8Array, Uint8Array];
export function toBuffer(p: Part, bake?: Bake, index: number[] = p.idx): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = p.pos.length / 3, nor = new Int8Array(n * 4), col = new Float32Array(n * 4); // 4바이트로 맞춰야 GPU가 그대로 읽는다
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { nor[i * 4 + c] = Math.round(p.nor[i * 3 + c] * 127); col[i * 4 + c] = p.col[i * 3 + c]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('aCol', new THREE.Float16BufferAttribute(col as unknown as number[], 4));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
  if (bake) { g.setAttribute('bk0', new THREE.BufferAttribute(bake[0], 4, true)); g.setAttribute('bk1', new THREE.BufferAttribute(bake[1], 4, true)); }
  return g;
}
/** 불빛은 작아도 눈에 띈다 */
const BOOST: Partial<Record<MatKey, number>> = { glow: 40, sign: 1.6, glass: 3 };
const split = (raw: Uint8Array): [Uint8Array, Uint8Array] => { const n = raw.length / 8, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { a[i * 4 + c] = raw[i * 8 + c]; b[i * 4 + c] = raw[i * 8 + 4 + c]; } return [a, b]; };

/** 여러 덩어리의 같은 재질을 하나로 잇는다 */
function join(list: { p: Part; x: number; bake?: Bake }[]): { p: Part; bake?: Bake } {
  const out: Part = { pos: [], nor: [], uv: [], col: [], idx: [], prims: [] };
  for (const { p, x } of list) {
    const v = out.pos.length / 3, o = out.idx.length;
    for (let i = 0; i < p.pos.length; i += 3) out.pos.push(p.pos[i] + x, p.pos[i + 1], p.pos[i + 2]);
    for (const n of p.nor) out.nor.push(n); for (const n of p.uv) out.uv.push(n); for (const n of p.col) out.col.push(n); for (const n of p.idx) out.idx.push(n + v);
    for (let i = 0; i < p.prims.length; i += 3) out.prims.push(p.prims[i] + o, p.prims[i + 1] + v, p.prims[i + 2]);
  }
  if (!list[0].bake) return { p: out };
  const n = out.pos.length / 3, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); let o = 0; for (const { bake } of list) { a.set(bake![0], o); b.set(bake![1], o); o += bake![0].length; } return { p: out, bake: [a, b] };
}
export async function loadStatic(): Promise<{ group: THREE.Group; ground: Uint8Array[]; look: (eye: Eye) => void }> {
  const base = import.meta.env.BASE_URL, [head, bin] = await Promise.all([fetch(`${base}bake/light.json`).then((r) => r.json()) as Promise<{ signature: string; parts: { key: string; bytes: number }[] }>, fetch(`${base}bake/light.bin`).then((r) => r.arrayBuffer())]);
  const chunks = staticChunks(), raw = new Map<string, Uint8Array>(); let o = 0; for (const p of head.parts) { raw.set(p.key, new Uint8Array(bin, o, p.bytes)); o += p.bytes; }
  if (signature(chunks) !== head.signature) console.warn('형태가 바뀐 뒤 빛을 다시 굽지 않았습니다. npm run bake 를 실행하세요.');
  const group = new THREE.Group(), all: Chunked[] = [], single = new Map<MatKey, { p: Part; x: number; bake?: Bake }[]>();
  const add = (g: THREE.BufferGeometry, k: MatKey, cells: ConstructorParameters<typeof Chunked>[2], x: number, z: number) => { const m = new Chunked(g, materialOf(k), cells); m.position.set(x, 0, z); if (k === 'glass') m.renderOrder = 5; m.name = k; group.add(m); all.push(m); };
  chunks.forEach((c) => {
    for (const [k, p] of c.geo.parts) {
      const n = p.pos.length / 3, r = raw.get(`${c.name}/${k}`), bake: Bake | undefined = UNLIT.has(k) ? undefined : r?.length === n * 8 ? split(r) : [new Uint8Array(n * 4).fill(90), new Uint8Array(n * 4)];
      if (c.z.length === 1) { let l = single.get(k); if (!l) single.set(k, (l = [])); l.push({ p, x: c.x, bake }); }
      else { const l = layout(p, BOOST[k] ?? 1, false), g = toBuffer(p, bake, l.index); for (const z of c.z) add(g, k, l.cells, c.x, z); } // 다리 경간: 형태 하나를 여러 자리에
    }
  });
  for (const [k, list] of single) { const { p, bake } = join(list), l = layout(p, BOOST[k] ?? 1, true); add(toBuffer(p, bake, l.index), k, l.cells, 0, 0); }
  return { group, ground: GROUND_KEYS.map((k) => raw.get(k)!), look: (eye) => { for (const m of all) m.look(eye); } };
}
const GROUND_KEYS = ['ground0', 'ground1'];
export const dynamicMeshes = (g: Geo, bake: (nor: number[]) => [Uint8Array, Uint8Array]) => [...g.parts].map(([k, p]) => { const l = layout(p, BOOST[k] ?? 1, false); return new Sorted(new THREE.Mesh(toBuffer(p, UNLIT.has(k) ? undefined : bake(p.nor), l.index), materialOf(k)), l.cells[0]); });
