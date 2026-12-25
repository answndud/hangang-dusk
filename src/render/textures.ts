import * as THREE from 'three';
import { pictureLater, pictures } from '../core/assets';
import { rng, tileFbm } from '../core/rng';

const cache = new Map<string, THREE.Texture>(),
  pending: Promise<unknown>[] = [];
/** 지금까지 쓰겠다고 한 그림이 모두 올라갈 준비가 되면 끝난다 */
export const texturesReady = () => Promise.all(pending);
/** 그림이 오기 전에 대신 쓰는 평균색. 법선(_n)은 평평하게 둔다 */
const PLAIN: Record<string, [number, number, number]> = {
  asphalt_d: [91, 90, 85],
  bark_d: [66, 54, 42],
  bark_r: [194, 194, 194],
  floor_d: [86, 87, 84],
  floor_r: [138, 138, 138],
  planks_d: [80, 68, 58],
  planks_r: [188, 188, 188],
  wall_d: [141, 134, 112],
  wall_r: [189, 189, 189],
};
let later = false;
/** 그림을 기다리지 않고 평균색으로 시작한다. tex()를 처음 부르기 전에 정한다 */
export const texturesLater = () => {
  later = true;
};
/** 재질 그림. 같은 그림을 여러 재질이 써도 GPU에는 한 번만 올린다 */
export function tex(name: string, srgb = false): THREE.Texture {
  const old = cache.get(name);
  if (old) return old;
  const t = new THREE.Texture();
  cache.set(name, t);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (later) {
    t.image = new ImageData(new Uint8ClampedArray([...(PLAIN[name] ?? [128, 128, 255]), 255]), 1, 1);
    t.needsUpdate = true;
    void pictureLater(name).then((v) => {
      t.dispose(); // 크기가 달라지므로 GPU의 자리를 새로 잡는다
      t.image = v;
      t.needsUpdate = true;
    });
    return t;
  }
  const img = pictures.get(name);
  if (!img) throw new Error(`없는 그림: ${name}`);
  pending.push(
    img.then((v) => {
      t.image = v;
      t.needsUpdate = true;
    }),
  );
  return t;
}
export function dataTex(size: number, ch: Float32Array[], half = false): THREE.DataTexture {
  const n = size * size,
    d = half ? new Float32Array(n * 4) : new Uint8Array(n * 4);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 4; c++) {
      const v = ch[c] ? ch[c][i] : 1;
      d[i * 4 + c] = half ? v : Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  const t = new THREE.DataTexture(
    d as Uint8Array<ArrayBuffer>,
    size,
    size,
    THREE.RGBAFormat,
    half ? THREE.FloatType : THREE.UnsignedByteType,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** r,g: 구름용 잡음 / b: 큰 얼룩 / a: 잔 얼룩 */
export const noiseTexture = () =>
  dataTex(512, [tileFbm(512, 4, 7, 3, 0.55), tileFbm(512, 6, 6, 17, 0.5), tileFbm(512, 3, 4, 29, 0.5), tileFbm(512, 16, 4, 41, 0.6)]);

/** 잔물결 법선. 여러 방향의 파를 겹쳐 반복 없이 이어지게 만든다. xy=기울기, z=기울기 제곱 (멀어질 때 번짐으로 바꾼다) */
export function waveTexture(): THREE.DataTexture {
  const N = 512,
    r = rng(5),
    sx = new Float32Array(N * N),
    sy = new Float32Array(N * N);
  for (let k = 0; k < 70; k++) {
    const m = 3 + Math.floor(r() ** 1.6 * 46),
      a = 0.5 + (r() + r() + r() - 1.5) * 1.5,
      kx = Math.round(m * Math.cos(a)),
      ky = Math.round(m * Math.sin(a)),
      kk = Math.hypot(kx, ky) || 1;
    const amp = 1 / kk ** 0.55,
      ph = r() * 6.283,
      w = (2 * Math.PI) / N;
    // 한 파동이 갖는 값은 N가지뿐이다. 미리 셈해 두고 자리마다 골라 쓴다
    const vx = new Float64Array(N),
      vy = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const c = Math.cos(i * w + ph),
        v = amp * (c + 0.35 * c * Math.abs(c));
      vx[i] = (v * kx) / kk;
      vy[i] = (v * ky) / kk;
    }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = (kx * x + ky * y) & (N - 1);
        sx[y * N + x] += vx[i];
        sy[y * N + x] += vy[i];
      }
  }
  let s = 0;
  for (let i = 0; i < N * N; i++) s += sx[i] ** 2 + sy[i] ** 2;
  s = Math.sqrt(s / (N * N));
  const z = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    sx[i] /= s;
    sy[i] /= s;
    z[i] = sx[i] ** 2 + sy[i] ** 2;
  }
  return dataTex(N, [sx, sy, z], true);
}
