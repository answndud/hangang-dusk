/** 모든 재질이 함께 쓰는 값. 같은 객체를 참조하므로 한 번 바꾸면 전부 바뀐다. */
import * as THREE from 'three';
import { GAIN, LUT_H, LUT_W, type Evening } from '../time/evening';
import { SITE_ROT } from '../world/layout';

const lutTex = new THREE.DataTexture(new Float32Array(LUT_W * LUT_H * 4), LUT_W, LUT_H, THREE.RGBAFormat, THREE.FloatType);
lutTex.minFilter = lutTex.magFilter = THREE.LinearFilter;
lutTex.needsUpdate = true;
export const lutData = lutTex.image.data as unknown as Float32Array<ArrayBuffer>;

export const U = {
  uTime: { value: 0 },
  uMinutes: { value: 15 },
  uExposure: { value: 1 },
  uSky: { value: lutTex },
  uCloudDark: { value: new THREE.Vector3() },
  uCloudLit: { value: new THREE.Vector3() },
  uHaze: { value: new THREE.Vector3() },
  uCloudTex: { value: null as THREE.Texture | null },
  uBase: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  uGlow: { value: new Float32Array(8).fill(1) },
  uViewH: { value: 1080 }, // 지금 그리는 그림의 세로 픽셀 수
  uLite: { value: 0 }, // 1이면 거울 속 그림: 잔무늬와 요철을 건너뛴다
  uWindow: { value: 0.3 },
  uTrain: { value: Array.from({ length: 4 }, () => new THREE.Vector4(-9999, -9998, 0, 0)) },
  uSiteInv: { value: new THREE.Matrix4().makeRotationY(-SITE_ROT) },
  uCam: { value: new THREE.Vector3() }, // 현장 좌표의 눈 위치 (반사를 그릴 때는 거울 속 눈)
};
/** 땅과 건물이 하늘보다 뚜렷하게 어둡도록 누르는 정도. 사진의 밝기 차이에 맞췄다. */
const SKY_GAIN = 0.62;
const GREY = new THREE.Vector3(),
  luma = (v: number[]) => v[0] * 0.3 + v[1] * 0.6 + v[2] * 0.1;
export function applyEvening(e: Evening) {
  U.uMinutes.value = e.minutes;
  U.uExposure.value = e.exposure;
  lutTex.needsUpdate = true;
  U.uCloudDark.value.fromArray(e.cloudDark);
  U.uCloudLit.value.fromArray(e.cloudLit);
  U.uHaze.value.fromArray(e.haze);
  U.uWindow.value = e.windowFrac;
  e.bases.forEach((b, i) => {
    const v = U.uBase.value[i].fromArray(b);
    if (i < 3) {
      const g = luma(b);
      v.lerp(GREY.set(g, g, g), 0.3).multiplyScalar(SKY_GAIN);
    }
  });
  const on = (i: number, k: number, full: number[]) => luma(e.bases[i]) / luma(full) / GAIN[k],
    g = U.uGlow.value;
  g[0] = 1;
  g[1] = on(4, 1, [1, 0.716, 0.392]);
  g[2] = on(5, 2, [1.0, 0.434, 0.162]);
  g[3] = on(6, 3, [0.254, 0.631, 0.352]);
  g[4] = on(7, 4, [1, 0.745, 0.434]);
  g[5] = 1;
  g[6] = 1;
  g[7] = 1;
}
