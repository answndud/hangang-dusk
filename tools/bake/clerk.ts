/**
 * 점원을 빚어 두 벌로 줄이고 assets/bake/clerk.bin에 저장한다. 점원의 형태를 바꾸면 이것을 먼저 돌리고 빛을 굽는다.
 *   npm run clerk
 */
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { Geo } from '../../src/world/geo';
import { packClerk, type Mesh } from '../../src/world/clerk';
import { writeClerk } from './files';
import { sculpt, tagSpot } from './sculpt';

const NEAR = +(process.env.NEAR ?? 34000),
  FAR = +(process.env.FAR ?? 2200),
  t0 = Date.now(),
  g = new Geo();
sculpt(g);
await MeshoptSimplifier.ready;
const all: Mesh = { pos: [], nor: [], uv: [], col: [], idx: [] };
for (const [k, p] of g.parts) {
  const o = all.pos.length / 3;
  for (const v of p.pos) all.pos.push(v);
  for (const v of p.nor) all.nor.push(v);
  for (const v of p.uv) all.uv.push(k === 'body' ? v : 0);
  for (const v of p.col) all.col.push(v);
  for (const v of p.idx) all.idx.push(v + o);
}
/** 정점을 n개쯤 남긴다. 법선과 색이 크게 바뀌는 자리는 덜 줄인다 */
function reduce(m: Mesh, n: number, wn: number, wc: number): Mesh {
  const c = m.pos.length / 3,
    A = 8,
    at = new Float32Array(c * A);
  for (let i = 0; i < c; i++)
    at.set(
      [
        m.nor[i * 3],
        m.nor[i * 3 + 1],
        m.nor[i * 3 + 2],
        Math.sqrt(m.col[i * 3]),
        Math.sqrt(m.col[i * 3 + 1]),
        Math.sqrt(m.col[i * 3 + 2]),
        m.uv[i * 2],
        m.uv[i * 2 + 1],
      ],
      i * A,
    );
  const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(m.idx),
    new Float32Array(m.pos),
    3,
    at,
    A,
    [wn, wn, wn, wc, wc, wc, wc * 0.5, wc * 0.5],
    null,
    n * 6,
    1,
    [],
  );
  const map = new Map<number, number>(),
    out: Mesh = { pos: [], nor: [], uv: [], col: [], idx: [] };
  for (const i of idx) {
    let j = map.get(i);
    if (j === undefined) {
      map.set(i, (j = map.size));
      out.pos.push(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]);
      out.nor.push(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]);
      out.uv.push(m.uv[i * 2], m.uv[i * 2 + 1]);
      out.col.push(m.col[i * 3], m.col[i * 3 + 1], m.col[i * 3 + 2]);
    }
    out.idx.push(j);
  }
  console.log(`정점 ${c} → ${map.size}, 삼각형 ${m.idx.length / 3} → ${idx.length / 3}, 오차 ${err.toFixed(5)}`);
  return out;
}
const near = reduce(all, NEAR, 0.5, 0.6),
  far = reduce(near, FAR, 0.12, 0.35),
  bin = packClerk(near, far, tagSpot());
writeClerk(bin);
console.log(`끝 ${((Date.now() - t0) / 1000).toFixed(0)}s, ${(bin.byteLength / 1e6).toFixed(2)}MB`);
