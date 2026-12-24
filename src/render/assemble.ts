/** Geo와 구운 빛을 화면에 올릴 메시로 바꾼다. */
import * as THREE from 'three';
import type { Geo, MatKey, Part } from '../world/geo';
import { UNLIT, signature, staticChunks } from '../world/static';
import { glassMaterial, glowMaterial, solidMaterial } from './materials';

const mats = new Map<MatKey, THREE.Material>();
export const materialOf = (k: MatKey) => { let m = mats.get(k); if (!m) mats.set(k, (m = k === 'glow' ? glowMaterial() : k === 'glass' ? glassMaterial() : solidMaterial(k))); return m; };

export function toBuffer(p: Part, bake?: [Uint8Array, Uint8Array]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = p.pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(p.nor, (v) => Math.round(v * 127)), 3, true));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(p.col, 3));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(p.idx, 1) : new THREE.Uint16BufferAttribute(p.idx, 1));
  if (bake) { g.setAttribute('bk0', new THREE.BufferAttribute(bake[0], 4, true)); g.setAttribute('bk1', new THREE.BufferAttribute(bake[1], 4, true)); }
  return g;
}
const split = (raw: Uint8Array): [Uint8Array, Uint8Array] => { const n = raw.length / 8, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { a[i * 4 + c] = raw[i * 8 + c]; b[i * 4 + c] = raw[i * 8 + 4 + c]; } return [a, b]; };

export async function loadStatic(): Promise<{ group: THREE.Group; ground: Uint8Array[] }> {
  const base = import.meta.env.BASE_URL, [head, bin] = await Promise.all([fetch(`${base}bake/light.json`).then((r) => r.json()) as Promise<{ signature: string; parts: { key: string; bytes: number }[] }>, fetch(`${base}bake/light.bin`).then((r) => r.arrayBuffer())]);
  const chunks = staticChunks(), raw = new Map<string, Uint8Array>(); let o = 0; for (const p of head.parts) { raw.set(p.key, new Uint8Array(bin, o, p.bytes)); o += p.bytes; }
  if (signature(chunks) !== head.signature) console.warn('형태가 바뀐 뒤 빛을 다시 굽지 않았습니다. npm run bake 를 실행하세요.');
  const group = new THREE.Group(), M = new THREE.Matrix4();
  chunks.forEach((c, i) => {
    for (const [k, p] of c.geo.parts) {
      const r = raw.get(`${i}/${k}`), ok = r && r.length === (p.pos.length / 3) * 8, g = toBuffer(p, UNLIT.has(k) ? undefined : ok ? split(r) : [new Uint8Array((p.pos.length / 3) * 4).fill(90), new Uint8Array((p.pos.length / 3) * 4)]);
      if (c.z.length === 1) { const m = new THREE.Mesh(g, materialOf(k)); m.position.set(c.x, 0, c.z[0]); group.add(m); if (k === 'glass') m.renderOrder = 5; }
      else { const m = new THREE.InstancedMesh(g, materialOf(k), c.z.length); c.z.forEach((z, j) => m.setMatrixAt(j, M.makeTranslation(c.x, 0, z))); m.computeBoundingSphere(); group.add(m); }
    }
  });
  return { group, ground: GROUND_KEYS.map((k) => raw.get(k)!) };
}
const GROUND_KEYS = ['ground0', 'ground1'];
export const dynamicMeshes = (g: Geo, bake: (nor: number[]) => [Uint8Array, Uint8Array]) => [...g.parts].map(([k, p]) => new THREE.Mesh(toBuffer(p, UNLIT.has(k) ? undefined : bake(p.nor)), materialOf(k)));
