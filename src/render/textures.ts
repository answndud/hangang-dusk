import * as THREE from 'three';
import { rng, tileFbm } from '../core/rng';

const loader = new THREE.TextureLoader();
const pending: Promise<unknown>[] = [];
export const texturesReady = () => Promise.all(pending);
export let anisotropy = 8;
export const setAnisotropy = (n: number) => { anisotropy = n; };
export function tex(file: string, srgb = false): THREE.Texture {
  let done!: (v: unknown) => void; pending.push(new Promise((r) => { done = r; }));
  const t = loader.load(`${import.meta.env.BASE_URL}tex/${file}.jpg`, done, undefined, () => { console.error('텍스처를 읽지 못함', file); done(0); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function dataTex(size: number, ch: Float32Array[], half = false): THREE.DataTexture {
  const n = size * size, d = half ? new Float32Array(n * 4) : new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const v = ch[c] ? ch[c][i] : 1; d[i * 4 + c] = half ? v : Math.max(0, Math.min(255, Math.round(v * 255))); }
  const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, size, size, THREE.RGBAFormat, half ? THREE.FloatType : THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
  return t;
}
/** r,g: 구름용 잡음 / b: 큰 얼룩 / a: 잔 얼룩 */
export const noiseTexture = () => dataTex(512, [tileFbm(512, 4, 7, 3, 0.55), tileFbm(512, 6, 6, 17, 0.5), tileFbm(512, 3, 4, 29, 0.5), tileFbm(512, 16, 4, 41, 0.6)]);

/** 잔물결 법선. 여러 방향의 파를 겹쳐 반복 없이 이어지게 만든다. xy=기울기, z=기울기 제곱 (멀어질 때 번짐으로 바꾼다) */
export function waveTexture(): THREE.DataTexture {
  const N = 512, r = rng(5), sx = new Float32Array(N * N), sy = new Float32Array(N * N);
  for (let k = 0; k < 70; k++) {
    const m = 3 + Math.floor(r() ** 1.6 * 46), a = 0.5 + (r() + r() + r() - 1.5) * 1.5, kx = Math.round(m * Math.cos(a)), ky = Math.round(m * Math.sin(a)), kk = Math.hypot(kx, ky) || 1;
    const amp = 1 / kk ** 0.55, ph = r() * 6.283, w = (2 * Math.PI) / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = Math.cos((kx * x + ky * y) * w + ph), v = amp * (c + 0.35 * c * Math.abs(c)); sx[y * N + x] += (v * kx) / kk; sy[y * N + x] += (v * ky) / kk; }
  }
  let s = 0; for (let i = 0; i < N * N; i++) s += sx[i] ** 2 + sy[i] ** 2; s = Math.sqrt(s / (N * N));
  const z = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { sx[i] /= s; sy[i] /= s; z[i] = sx[i] ** 2 + sy[i] ** 2; }
  return dataTex(N, [sx, sy, z], true);
}
