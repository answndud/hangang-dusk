/** 7호선 전동차 8량. (모양은 5단계에서 완성한다) */
import * as THREE from 'three';
import { GLOW, Geo, rgb } from './geo';
import { BRIDGE as B, TRAIN, TRAIN_LEN } from './layout';

export function trainGeo(): Geo {
  const g = new Geo(), w = TRAIN.width, y0 = B.railY + TRAIN.floor - 0.25, H = TRAIN.height - TRAIN.floor + 0.25;
  for (let c = 0; c < TRAIN.cars; c++) {
    const z = -TRAIN_LEN / 2 + (c + 0.5) * TRAIN.carLen, len = TRAIN.carLen - TRAIN.gap;
    g.use('inox', rgb(0xb9bcbf)); g.box(w, H, len, 0, y0 + H / 2, z);
    g.use('metal', rgb(0x2b2c2e)); g.box(w - 0.4, 0.8, len - 1, 0, B.railY + 0.5, z); g.box(1.9, 0.35, 5, 0, B.railY + TRAIN.height + 0.17, z - 5); g.box(1.9, 0.35, 5, 0, B.railY + TRAIN.height + 0.17, z + 5);
    g.use('paint', rgb(0x6b7130)); g.box(w + 0.02, 0.18, len, 0, B.railY + 1.75, z);
    g.glow(GLOW.train, 1.05, rgb(0xffefd4), () => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const dz = z - 7.35 + i * 4.9; g.box(0.04, 0.85, 1.15, s * (w / 2), B.railY + 2.45, dz); if (i < 3) g.box(0.04, 0.8, 1.9, s * (w / 2), B.railY + 2.45, dz + 2.45); } });
  }
  return g;
}
/** 다리 아래에 있는 동안의 평균적인 빛. 옆면은 하늘을 절반쯤 본다. */
export function trainBake(nor: ArrayLike<number>): [Uint8Array, Uint8Array] {
  const n = nor.length / 3, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const x = nor[i * 3], y = nor[i * 3 + 1], side = 0.05 + 0.1 * Math.abs(x) - 0.04 * y; a.set([x < 0 ? side * 1.1 : side * 0.5, 0.05, side].map((v) => Math.round(255 * Math.sqrt(Math.max(v, 0)))), i * 4); a[i * 4 + 3] = 0; b.set([0, 12, 34, 0], i * 4); }
  return [a, b];
}
export const trainMeshes = (geoToMesh: (g: Geo) => THREE.Object3D[]) => { const t = new THREE.Group(); t.add(...geoToMesh(trainGeo())); return t; };
