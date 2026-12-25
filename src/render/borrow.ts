/** 굽지 않은 형태에 구운 빛을 빌려 준다. 가까이 있고 같은 쪽을 보는 구운 정점들의 값을 섞는다. */
import * as THREE from 'three';
import { Geo, type Part } from '../world/geo';
import { STORE } from '../world/layout';
import { UNLIT } from '../world/static';
import { layout } from './batch';
import type { Bake } from './assemble';
import { materialOf, toBuffer } from './assemble';

export interface Lit {
  p: Part;
  bake: Bake;
  from: number;
  to: number;
}
/** 정점마다 빛 8갈래. reach는 거리에 얼마나 민감한지(m) */
export function borrow(p: Part, a: number, b: number, src: Lit[], out: Bake, reach: number) {
  const s = new Float32Array(8);
  let n = 0;
  for (const l of src) n += l.to - l.from;
  if (!n) return;
  for (let i = a; i < b; i++) {
    s.fill(0);
    let sum = 0;
    const x = p.pos[i * 3],
      y = p.pos[i * 3 + 1],
      z = p.pos[i * 3 + 2],
      nx = p.nor[i * 3],
      ny = p.nor[i * 3 + 1],
      nz = p.nor[i * 3 + 2];
    for (const l of src)
      for (let j = l.from; j < l.to; j++) {
        const q = l.p.pos,
          m = l.p.nor,
          d = (q[j * 3] - x) ** 2 + (q[j * 3 + 1] - y) ** 2 + (q[j * 3 + 2] - z) ** 2,
          c = nx * m[j * 3] + ny * m[j * 3 + 1] + nz * m[j * 3 + 2],
          w = (0.004 + Math.max(0, c) ** 2) / (d + reach * reach);
        sum += w;
        for (let k = 0; k < 4; k++) {
          s[k] += w * l.bake[0][j * 4 + k];
          s[k + 4] += w * l.bake[1][j * 4 + k];
        }
      }
    for (let k = 0; k < 4; k++) {
      out[0][i * 4 + k] = s[k] / sum;
      out[1][i * 4 + k] = s[k + 4] / sum;
    }
  }
}
/** loadStatic이 채워 두는 문틀 둘레의 구운 정점 (현장 좌표) */
export const doorway: Lit[] = [];
/** 본 빛이 오면 다시 할 일. 미리보기로 열었을 때만 채운다 (assemble.ts의 relight) */
export const redo: { on: boolean; doors: (() => void)[] } = { on: false, doors: [] };
/** 자동문 문짝: 닫혀 있을 때의 자리에서 문틀의 빛을 빌린다. 형태는 문짝 로컬 좌표 그대로 둔다 */
export function doorMeshes(g: Geo, x: number, z: number): THREE.Mesh[] {
  const c = Math.cos(STORE.rot),
    s = Math.sin(STORE.rot);
  return [...g.parts].map(([k, p]) => {
    const n = p.pos.length / 3;
    let bake: Bake | undefined, again: (() => void) | undefined;
    if (!UNLIT.has(k)) {
      const w: Part = { ...p, pos: [], nor: [] };
      for (let i = 0; i < n; i++) {
        const a = p.pos[i * 3] + x,
          b = p.pos[i * 3 + 2] + z,
          u = p.nor[i * 3],
          v = p.nor[i * 3 + 2];
        w.pos.push(STORE.x + a * c + b * s, p.pos[i * 3 + 1], STORE.z - a * s + b * c);
        w.nor.push(u * c + v * s, p.nor[i * 3 + 1], -u * s + v * c);
      }
      bake = [new Uint8Array(n * 4).fill(90), new Uint8Array(n * 4)];
      const to = bake,
        src = [...doorway];
      again = () => borrow(w, 0, n, src, to, 0.25);
      again();
    }
    const m = new THREE.Mesh(toBuffer(p, bake, layout(p, 1, false).index), materialOf(k));
    if (redo.on && again)
      redo.doors.push(() => {
        again();
        for (const a of ['bk0', 'bk1']) m.geometry.getAttribute(a).needsUpdate = true;
      });
    m.frustumCulled = false;
    if (k === 'glass') m.renderOrder = 5;
    m.matrixAutoUpdate = false;
    return m;
  });
}
