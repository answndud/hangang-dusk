/** 편의점 점원. 형태는 tools/bake/sculpt.ts에서 빚어 assets/bake/clerk.bin에 둔다. 가까운 것과 먼 것은 같은 형태를 줄인 두 벌이라 자세와 윤곽이 같다. */
import { v3, type Geo, type RGB } from './geo';

export interface Mesh {
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
  idx: number[];
}
type Spot = [number, number, number, number, number, number];
const SPAN = 2 / 65535; // 위치 한 눈금 0.03mm
let twin: { near: Mesh; far: Mesh; tag: Spot } | null = null;

/** [이름표 자리 6, 정점 수·색인 수 2벌] 다음에 벌마다 색인, 위치, 법선, 색, 머리카락·살 */
export function packClerk(near: Mesh, far: Mesh, tag: Spot): ArrayBuffer {
  const two = [near, far],
    size = 40 + two.reduce((a, m) => a + m.idx.length * 4 + (m.pos.length / 3) * 20, 0),
    buf = new ArrayBuffer(size),
    d = new DataView(buf);
  let o = 0;
  const f32 = (v: number) => {
      d.setFloat32(o, v, true);
      o += 4;
    },
    u16 = (v: number) => {
      d.setUint16(o, Math.max(0, Math.min(65535, Math.round(v))), true);
      o += 2;
    };
  tag.forEach(f32);
  for (const m of two) {
    d.setUint32(o, m.pos.length / 3, true);
    d.setUint32(o + 4, m.idx.length, true);
    o += 8;
  }
  for (const m of two) {
    for (const i of m.idx) {
      d.setUint32(o, i, true);
      o += 4;
    }
    for (let i = 0; i < m.pos.length; i += 3) {
      for (let k = 0; k < 3; k++) u16((m.pos[i + k] + (k === 1 ? 0 : 1)) / SPAN);
      for (let k = 0; k < 3; k++) u16((m.nor[i + k] + 1) * 32767.5);
      for (let k = 0; k < 3; k++) u16(Math.sqrt(m.col[i + k]) * 65535);
      for (let k = 0; k < 2; k++) d.setUint8(o++, Math.round(m.uv[(i / 3) * 2 + k] * 255));
    }
  }
  return buf;
}
/** 저장한 점원을 읽어 둔다. 덩어리를 만들기 전에 불러야 한다 */
export function setClerk(buf: ArrayBuffer) {
  const d = new DataView(buf);
  let o = 0;
  const f32 = () => {
      o += 4;
      return d.getFloat32(o - 4, true);
    },
    u32 = () => {
      o += 4;
      return d.getUint32(o - 4, true);
    },
    u16 = () => {
      o += 2;
      return d.getUint16(o - 2, true);
    };
  const tag = Array.from({ length: 6 }, f32) as Spot,
    count = [u32(), u32(), u32(), u32()];
  const read = (n: number, t: number): Mesh => {
    const m: Mesh = { pos: [], nor: [], uv: [], col: [], idx: [] };
    for (let i = 0; i < t; i++) m.idx.push(u32());
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) m.pos.push(u16() * SPAN - (k === 1 ? 0 : 1));
      for (let k = 0; k < 3; k++) m.nor.push(u16() / 32767.5 - 1);
      for (let k = 0; k < 3; k++) m.col.push((u16() / 65535) ** 2);
      for (let k = 0; k < 2; k++) m.uv.push(d.getUint8(o++) / 255);
    }
    return m;
  };
  const near = read(count[0], count[1]),
    far = read(count[2], count[3]);
  twin = { near, far, tag };
}
/** 덩어리를 다 만든 뒤 원본을 놓아준다 */
export function forgetClerk() {
  twin = null;
}
const made = () => {
  if (!twin) throw new Error('점원 형태(assets/bake/clerk.bin)를 먼저 불러야 합니다.');
  return twin;
};
/** 발이 0, 앞이 +Z, 점원의 왼쪽이 +X. 계산대 윗면은 0.99m */
export function clerk(g: Geo, near = true) {
  const m = made()[near ? 'near' : 'far'],
    three = (a: number[]) => Array.from({ length: a.length / 3 }, (_, i) => v3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]));
  g.mesh(
    three(m.pos),
    three(m.nor),
    Array.from({ length: m.uv.length / 2 }, (_, i): [number, number] => [m.uv[i * 2], m.uv[i * 2 + 1]]),
    Array.from({ length: m.col.length / 3 }, (_, i): RGB => [m.col[i * 3], m.col[i * 3 + 1], m.col[i * 3 + 2]]),
    m.idx,
    'body',
  );
}
/** 왼쪽 가슴의 이름표 자리 */
export function tag(g: Geo, fn: () => void) {
  const [x, y, z, ry, rx, rz] = made().tag;
  g.at(x, y, z, ry, fn, rx, rz);
}
