/** 밝기 범위가 넓은 그림을 화면 색으로 바꾼다. 번짐, 톤 매핑, 약한 렌즈 왜곡, 비네팅, 필름 입자. */
import * as THREE from 'three';
import { SHOULDER } from '../time/evening';
import { U } from './uniforms';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  readonly rt: THREE.WebGLRenderTarget;
  private chain: THREE.WebGLRenderTarget[] = [];
  private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private down = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(float x,float y){ vec3 c=min(texture2D(t,vUv+vec2(x,y)*px).rgb,vec3(30.)); return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.15):c; }
    void main(){ vec3 c=s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(0.,2.)+s(-2.,0.)+s(2.,0.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125; gl_FragColor=vec4(c,1.); }` });
  private up = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, a: { value: 0.6 } }, vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float a; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
    void main(){ vec3 c=s(0.,0.)*.25+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*.125+(s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))*.0625; gl_FragColor=vec4(c,a); }` });
  readonly final = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, b: { value: null }, uExposure: U.uExposure, uAdapt: { value: 1 }, uFx: { value: 1 }, uAspect: { value: 1.6 }, uSeed: { value: 0 } }, vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t,b; uniform float uExposure,uAdapt,uFx,uAspect,uSeed;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 tone(vec3 x){ const float a=${SHOULDER}; return mix(x,a+(1.-a)*(1.-exp(-(x-a)/(1.-a))),step(a,x)); }
    void main(){
      vec2 c=(vUv-.5)*vec2(uAspect,1.); float r2=dot(c,c); vec2 uv=.5+(vUv-.5)*(1.-uFx*.022*(1.-r2*.55)); 
      vec3 x=texture2D(t,uv).rgb; x=mix(x,texture2D(b,uv).rgb,.055*uFx);
      x*=uExposure*uAdapt; x*=1.-uFx*.17*smoothstep(.15,1.05,r2);
      float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(x,vec3(l),smoothstep(1.6,10.,l)*.55);
      x=tone(max(x,0.)); x+= (vec3(.012,.010,.020))*(1.-smoothstep(0.,.12,l)); // 그늘은 검정이 아니라 남보라
      vec3 s=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
      float g=h(gl_FragCoord.xy+uSeed)+h(gl_FragCoord.xy*1.3+uSeed+17.)-1.; s+=g*(uFx*.013+.002);
      gl_FragColor=vec4(s,1.);
    }` });
  constructor(samples: number) {
    this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples });
    this.scene.add(this.quad); this.quad.frustumCulled = false;
  }
  setSize(w: number, h: number) {
    this.rt.setSize(w, h); this.chain.forEach((c) => c.dispose()); this.chain = [];
    let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.chain.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); a >>= 1; b >>= 1; }
    this.final.uniforms.uAspect.value = w / h;
  }
  private pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }
  render(r: THREE.WebGLRenderer) {
    const ac = r.autoClear; r.autoClear = false;
    let src = this.rt; this.chain.forEach((c, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(r, this.down, c); src = c; });
    for (let i = this.chain.length - 1; i > 0; i--) { const u = this.up.uniforms; u.t.value = this.chain[i].texture; u.px.value.set(1 / this.chain[i].width, 1 / this.chain[i].height); this.pass(r, this.up, this.chain[i - 1]); }
    this.final.uniforms.t.value = this.rt.texture; this.final.uniforms.b.value = this.chain[0].texture; this.pass(r, this.final, null);
    r.autoClear = ac;
  }
}
