/**
 * 매장 안을 한 번 찍어 둔 여섯 면 그림. 안쪽 유리와 바닥, 포장지에 매장이 비치게 한다.
 * 매장 등만 켠 채로 찍으므로 저녁 시각과 상관없이 한 장이면 된다. 창 너머 하늘빛은 셰이더에서 더한다.
 */
import * as THREE from 'three';
import { SHOP, SITE_ROT, STORE } from '../world/layout';
import type { Eye } from './batch';
import { U } from './uniforms';

const AT = [-0.4, 1.75, 1.55] as const; // 찍는 자리 (편의점 로컬): 앞 통로 가운데
const n = (v: number) => v.toFixed(4),
  v3 = (a: readonly number[]) => `vec3(${a.map(n).join(',')})`,
  c = Math.cos(STORE.rot),
  s = Math.sin(STORE.rot);
export const ROOM_GLSL = /* glsl */ `
uniform samplerCube tRoom; uniform float uShop; uniform vec3 uEyeIn;
const vec3 RM0=${v3([SHOP.x0, SHOP.floor, SHOP.z0])}, RM1=${v3([SHOP.x1, SHOP.ceil, SHOP.z1])};
vec3 inStore(vec3 p){ vec2 q=p.xz-vec2(${n(STORE.x)},${n(STORE.z)}); return vec3(q.x*${n(c)}-q.y*${n(s)},p.y,q.x*${n(s)}+q.y*${n(c)}); }
vec3 dirIn(vec3 d){ return vec3(d.x*${n(c)}-d.z*${n(s)},d.y,d.x*${n(s)}+d.z*${n(c)}); }
bool within(vec3 q){ return all(greaterThan(q,RM0-.03))&&all(lessThan(q,RM1+.03)); }
/** 매장 안의 점 q에서 r 쪽으로 비친 것 (모두 편의점 로컬). 벽까지의 거리만큼 시차를 맞춘다 */
vec3 roomRef(vec3 q, vec3 r, vec3 siteR, float lod){
  q=clamp(q,RM0+.02,RM1-.02); vec3 a=(RM0-q)/r, b=(RM1-q)/r, m=max(a,b); float t=min(m.x,min(m.y,m.z)); vec3 h=q+r*t;
  vec3 col=min(textureLod(tRoom,h-${v3(AT)},lod).rgb,vec3(12.));
  // 거친 면에 비친 창은 가장자리가 번진다
  float k=max(.02,(lod-1.)*.32), k2=k*.5; vec4 e=vec4(${n(SHOP.river.y0)},${n(SHOP.river.y1)},${n(SHOP.river.z0)},${n(SHOP.river.z1)});
  float w=max(smoothstep(RM1.z-.02-k,RM1.z-.02,h.z)*smoothstep(.3-k2,.3+k2,h.y), (1.-smoothstep(RM0.x+.02,RM0.x+.02+k,h.x))*smoothstep(e.x-k2,e.x+k2,h.y)*(1.-smoothstep(e.y-k2,e.y+k2,h.y))*smoothstep(e.z-k2,e.z+k2,h.z)*(1.-smoothstep(e.w-k2,e.w+k2,h.z)));
  if(w>.002) col+=skyRough(siteR,.25)*.55*w; return col; }`;

/** 재질들이 함께 쓰는 값 */
export const ROOM = { tRoom: { value: null as THREE.Texture | null }, uShop: { value: 0 }, uEyeIn: { value: new THREE.Vector3() } };
let last: THREE.WebGLCubeRenderTarget | null = null;
export function captureRoom(
  r: THREE.WebGLRenderer,
  scene: THREE.Scene,
  eye: Eye,
  siteInv: THREE.Matrix4,
  site: THREE.Matrix4,
  keep: THREE.Object3D,
  look: (e: Eye) => void,
  size = 256,
) {
  last?.dispose();
  ROOM.tRoom.value = null; // 다시 찍을 때 지난 그림이 비치지 않게 한다
  const rt = (last = new THREE.WebGLCubeRenderTarget(size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    })),
    cube = new THREE.CubeCamera(0.05, 12, rt);
  cube.coordinateSystem = r.coordinateSystem;
  cube.updateCoordinateSystem();
  const p = new THREE.Vector3(STORE.x + AT[0] * c + AT[2] * s, AT[1], STORE.z - AT[0] * s + AT[2] * c),
    was = U.uCam.value.clone();
  U.uCam.value.copy(p);
  cube.position.copy(p).applyMatrix4(site);
  cube.rotation.y = SITE_ROT + STORE.rot;
  cube.updateMatrixWorld(true);
  const bases = U.uBase.value.map((v) => v.clone()),
    shown: THREE.Object3D[] = [];
  U.uBase.value.forEach((v, i) => {
    if (i !== 3) v.set(0, 0, 0);
  });
  U.uLite.value = 1;
  const walk = (o: THREE.Object3D) => {
    for (const k of o.children) {
      if (k === keep) continue;
      let has = false;
      k.traverse((q) => {
        has ||= q === keep;
      });
      if (has) walk(k);
      else if (k.visible) {
        k.visible = false;
        shown.push(k);
      }
    }
  };
  walk(scene);
  const old = r.getRenderTarget(),
    col = r.getClearColor(new THREE.Color()),
    al = r.getClearAlpha();
  r.setClearColor(0x000000, 1);
  rt.texture.generateMipmaps = false;
  cube.children.forEach((k, i) => {
    const cam = k as THREE.PerspectiveCamera;
    if (i === 5) rt.texture.generateMipmaps = true;
    look(eye.set(cam, size, 0.8, siteInv, site));
    r.setRenderTarget(rt, i);
    r.clear();
    r.render(scene, cam);
  });
  r.setRenderTarget(old);
  r.setClearColor(col, al);
  for (const o of shown) o.visible = true;
  U.uBase.value.forEach((v, i) => v.copy(bases[i]));
  U.uLite.value = 0;
  U.uCam.value.copy(was);
  ROOM.tRoom.value = rt.texture;
}
