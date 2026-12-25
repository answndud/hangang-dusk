/**
 * 강변길을 걷는 먼 사람들. 걸어서 닿을 수 있는 곳보다 30m 넘게 떨어진 자리에만 둔다.
 * 옷과 얼굴은 만들지 않는다. 저녁 하늘과 물빛을 등진 윤곽과 걸음걸이만 보인다.
 */
import * as THREE from 'three';
import { rng } from '../core/rng';
import { COMMON, SITE_VERT } from '../render/glsl';
import { U } from '../render/uniforms';

/** 걷는 구간 [끝, 끝](현장 x)과 사람 수. 서쪽은 성수 방향, 동쪽은 잠실 방향 */
const PATHS: [number, number, number][] = [
  [-300, -140, 13],
  [74, 210, 7],
];

/** 키 1.7m인 사람. 붙임값 limb: x는 흔들리는 폭(라디안), y는 관절 높이, z는 걷는 사람만 1 */
function body(): THREE.InstancedBufferGeometry {
  const pos: number[] = [],
    nor: number[] = [],
    limb: number[] = [],
    idx: number[] = [];
  /** 높이마다 [y, 앞뒤 반폭, 좌우 반폭, x 자리, z를 더 옮긴 만큼]인 고리를 이은 통 */
  const tube = (rings: [number, number, number, number, number?][], z: number, swing: number, joint: number) => {
    const N = 7,
      b = pos.length / 3;
    for (const [y, a, w, x, out = 0] of rings)
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 6.2832;
        pos.push(x + Math.cos(t) * a, y, z + out + Math.sin(t) * w);
        nor.push(Math.cos(t), 0.15, Math.sin(t));
        limb.push(swing, joint);
      }
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const p = b + j * N + i,
          q = b + j * N + ((i + 1) % N);
        idx.push(p, p + N, q, q, p + N, q + N);
      }
  };
  tube(
    [
      [1.47, 0.03, 0.03, 0],
      [1.5, 0.075, 0.062, 0.01],
      [1.58, 0.1, 0.08, 0.015],
      [1.66, 0.085, 0.072, 0.005],
      [1.71, 0.02, 0.02, 0],
    ],
    0,
    0,
    0,
  ); // 머리
  tube(
    [
      [0.6, 0.135, 0.175, 0],
      [0.8, 0.13, 0.17, 0],
      [1.02, 0.115, 0.15, 0],
      [1.26, 0.12, 0.175, 0],
      [1.36, 0.105, 0.165, 0],
      [1.42, 0.08, 0.115, 0],
      [1.46, 0.055, 0.06, 0],
      [1.5, 0.045, 0.045, 0.005],
    ],
    0,
    0,
    0,
  ); // 무릎 위까지 오는 겨울 겉옷
  for (const s of [-1, 1]) {
    tube(
      [
        [0.02, 0.05, 0.045, 0.05],
        [0.09, 0.055, 0.045, 0],
        [0.45, 0.058, 0.055, 0],
        [0.86, 0.08, 0.075, 0],
      ],
      s * 0.08,
      s * 0.4,
      0.88,
    );
    tube(
      [
        [0.72, 0.036, 0.034, 0.05, s * 0.035],
        [0.84, 0.042, 0.038, 0.035, s * 0.035],
        [1.08, 0.052, 0.046, 0, s * 0.03],
        [1.3, 0.06, 0.05, 0, s * 0.012],
        [1.39, 0.05, 0.04, 0, -s * 0.02],
      ],
      s * 0.165,
      -s * 0.3,
      1.36,
    );
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('limb', new THREE.Float32BufferAttribute(limb, 2));
  g.setIndex(idx);
  return g;
}

export function createWalkers(): THREE.Mesh {
  const r = rng(4711),
    path: number[] = [],
    who: number[] = [];
  for (const [a, b, n] of PATHS)
    for (let i = 0; i < n; i++) {
      const pair = i % 4 === 1,
        still = i % 5 === 3,
        z = still ? 17.9 : 14.2 + r() * 3,
        v = still ? 0 : 1.05 + r() * 0.45,
        at = r();
      for (let k = 0; k < (pair ? 2 : 1); k++) {
        path.push(a, b - a, z + k * 0.62, v);
        who.push(at, r(), 0.93 + r() * 0.12, r());
      } // 둘이 나란히 걷기도 한다
    }
  const g = body();
  g.setAttribute('iPath', new THREE.InstancedBufferAttribute(new Float32Array(path), 4));
  g.setAttribute('iWho', new THREE.InstancedBufferAttribute(new Float32Array(who), 4));
  g.instanceCount = who.length / 4;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'walkers',
      uniforms: { ...U },
      vertexShader: `${SITE_VERT} uniform float uTime; attribute vec2 limb; attribute vec4 iPath, iWho; varying vec3 vP,vN; varying float vW;
      void main(){
        // 구간 끝에서 돌아서는 왕복. 멈춘 사람은 난간에 서서 강을 본다
        float L=iPath.y, s=mod(iWho.x*2.*L+iPath.w*uTime,2.*L), go=s<L?1.:-1., x=iPath.x+(s<L?s:2.*L-s), moving=step(.01,iPath.w), turn=smoothstep(0.,.8,min(min(s,abs(s-L)),2.*L-s));
        vec3 p=position; float a=limb.x*moving*turn*sin(uTime*iPath.w*4.4+iWho.y*6.28); vec2 q=vec2(p.x,p.y-limb.y); if(abs(limb.x)>0.) p.xy=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)+limb.y);
        p.y+=moving*.018*abs(sin(uTime*iPath.w*4.4+iWho.y*6.28)); p*=iWho.z; vec3 n=normal;
        vec2 f=moving>.5?vec2(go,0.):vec2(0.,1.); p.xz=vec2(p.x*f.x-p.z*f.y,p.x*f.y+p.z*f.x); n.xz=vec2(n.x*f.x-n.z*f.y,n.x*f.y+n.z*f.x);
        p.xz+=vec2(x,iPath.z); vec4 w=modelMatrix*vec4(p,1.); vP=(uSiteInv*w).xyz; vN=n; vW=iWho.w; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON} varying vec3 vP,vN; varying float vW;
      void main(){ float d=length(uCam-vP); vec3 n=normalize(vN); vec3 E=uBase[1]*(.42+.25*n.y)+mix(uBase[2],uBase[0],smoothstep(-.6,.9,dot(n.xz,SUN)))*.38;
        vec3 k=vW<.3?vec3(.030,.034,.048):vW<.6?vec3(.052,.044,.040):vW<.85?vec3(.028,.040,.042):vec3(.115,.105,.095); gl_FragColor=vec4(haze(E*k+trainLight(vP,n)*k,d),d); }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}
