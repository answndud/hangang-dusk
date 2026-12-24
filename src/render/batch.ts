/**
 * 움직이지 않는 형태를 재질마다 한 번의 호출로 그린다.
 * 덩어리를 24m 칸으로 나누고 칸 안에서는 조각을 큰 것부터 늘어놓는다. 그러면 화면 밖의 칸은 건너뛰고,
 * 가까운 칸은 볼트까지, 먼 칸은 한 픽셀이 안 되는 조각을 뺀 앞부분만 그릴 수 있다.
 */
import * as THREE from 'three';
import type { Part } from '../world/geo';
import { SHELL, portal } from './portal';

const CELL = 24;
/** 조각이 눈에 띄는 정도(m). 짧은 쪽을 더 무겁게 보되, 전선처럼 가늘고 긴 것은 길이도 쳐 준다. */
export function primSizes(p: Part, boost = 1): Float32Array {
  const n = p.prims.length / 3,
    out = new Float32Array(n),
    d = (a: number, b: number) => Math.hypot(p.pos[a] - p.pos[b], p.pos[a + 1] - p.pos[b + 1], p.pos[a + 2] - p.pos[b + 2]);
  for (let i = 0; i < n; i++) {
    if (p.prims[i * 3 + 2] < 0) {
      const b = new THREE.Box3(),
        q = new THREE.Vector3(),
        v = p.prims[i * 3 + 1];
      for (let j = 0; j < -p.prims[i * 3 + 2]; j++) b.expandByPoint(q.fromArray(p.pos, (v + j) * 3));
      b.getSize(q);
      const [s, m, l] = [q.x, q.y, q.z].sort((x, y) => x - y);
      void s;
      out[i] = m ** 0.6 * l ** 0.4 * boost;
      continue;
    }
    const v0 = p.prims[i * 3 + 1] * 3,
      nu = p.prims[i * 3 + 2] & 0xffff,
      nv = p.prims[i * 3 + 2] >>> 16,
      row = (nu + 1) * 3;
    let a = 0,
      b = 0;
    for (let j = 0; j <= nv; j += Math.max(1, nv >> 1))
      for (let k = 1; k <= nu; k++) a = Math.max(a, d(v0 + j * row, v0 + j * row + k * 3)); // 둥근 관은 지름이 나온다
    for (let k = 0; k <= nu; k += Math.max(1, nu >> 1)) for (let j = 1; j <= nv; j++) b = Math.max(b, d(v0 + k * 3, v0 + j * row + k * 3));
    out[i] = Math.min(a, b) ** 0.6 * Math.max(a, b) ** 0.4 * boost;
  }
  return out;
}
export interface Cell {
  box: THREE.Box3;
  start: number;
  /** 큰 조각부터의 크기와, 그 조각까지 그렸을 때의 끝 자리 */ size: Float32Array;
  end: Uint32Array;
}
/** 색인을 칸별로, 칸 안에서는 큰 조각부터 다시 늘어놓는다. 정점 순서(구운 빛)는 그대로다. */
export function layout(p: Part, boost: number, split: boolean): { index: number[]; cells: Cell[] } {
  const size = primSizes(p, boost),
    n = size.length,
    group = new Map<string, number[]>();
  const vertsOf = (i: number) => {
      const w = p.prims[i * 3 + 2];
      return w < 0 ? -w : ((w & 0xffff) + 1) * ((w >>> 16) + 1);
    },
    idxOf = (i: number) => {
      const w = p.prims[i * 3 + 2];
      return w < 0 ? (p.prims[i * 3 + 3] ?? p.idx.length) - p.prims[i * 3] : (w & 0xffff) * (w >>> 16) * 6;
    };
  for (let i = 0; i < n; i++) {
    let k = '';
    if (split) {
      const v = p.prims[i * 3 + 1] * 3,
        e = v + (vertsOf(i) - 1) * 3;
      k = `${Math.floor((p.pos[v] + p.pos[e]) / 2 / CELL)},${Math.floor((p.pos[v + 2] + p.pos[e + 2]) / 2 / CELL)}`;
    }
    let g = group.get(k);
    if (!g) group.set(k, (g = []));
    g.push(i);
  }
  const index: number[] = [],
    cells: Cell[] = [];
  for (const list of group.values()) {
    list.sort((a, b) => size[b] - size[a]);
    const c: Cell = { box: new THREE.Box3(), start: index.length, size: new Float32Array(list.length), end: new Uint32Array(list.length) },
      q = new THREE.Vector3();
    list.forEach((i, j) => {
      const o = p.prims[i * 3],
        m = idxOf(i),
        v = p.prims[i * 3 + 1],
        w = vertsOf(i);
      for (let t = 0; t < m; t++) index.push(p.idx[o + t]);
      for (let t = 0; t < w; t++) c.box.expandByPoint(q.fromArray(p.pos, (v + t) * 3));
      c.size[j] = size[i];
      c.end[j] = index.length;
    });
    cells.push(c);
  }
  return { index, cells };
}
/** size가 min보다 큰 조각의 수 */
const upto = (s: Float32Array, min: number) => {
  let a = 0,
    b = s.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (s[m] >= min) a = m + 1;
    else b = m;
  }
  return a;
};

/** 이번 그림을 그리는 눈: 위치와 절두체, 1m 앞의 1m가 몇 픽셀인지, 몇 픽셀보다 작으면 빼는지 */
export class Eye {
  readonly pos = new THREE.Vector3();
  readonly frustum = new THREE.Frustum();
  focal = 1000;
  cut = 1.2;
  private flipped = false;
  private m = new THREE.Matrix4();
  set(cam: THREE.PerspectiveCamera, height: number, cut: number, siteInv: THREE.Matrix4, site: THREE.Matrix4, flip: number | null = null) {
    this.pos.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(siteInv);
    this.focal = Math.abs(cam.projectionMatrix.elements[5]) * height * 0.5;
    this.cut = cut;
    this.flipped = flip !== null;
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(site));
    // 거울 카메라의 비스듬한 가까운 면은 먼 면을 망가뜨린다. 먼 면은 쓰지 않는다.
    this.frustum.planes[4].set(this.frustum.planes[4].normal.set(0, 0, 0), 1);
    portal.aim(this.pos, flip, flip === null ? 0 : 0.5);
    return this;
  }
  /**
   * 화면 안에 있고, 매장 안에서라면 창 너머로 보이는 상자인지. 매장 자체는 창과 상관없이 본다.
   * 안에서 내다본 바닥은 매장 반대쪽을 비추므로, 거울 그림에서는 매장 속의 것을 뺀다.
   */
  sees(b: THREE.Box3) {
    if (!this.frustum.intersectsBox(b)) return false;
    if (!portal.inside) return true;
    return this.flipped ? !SHELL.containsBox(b) && portal.through(b) : b.intersectsBox(SHELL) || portal.through(b);
  }
  minSize(dist: number) {
    return (this.cut * Math.max(dist, 0.01)) / this.focal;
  }
}
const B = new THREE.Box3();
/** 여러 토막을 한 번에 그리는 메시. three의 BatchedMesh가 쓰는 그리기 길(여러 구간 한 번에)만 빌려 쓴다. */
export class Chunked extends THREE.Mesh {
  readonly isBatchedMesh = true;
  _matricesTexture = null;
  _indirectTexture = null;
  _colorsTexture = null;
  _multiDrawInstances = null;
  _multiDrawStarts: Int32Array;
  _multiDrawCounts: Int32Array;
  _multiDrawCount = 0;
  private bytes: number;
  constructor(
    g: THREE.BufferGeometry,
    m: THREE.Material,
    private cells: Cell[],
  ) {
    super(g, m);
    this.frustumCulled = false;
    this.bytes = g.index!.array.BYTES_PER_ELEMENT;
    this._multiDrawStarts = new Int32Array(cells.length);
    this._multiDrawCounts = new Int32Array(cells.length);
  }
  look(eye: Eye) {
    let n = 0;
    for (const c of this.cells) {
      B.min.copy(c.box.min).add(this.position);
      B.max.copy(c.box.max).add(this.position);
      if (!eye.sees(B)) continue;
      const k = upto(c.size, eye.minSize(B.distanceToPoint(eye.pos)));
      if (!k) continue;
      this._multiDrawStarts[n] = c.start * this.bytes;
      this._multiDrawCounts[n++] = c.end[k - 1] - c.start;
    }
    this._multiDrawCount = n;
    this.visible = n > 0;
  }
}
/** 움직이는 것(전동차)은 거리 하나로 앞부분만 그린다 */
export class Sorted {
  constructor(
    readonly mesh: THREE.Mesh,
    private cell: Cell,
  ) {}
  look(min: number) {
    const k = upto(this.cell.size, min);
    this.mesh.geometry.setDrawRange(0, k ? this.cell.end[k - 1] : 0);
  }
}
