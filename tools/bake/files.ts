/** 구운 파일을 읽고 쓴다. 저장할 때는 gzip으로 줄이고, 브라우저에서는 core/assets.ts가 푼다. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { plane, unplane } from '../../src/render/planes';
import { shrink } from '../../src/render/preview';

export const DIR = 'assets/bake';
export interface Head {
  signature: string;
  rays: number;
  parts: { key: string; bytes: number }[];
}

export function readClerk(): ArrayBuffer {
  const b = gunzipSync(readFileSync(`${DIR}/clerk.bin`));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
}
export function writeClerk(bin: ArrayBuffer) {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(`${DIR}/clerk.bin`, gzipSync(new Uint8Array(bin), { level: 9 }));
}

/** 덩어리마다 빛 8갈래가 번갈아 놓인 값. 파일에는 갈래별로 모아 두어야 잘 줄어든다 */
export function readLight(): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  if (!existsSync(`${DIR}/light.json`)) return out;
  const head = JSON.parse(readFileSync(`${DIR}/light.json`, 'utf8')) as Head,
    b = gunzipSync(readFileSync(`${DIR}/light.bin`));
  let o = 0;
  for (const p of head.parts) {
    out.set(p.key, unplane(b.subarray(o, o + p.bytes)));
    o += p.bytes;
  }
  return out;
}
export const writePreview = (all: Uint8Array, parts: Head['parts']) =>
  writeFileSync(`${DIR}/preview.bin`, gzipSync(shrink(all, parts), { level: 9 }));
export function writeLight(parts: Map<string, Uint8Array>, signature: string, rays: number): number {
  mkdirSync(DIR, { recursive: true });
  const all = Buffer.concat([...parts.values()].map(plane)),
    bin = gzipSync(all, { level: 9 });
  writeFileSync(`${DIR}/light.bin`, bin);
  writePreview(
    all,
    [...parts].map(([key, v]) => ({ key, bytes: v.length })),
  );
  writeFileSync(
    `${DIR}/light.json`,
    JSON.stringify({ signature, rays, parts: [...parts].map(([key, v]) => ({ key, bytes: v.length })) } satisfies Head),
  );
  return bin.length;
}
