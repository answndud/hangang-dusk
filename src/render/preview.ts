/**
 * 구운 빛의 미리보기. 느린 회선에서 본 파일(4.6MB)을 기다리지 않고 먼저 열 때 쓴다.
 * 정점의 빛은 열여섯 단계로, 바닥 지도는 가로세로 1/4로 줄인다. 펼치면 본 파일과 자리가 똑같다.
 */
import { GROUND_MAPS, mapSize } from '../world/static';

type Parts = readonly { key: string; bytes: number }[];
const CH = 8,
  STEP = 4,
  /** 바닥은 넓게 번지므로 단계를 더 잘게 둔다 */
  TOP = { vertex: 15, ground: 63 };
const widthOf = (key: string) => {
  const i = ['ground0', 'ground1'].indexOf(key);
  return i < 0 ? 0 : mapSize(GROUND_MAPS[i])[0];
};
const small = (n: number) => Math.ceil(n / STEP);

export function shrink(full: Uint8Array, parts: Parts): Uint8Array {
  const out: number[] = [];
  let o = 0;
  for (const p of parts) {
    const w = widthOf(p.key),
      n = p.bytes / CH;
    if (!w) for (let i = 0; i < p.bytes; i++) out.push(Math.round((full[o + i] / 255) * TOP.vertex));
    else
      for (let c = 0; c < CH; c++)
        for (let y = 0, h = n / w; y < h; y += STEP)
          for (let x = 0; x < w; x += STEP) {
            let s = 0,
              k = 0;
            for (let j = y; j < Math.min(h, y + STEP); j++)
              for (let i = x; i < Math.min(w, x + STEP); i++) {
                s += full[o + c * n + j * w + i];
                k++;
              }
            out.push(Math.round((s / k / 255) * TOP.ground));
          }
    o += p.bytes;
  }
  return Uint8Array.from(out);
}

export function expand(a: Uint8Array, parts: Parts): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.bytes, 0)),
    vertex = 255 / TOP.vertex,
    ground = 255 / TOP.ground;
  let o = 0,
    q = 0;
  for (const p of parts) {
    const w = widthOf(p.key),
      n = p.bytes / CH;
    if (!w) for (let i = 0; i < p.bytes; i++) out[o + i] = a[q++] * vertex + 0.5;
    else {
      const h = n / w,
        W = small(w),
        H = small(h);
      for (let c = 0; c < CH; c++, q += W * H)
        for (let y = 0; y < h; y++) {
          const v = Math.min(H - 1, Math.max(0, (y + 0.5) / STEP - 0.5)),
            r0 = q + Math.floor(v) * W,
            r1 = q + Math.min(H - 1, Math.floor(v) + 1) * W,
            fv = v % 1;
          for (let x = 0; x < w; x++) {
            const u = Math.min(W - 1, Math.max(0, (x + 0.5) / STEP - 0.5)),
              i = Math.floor(u),
              j = Math.min(W - 1, i + 1),
              fu = u - i,
              up = a[r0 + i] * (1 - fu) + a[r0 + j] * fu,
              down = a[r1 + i] * (1 - fu) + a[r1 + j] * fu;
            out[o + c * n + y * w + x] = (up * (1 - fv) + down * fv) * ground + 0.5;
          }
        }
    }
    o += p.bytes;
  }
  return out;
}
