/** 밝기 범위가 넓은 그림을 화면 색으로 바꾼다. 번짐, 톤 매핑, 약한 렌즈 왜곡, 비네팅, 필름 입자. */
import * as THREE from 'three';
import { SHOULDER, smooth } from '../time/evening';
import { U } from './uniforms';

/** 대표 구도에서 노출이 그대로(1배)가 되는 밝기. 밤에는 눈이 밝은 곳을 기준으로 삼지 않게 낮춘다. */
const KEYS: [number, number][] = [
  [3, 0.3],
  [15, 0.25],
  [30, 0.09],
  [50, 0.04],
];
const keyOf = (m: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && m > KEYS[i + 1][0]) i++;
  const [a, x] = KEYS[i],
    [b, y] = KEYS[i + 1],
    k = Math.min(1, Math.max(0, (m - a) / (b - a)));
  return Math.exp(Math.log(x) * (1 - k) + Math.log(y) * k);
};
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** 빛의 세기만 담는 가벼운 형식(화소당 4바이트). 알파가 없다. */
const LIGHT = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } as const;
export class Post {
  readonly rt: THREE.WebGLRenderTarget;
  /** 그림판에서 실제로 그리는 넓이(픽셀). 배율이 바뀌어도 그림판은 새로 만들지 않는다 */
  readonly used = { w: 8, h: 8 };
  private out = 8;
  private chain: THREE.WebGLRenderTarget[] = [];
  private share = new THREE.Vector2(1, 1);
  private scene = new THREE.Scene();
  private cam = new THREE.Camera();
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private down = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, use: { value: this.share } },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform vec2 use; uniform float first; vec3 s(float x,float y){ vec2 p=vUv+vec2(x,y)*px; if(first>.5) p=min(p,1.-.5*px)*use; vec3 c=min(texture2D(t,p).rgb,vec3(30.)); return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.15):c; }
    void main(){ vec3 c=s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(0.,2.)+s(-2.,0.)+s(2.,0.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125; gl_FragColor=vec4(c,1.); }`,
  });
  private up = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, a: { value: 0.6 } },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float a; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
    void main(){ vec3 c=s(0.,0.)*.25+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*.125+(s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))*.0625; gl_FragColor=vec4(c,a); }`,
  });
  readonly final = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      t: { value: null },
      b: { value: null },
      uExposure: U.uExposure,
      tA: { value: null },
      uFx: { value: 1 },
      uAspect: { value: 1.6 },
      uPx: { value: new THREE.Vector3() },
      use: { value: this.share },
      uSeed: { value: 0 },
    },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t,b; uniform sampler2D tA; uniform float uExposure,uFx,uAspect,uSeed; uniform vec3 uPx; uniform vec2 use; vec2 on(vec2 p){ return clamp(p,.5*uPx.xy,1.-.5*uPx.xy)*use; }
    vec3 tapT(vec2 p){ vec3 c=texture2D(t,on(p)).rgb*uExposure; return c/(1.+max(c.r,max(c.g,c.b))); }
    /** 작게 그린 그림을 키울 때: 가장자리를 살리는 보간(캣멀롬 5번 읽기). 밝은 등 둘레가 튀지 않게 눌러서 섞고 되돌린다 */
    vec3 grow(vec2 uv){ vec2 s=uv/uPx.xy, c=floor(s-.5)+.5, f=s-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2; vec2 p0=(c-1.)*uPx.xy, p3=(c+2.)*uPx.xy, p12=(c+w2/w12)*uPx.xy;
      float a=w12.x*w0.y,b2=w0.x*w12.y,d=w12.x*w12.y,e=w3.x*w12.y,g=w12.x*w3.y; vec3 m=tapT(p12), r=(tapT(vec2(p12.x,p0.y))*a+tapT(vec2(p0.x,p12.y))*b2+m*d+tapT(vec2(p3.x,p12.y))*e+tapT(vec2(p12.x,p3.y))*g)/(a+b2+d+e+g);
      r=clamp(r,vec3(0.),vec3(.985)); return r/(1.-max(r.r,max(r.g,r.b)))/uExposure; }
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 tone(vec3 x){ const float a=${SHOULDER}; return mix(x,a+(1.-a)*(1.-exp(-(x-a)/(1.-a))),step(a,x)); }
    void main(){
      vec2 c=(vUv-.5)*vec2(uAspect,1.); float r2=dot(c,c); vec2 uv=.5+(vUv-.5)*(1.-uFx*.022*(1.-r2*.55)); 
      vec3 x=uPx.z>.5?grow(uv):texture2D(t,on(uv)).rgb; x=mix(x,texture2D(b,uv).rgb,.055*uFx);
      x*=uExposure*texture2D(tA,vec2(.5)).r; x*=1.-uFx*.17*smoothstep(.15,1.05,r2);
      float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(x,vec3(l),smoothstep(1.6,10.,l)*.55);
      x=tone(max(x,0.)); x+= (vec3(.012,.010,.020))*(1.-smoothstep(0.,.12,l)); // 그늘은 검정이 아니라 남보라
      vec3 s=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
      float g=h(gl_FragCoord.xy+uSeed)+h(gl_FragCoord.xy*1.3+uSeed+17.)-1.; s+=g*(uFx*.013+.002);
      gl_FragColor=vec4(s,1.);
    }`,
  });
  /** 눈의 적응: 화면 평균 밝기를 보고 노출을 조금씩 옮긴다. 1x1 그림에 지난 값과 섞어 쌓는다. */
  private eye = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private adapt = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { t: { value: null }, a: { value: 1 }, uExposure: U.uExposure, uKey: { value: 0.3 }, uMost: { value: 1.22 } },
    vertexShader: VS,
    fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float a,uExposure,uKey,uMost; void main(){ float s=0.,w=0.; for(int j=0;j<5;j++) for(int i=0;i<7;i++){ vec2 q=(vec2(float(i),float(j))+.5)/vec2(7.,5.); float k=1.3-length(q-.5); s+=k*log(dot(texture2D(t,q).rgb,vec3(.3,.6,.1))*uExposure+.004); w+=k; } float L=exp(s/w); gl_FragColor=vec4(vec3(clamp(pow(uKey/L,.28),.80,uMost)),a); }`,
  });
  configure(samples: number) {
    if (this.rt.samples !== samples) {
      this.rt.samples = samples;
      this.rt.dispose();
    }
  }
  setEffects(on: boolean) {
    this.final.uniforms.uFx.value = on ? 1 : 0;
  }
  constructor(samples: number) {
    this.rt = new THREE.WebGLRenderTarget(8, 8, { ...LIGHT, samples, resolveDepthBuffer: false, storeMultisampledDepthBuffer: false });
    this.scene.add(this.quad);
    this.quad.frustumCulled = false;
  }
  /** w,h: 배율이 1일 때 장면을 그리는 크기, out: 화면에 내보내는 가로 크기 */
  setSize(w: number, h: number, out: number) {
    this.rt.setSize(w, h);
    this.out = out;
    this.use(1);
    this.chain.forEach((c) => c.dispose());
    this.chain = [];
    let a = w >> 1,
      b = h >> 1;
    for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) {
      this.chain.push(new THREE.WebGLRenderTarget(a, b, { ...LIGHT, depthBuffer: false }));
      a >>= 1;
      b >>= 1;
    }
    this.final.uniforms.uAspect.value = w / h;
  }
  /** 그림판에서 k배만큼만 쓴다. 화면보다 작아지면 키우면서 또렷하게 다듬는다 */
  use(k: number) {
    const { width, height } = this.rt,
      u = this.used;
    u.w = Math.max(16, Math.round(width * k));
    u.h = Math.max(16, Math.round(height * k));
    this.share.set(u.w / width, u.h / height);
    this.rt.viewport.set(0, 0, u.w, u.h);
    this.rt.scissor.set(0, 0, u.w, u.h);
    this.rt.scissorTest = k < 1;
    this.final.uniforms.uPx.value.set(1 / u.w, 1 / u.h, this.out > u.w * 1.02 ? 1 : 0);
  }
  private pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    r.setRenderTarget(to);
    r.render(this.scene, this.cam);
  }
  render(r: THREE.WebGLRenderer, dt: number) {
    const ac = r.autoClear;
    r.autoClear = false;
    let src = this.rt;
    this.chain.forEach((c, i) => {
      const u = this.down.uniforms;
      u.t.value = src.texture;
      u.px.value.set(1 / (i ? src.width : this.used.w), 1 / (i ? src.height : this.used.h));
      u.first.value = i ? 0 : 1;
      this.pass(r, this.down, c);
      src = c;
    });
    for (let i = this.chain.length - 1; i > 0; i--) {
      const u = this.up.uniforms;
      u.t.value = this.chain[i].texture;
      u.px.value.set(1 / this.chain[i].width, 1 / this.chain[i].height);
      this.pass(r, this.up, this.chain[i - 1]);
    }
    {
      const u = this.adapt.uniforms;
      u.t.value = this.chain[this.chain.length - 2].texture;
      u.a.value = 1 - Math.exp(-dt / 1.6);
      u.uKey.value = keyOf(U.uMinutes.value);
      u.uMost.value = 1.22 - 0.3 * smooth(18, 45, U.uMinutes.value);
      this.pass(r, this.adapt, this.eye);
      this.final.uniforms.tA.value = this.eye.texture;
      if (dt !== Infinity) this.final.uniforms.uSeed.value = Math.random() * 500;
    }
    this.final.uniforms.t.value = this.rt.texture;
    this.final.uniforms.b.value = this.chain[0].texture;
    this.pass(r, this.final, null);
    r.autoClear = ac;
  }
}
