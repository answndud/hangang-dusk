/** 수평면 하나에 대한 거울상. 화면보다 넓게 그려 두어 물결로 흔들린 반사가 가장자리에서 끊기지 않게 한다. */
import * as THREE from 'three';
import { portal } from './portal';
import { U } from './uniforms';

const GX = 14,
  GY = 14,
  V = new THREE.Vector3(),
  D = new THREE.Vector3(),
  O = new THREE.Vector3(),
  UP = new THREE.Vector3(),
  FW = new THREE.Vector3(),
  Q4 = new THREE.Vector4(),
  CL = new THREE.Vector4(),
  EYE0 = new THREE.Vector3(),
  N = new THREE.Vector3(),
  PL = new THREE.Plane(),
  CC = new THREE.Color();

export class Mirror {
  static readonly OVERSCAN = 1.22;
  readonly rt: THREE.WebGLRenderTarget;
  /** 그림판에서 실제로 그리는 넓이(픽셀). 배율이 바뀌어도 그림판은 새로 만들지 않는다 */
  readonly used = { w: 8, h: 8 };
  readonly uniforms: { tMirror: { value: THREE.Texture }; uMirrorVP: { value: THREE.Matrix4 }; uMirrorSize: { value: THREE.Vector4 } };
  private cam = new THREE.PerspectiveCamera();
  /** on: 이 거울을 쓰는 바닥이 있는 곳 (현장 좌표) */
  constructor(
    private y: number,
    private scale: number,
    samples: number,
    private on: (x: number, z: number) => boolean,
  ) {
    this.rt = new THREE.WebGLRenderTarget(8, 8, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      samples,
      resolveDepthBuffer: false,
      storeMultisampledDepthBuffer: false,
    });
    this.uniforms = {
      tMirror: { value: this.rt.texture },
      uMirrorVP: { value: new THREE.Matrix4() },
      uMirrorSize: { value: new THREE.Vector4() },
    };
  }
  configure(scale: number, samples: number) {
    this.scale = scale;
    if (this.rt.samples !== samples) {
      this.rt.samples = samples;
      this.rt.dispose();
    }
  }
  /** 배율이 1일 때의 크기로 그림판을 만든다 */
  setSize(w: number, h: number) {
    this.rt.setSize(Math.max(8, Math.round(w * this.scale)), Math.max(8, Math.round(h * this.scale)));
    this.use(1);
  }
  /** 그림판에서 k배만큼만 쓴다 */
  use(k: number) {
    const { width, height } = this.rt,
      u = this.used;
    u.w = Math.max(8, Math.round(width * k));
    u.h = Math.max(8, Math.round(height * k));
    this.rt.viewport.set(0, 0, u.w, u.h);
    this.uniforms.uMirrorSize.value.x = u.w / width;
    this.uniforms.uMirrorSize.value.y = u.h / height;
  }
  /** 화면에서 이 바닥이 보이는 곳을 거울 그림의 자리로 옮겨 감싼다. 보이지 않으면 false */
  private region(cam: THREE.PerspectiveCamera): boolean {
    let x0 = 9,
      x1 = -9,
      y1 = -9;
    const vp = this.uniforms.uMirrorVP.value;
    O.setFromMatrixPosition(cam.matrixWorld);
    for (let j = 0; j <= GY; j++)
      for (let i = 0; i <= GX; i++) {
        D.set((i / GX) * 2 - 1, (j / GY) * 2 - 1, 0.5)
          .unproject(cam)
          .sub(O)
          .normalize();
        if (D.y > -1e-4) continue;
        const t = Math.min((this.y - O.y) / D.y, 4000);
        V.copy(O).addScaledVector(D, t);
        N.copy(V).applyMatrix4(U.uSiteInv.value);
        if (!this.on(N.x, N.z) || (portal.inside && !portal.ray(EYE0.copy(O).applyMatrix4(U.uSiteInv.value), N.sub(EYE0).normalize())))
          continue;
        V.applyMatrix4(vp);
        x0 = Math.min(x0, V.x);
        x1 = Math.max(x1, V.x);
        y1 = Math.max(y1, V.y);
      }
    if (x1 < x0) return false;
    // 거칠게 번진 반사는 옆으로 조금, 위쪽 물체(거울 그림에서는 아래)로 많이 퍼진다
    const { w, h } = this.used,
      px = (v: number, n: number) => Math.min(n, Math.max(0, Math.round((v * 0.5 + 0.5) * n)));
    const a = px(x0 - 0.3, w),
      b = px(x1 + 0.3, w),
      t = px(y1 + 0.24, h);
    this.rt.scissor.set(a, 0, Math.max(1, b - a), Math.max(1, t));
    return true;
  }
  /** 바닥이 화면에 없으면 그리지 않고 false */
  render(
    r: THREE.WebGLRenderer,
    scene: THREE.Scene,
    cam: THREE.PerspectiveCamera,
    hide: THREE.Object3D[],
    look: (cam: THREE.PerspectiveCamera, height: number) => void,
  ): boolean {
    const c = this.cam;
    UP.set(0, 1, 0).applyQuaternion(cam.quaternion);
    FW.set(0, 0, -1).applyQuaternion(cam.quaternion);
    c.position.set(cam.position.x, 2 * this.y - cam.position.y, cam.position.z);
    c.up.set(UP.x, -UP.y, UP.z);
    c.lookAt(c.position.x + FW.x, c.position.y - FW.y, c.position.z + FW.z);
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const P = c.projectionMatrix.copy(cam.projectionMatrix),
      k = Mirror.OVERSCAN;
    P.elements[0] /= k;
    P.elements[5] /= k;
    const focal = P.elements[5] * this.used.h * 0.5;
    this.uniforms.uMirrorVP.value.multiplyMatrices(P, c.matrixWorldInverse);
    this.uniforms.uMirrorSize.value.z = focal;
    portal.aim(U.uCam.value, null, 0.4);
    if (!this.region(cam)) return false;
    // 거울면 아래를 잘라내는 비스듬한 가까운 면
    PL.normal.set(0, 1, 0);
    PL.constant = -(this.y + 0.003);
    PL.applyMatrix4(c.matrixWorldInverse);
    const cl = CL.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant),
      e = P.elements;
    const q = Q4.set((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cl.multiplyScalar(2 / cl.dot(q));
    e[2] = cl.x;
    e[6] = cl.y;
    e[10] = cl.z + 1;
    e[14] = cl.w;
    c.projectionMatrixInverse.copy(P).invert();
    EYE0.copy(U.uCam.value);
    for (const o of hide) o.visible = false;
    U.uCam.value.copy(c.position).applyMatrix4(U.uSiteInv.value);
    U.uLite.value = 1;
    look(c, this.used.h);
    const old = r.getRenderTarget(),
      auto = r.autoClear,
      hz = U.uHaze.value;
    r.setClearColor(CC.setRGB(hz.x, hz.y, hz.z), 1);
    this.rt.scissorTest = false;
    r.setRenderTarget(this.rt);
    r.clear();
    this.rt.scissorTest = true;
    r.setRenderTarget(this.rt);
    r.autoClear = false;
    r.render(scene, c);
    r.autoClear = auto;
    r.setRenderTarget(old);
    for (const o of hide) o.visible = true;
    U.uCam.value.copy(EYE0);
    U.uLite.value = 0;
    return true;
  }
}
/** P: 반사점, V: 눈 쪽 방향, ds: 눈까지 거리 (모두 현장 좌표). uSite: 현장→세계 */
export const MIRROR_GLSL = /* glsl */ `
uniform sampler2D tMirror; uniform mat4 uMirrorVP, uSite; uniform vec4 uMirrorSize; // xy: 그림판에서 쓰는 몫, z: 초점 거리(픽셀)
vec2 mirrorUv(vec3 h){ vec4 q=uMirrorVP*uSite*vec4(h,1.); return q.xy/q.w*.5+.5; }
/** 기울기 s를 가진 면에서 반사된 빛. hit는 반사된 물체까지의 어림 거리 */
vec3 mirrorTap(vec3 P, vec3 V, vec2 s, float hit, float lod){
  vec3 R=reflect(-V,normalize(vec3(-s.x,1.,-s.y))); R.y=max(abs(R.y),.0015);
  vec2 uv=clamp(mirrorUv(P+R*hit),.002,.998); return min(textureLod(tMirror,uv*uMirrorSize.xy,lod).rgb,vec3(14.));
}
float mirrorHit(vec3 P, vec3 V, float ds){ vec2 uv=clamp(mirrorUv(P),.002,.998); return clamp(textureLod(tMirror,uv*uMirrorSize.xy,0.).a-ds,.02,5000.); }
/** 거칠기만큼 위아래로 길게 번진 반사 */
vec3 mirrorBlur(vec3 P, vec3 V, vec2 s0, float sig, float ds, float jit){
  float hit=mirrorHit(P,V,ds), k=hit/(hit+ds); vec2 f=normalize(V.xz+1e-5), g=vec2(-f.y,f.x);
  float step1=2.*sig*3.4/float(TAPS)*k*uMirrorSize.z, lod=clamp(log2(max(step1*.8,1.)),0.,7.);
  vec3 c=vec3(0.); float w=0.;
  for(int i=0;i<TAPS;i++){
    float u=(float(i)+jit)/float(TAPS)*2.-1., a=u*1.7, q=exp(-.5*a*a*1.25), lat=(fract(float(i)*.618+jit*.7)-.5)*1.7;
    c+=mirrorTap(P,V,s0+f*a*sig+g*lat*sig,hit,lod)*q; w+=q;
  }
  return c/w;
}`;
