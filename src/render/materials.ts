/** 구운 빛을 쓰는 고체 재질 하나로 콘크리트, 강철, 나무 등을 모두 그린다. */
import * as THREE from 'three';
import { COMMON, SITE_VERT } from './glsl';
import { U } from './uniforms';
import { tex } from './textures';
import type { MatKey } from '../world/geo';

const VERT = /* glsl */ `${SITE_VERT} uniform float uTime;
attribute vec3 aCol; attribute vec4 bk0, bk1;
varying vec3 vP, vN; centroid varying vec3 vC; varying vec2 vUv2; centroid varying vec4 vB0, vB1;
void main(){
  mat4 m = modelMatrix; vec3 position0=position;
  #ifdef SWAY
    position0.xz += uv.x*(vec2(sin(uTime*1.1+position.x*.7),cos(uTime*.83+position.z*.6))*.7+vec2(sin(uTime*2.7+position.y*2.+position.x),0.)*.3);
  #endif
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
  #endif
  vec4 w = m*vec4(position0,1.); vP=(uSiteInv*w).xyz; vN=mat3(uSiteInv)*mat3(m)*normal; vC=aCol; vUv2=uv; vB0=bk0; vB1=bk1;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */ `${COMMON}
varying vec3 vP, vN; centroid varying vec3 vC; varying vec2 vUv2; centroid varying vec4 vB0, vB1;
uniform sampler2D tD, tN, tR; uniform vec3 uAvg; uniform float uScale, uBump, uRough, uMetal, uGrime, uDetail; uniform vec2 uRoughMap;
void main(){
  vec3 N0=normalize(vN); if(!gl_FrontFacing) N0=-N0;
  vec3 V=uCam-vP; float dist=length(V); V/=dist;
  vec3 N=N0, alb=clamp(vC,0.,1.); float rough=uRough; vec2 uv=vUv2*uScale;
  #ifdef TURN
    uv=uv.yx*vec2(1.,-1.);
  #endif
  float em=0.; int eg=0;
  #ifdef SIGN
    alb=texture2D(tD,vUv2).rgb*.8; em=clamp(vC.r,0.,2.); eg=int(vC.g+.5);
  #endif
  #ifdef MAPPED
    // 큰 얼룩과 작은 입자를 섞어 반복을 숨긴다
    if(uLite<.5){
    vec2 uvb = mat2(.8,-.6,.6,.8)*uv*.37+.31;
    vec3 t1=texture2D(tD,uv).rgb/uAvg, t2=texture2D(tD,uvb).rgb/uAvg;
    alb *= mix(vec3(1.), t1*mix(vec3(1.),t2,.45), uDetail);
    float rm=texture2D(tR,uv).r; rough=clamp(uRough+uRoughMap.x+(rm-.5)*uRoughMap.y,.04,1.);
    vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 du1=dFdx(uv), du2=dFdy(uv);
    vec3 a=cross(dp2,N0), b=cross(N0,dp1), T=a*du1.x+b*du2.x, B=a*du1.y+b*du2.y; float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
    vec3 nm=texture2D(tN,uv).xyz*2.-1.; nm.xy*=uBump*smoothstep(140.,20.,dist);
    N=normalize(T*inv*nm.x+B*inv*nm.y+N0*max(nm.z,.2));
    } else rough=clamp(uRough+uRoughMap.x,.04,1.);
  #endif
  #ifdef TURF
    { float a=texture2D(uCloudTex,vP.xz*.21).b, b=texture2D(uCloudTex,vP.xz*1.7).a, c=texture2D(uCloudTex,vP.xz*.031).g; alb=mix(mix(vec3(.085,.075,.046),vec3(.052,.060,.034),texture2D(uCloudTex,vP.xz*.013).r),mix(vec3(.040,.062,.018),vec3(.115,.095,.042),smoothstep(.34,.66,a*.55+c*.45)),.6*smoothstep(-84.,-52.,vP.x)*(1.-smoothstep(26.,58.,vP.x)))*(.55+1.9*b*b+.9*texture2D(uCloudTex,vP.xz*.55+.3).b)*1.02; }
  #endif
  #ifdef TILES
    { vec2 q=vUv2/.6, f=(.5-abs(fract(q)-.5))*.6, w=fwidth(vUv2)+1e-4; alb*=(.93+.1*hash12(floor(q)))*(1.-.5*max(clamp((.003-f.x)/w.x+.5,0.,1.)*min(1.,.006/w.x),clamp((.003-f.y)/w.y+.5,0.,1.)*min(1.,.006/w.y))); }
  #endif
  #ifdef RIBS
    // 골판: 22cm마다 좁게 솟은 골. 옆면에서만 휘고, 멀어지면 평평하게 되돌린다
    { vec3 t=normalize(vec3(N0.z,0.,-N0.x)+vec3(1e-5,0.,0.)); float q=dot(vP,t)/.22, f=abs(fract(q)-.5)*.22, fw=fwidth(q)*.22, k=smoothstep(.10,.02,fw)*(1.-abs(N0.y));
      float side=smoothstep(.030-fw,.034,f)*(1.-smoothstep(.046,.052+fw,f)); N=normalize(N+t*sign(fract(q)-.5)*side*.85*k); alb*=1.-.16*k*(1.-smoothstep(.050,.062+fw,f))*smoothstep(.04,.052,f); }
  #endif
  vec4 g1=texture2D(uCloudTex, vec2(vP.x+vP.z, vP.y)*.043), g3=texture2D(uCloudTex, vec2(vP.x-vP.z,vP.y*1.3)*.17);
  // 빗물이 흘러내린 자국: 가늘고 드문 세로줄이 군데군데 모인다. 구름처럼 뭉게뭉게한 얼룩은 콘크리트에 없다
  float hu=vP.x+vP.z, st1=texture2D(uCloudTex,vec2(hu*.083,vP.y*.009)).a, st2=texture2D(uCloudTex,vec2(hu*.023+.37,vP.y*.017)).r;
  float streak=smoothstep(.50,.66,st1)*smoothstep(.40,.60,st2)*(1.-abs(N0.y));
  alb *= 1.-uGrime*(streak*.42+smoothstep(.42,.70,g1.b)*.15+smoothstep(.45,.70,g3.b)*.12);
  float wet = clamp(N0.y,0.,1.)*.8 + streak*uGrime*.4; alb*=1.-wet*.35; 
  #ifdef TURN
    rough=mix(rough,.42,wet); alb*=1.-wet*.25;
  #else
    rough=mix(rough,.18,wet*.7);
  #endif
  #ifdef FORMWORK
    // 거푸집 자국: 1.8m 단 높이 줄과 세로 이음, 긴결재 구멍
    vec2 fw=vec2(vUv2.x/1.22, (vP.y+2.)/1.8), fd=abs(fract(fw)-.5), fww=fwidth(fw)+1e-4;
    float seam=max(1.-smoothstep(0.,.012+fww.x,.5-fd.x),1.-smoothstep(0.,.010+fww.y,.5-fd.y))*smoothstep(220.,40.,dist);
    float hole=(1.-smoothstep(.03,.045,length((fract(fw*2.)-.5)*vec2(.61,.9))))*smoothstep(60.,15.,dist);
    float pv=hash12(floor(fw)+7.); alb*=(1.-.28*seam)*(1.-.5*hole)*(.84+.32*pv);
    alb*=mix(vec3(.55,.55,.5),vec3(1.),smoothstep(-1.6,1.4+.8*(g1.r-.5),vP.y)); // 물가의 젖은 띠
  #endif
  vec3 E=irradiance(clamp(vB0,0.,1.),clamp(vB1,0.,1.)); // 얇은 면 가장자리에서 보간값이 범위를 벗어나는 것을 막는다
  #ifdef MAPPED
    E*=clamp(1.+dot(N-N0,normalize(vec3(-.35,.8,.35)))*1.1,.45,1.6);
  #endif
  E+=trainLight(vP,N);
  float sv=skyVis(clamp(vB0,0.,1.)); vec3 R=reflect(-V,N);
  vec3 F0=mix(vec3(.04),alb,uMetal); float nv=max(dot(N,V),0.);
  vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*fres(nv);
  vec3 env=skyRough(R,rough)*smoothstep(-.35-rough*.4,.12,R.y)*smoothstep(0.,.55,sv+.05)+(E-sv*.0)*.35*rough;
  #ifdef MATTE
    vec3 c=alb*E;
  #else
    vec3 c=alb*(1.-uMetal*.85)*E+env*F*mix(1.,.55,rough);
  #endif
  #ifdef SIGN
    c+=alb*em*uGlow[eg];
  #endif
  gl_FragColor=vec4(haze(c,dist),dist);
}`;

interface Def { map?: string; avg?: number; scale?: number; bump?: number; rough: number; roughMap?: [number, number]; metal?: number; grime?: number; detail?: number; formwork?: boolean; sway?: boolean; turn?: boolean; sign?: boolean; matte?: boolean; turf?: boolean; ribs?: boolean; tiles?: boolean; double?: boolean }
const DEFS: Partial<Record<MatKey, Def>> = {
  steel: { map: 'floor', avg: 0x565654, scale: 0.45, bump: 0.25, rough: 0.48, roughMap: [0, 0.25], metal: 0.1, grime: 0.3, detail: 0.4 },
  conc: { map: 'wall', avg: 0x8d8570, scale: 0.4, bump: 0.8, rough: 0.8, roughMap: [0, 0.3], grime: 0.6, detail: 0.8, formwork: true },
  floor: { map: 'floor', avg: 0x565654, scale: 0.5, bump: 0.5, rough: 0.6, roughMap: [0, 0.3], grime: 0.4, detail: 0.8 },
  panel: { map: 'floor', avg: 0x565654, scale: 0.6, bump: 0.12, rough: 0.46, roughMap: [0, 0.2], grime: 0.4, detail: 0.25, ribs: true },
  tile: { map: 'floor', avg: 0x565654, scale: 0.5, bump: 0.15, rough: 0.35, roughMap: [0, 0.2], grime: 0.1, detail: 0.35, tiles: true },
  paint: { map: 'floor', avg: 0x565654, scale: 0.6, bump: 0.12, rough: 0.42, roughMap: [0, 0.2], grime: 0.14, detail: 0.15 },
  metal: { rough: 0.42, metal: 0.45, grime: 0.3 },
  inox: { map: 'floor', avg: 0x565654, scale: 0.8, bump: 0.08, rough: 0.28, roughMap: [0, 0.2], metal: 0.85, grime: 0.1, detail: 0.15 },
  wood: { map: 'planks', avg: 0x50433b, scale: 0.55, bump: 0.9, rough: 0.62, turn: true, roughMap: [0, 0.4], grime: 0.2, detail: 0.9 },
  rock: { map: 'floor', avg: 0x565654, scale: 0.7, bump: 1.2, rough: 0.55, roughMap: [0, 0.3], grime: 0.5, detail: 1 },
  bark: { map: 'bark', avg: 0x42362a, scale: 0.8, bump: 1.4, rough: 0.8, roughMap: [0, 0.3], grime: 0.2, detail: 1 },
  leaf: { rough: 1, grime: 0.2, double: true, sway: true, matte: true },
  cloth: { map: 'floor', avg: 0x565654, scale: 1.4, bump: 0.15, rough: 0.95, grime: 0.25, detail: 0.2, matte: true },
  turf: { rough: 1, matte: true, turf: true },
  sign: { rough: 0.4, grime: 0.06, sign: true },
};
const cache = new Map<string, THREE.Texture>();
const load = (f: string, srgb: boolean) => { let t = cache.get(f); if (!t) cache.set(f, (t = tex(f, srgb))); return t; };

let signTex: THREE.Texture | null = null;
/** 간판 그림은 글꼴을 읽은 뒤에 만들어지므로 재질보다 먼저 넣어 준다 */
export const setSignTexture = (t: THREE.Texture) => { signTex = t; };

export function solidMaterial(k: MatKey): THREE.ShaderMaterial {
  const d = DEFS[k]!, u: Record<string, THREE.IUniform> = {
    ...U, uScale: { value: d.scale ?? 1 }, uBump: { value: d.bump ?? 0 }, uRough: { value: d.rough }, uMetal: { value: d.metal ?? 0 }, uGrime: { value: d.grime ?? 0 }, uDetail: { value: d.detail ?? 0 },
    uRoughMap: { value: new THREE.Vector2(...(d.roughMap ?? [0, 0])) }, uAvg: { value: new THREE.Vector3(...new THREE.Color(d.avg ?? 0xffffff).toArray()) }, tD: { value: null }, tN: { value: null }, tR: { value: null },
  };
  const defines: Record<string, number> = {};
  if (d.map) { defines.MAPPED = 1; u.tD.value = load(d.map + '_d', true); u.tN.value = load(d.map + '_n', false); u.tR.value = load(d.map + '_r', false); }
  if (d.formwork) defines.FORMWORK = 1;
  if (d.turn) defines.TURN = 1;
  if (d.tiles) defines.TILES = 1;
  if (d.ribs) defines.RIBS = 1;
  if (d.matte) defines.MATTE = 1;
  if (d.turf) defines.TURF = 1;
  if (d.sway) defines.SWAY = 1;
  if (d.sign) { defines.SIGN = 1; u.tD.value = signTex; }
  return new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT, fragmentShader: FRAG, side: d.double ? THREE.DoubleSide : THREE.FrontSide, name: k });
}

/** 발광체. uv.x=묶음, uv.y=세기 */
export const glowMaterial = () => new THREE.ShaderMaterial({
  uniforms: { ...U }, name: 'glow',
  vertexShader: `${SITE_VERT} attribute vec3 aCol; varying vec3 vP; centroid varying vec3 vC; centroid varying vec2 vG; void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
    vec4 w=m*vec4(position,1.); vC=aCol; vP=(uSiteInv*w).xyz; vG=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${COMMON} varying vec3 vP; centroid varying vec3 vC; centroid varying vec2 vG; void main(){ float d=length(uCam-vP); int g=int(vG.x+.5); vec3 c=clamp(vC,0.,1.)*(clamp(vG.y,0.,16.)*uGlow[g]+.03); gl_FragColor=vec4(haze(c,d*.6),d); }`,
});
/** 유리: 하늘과 주변을 약하게 비추고 안쪽이 보인다 */
export const glassMaterial = () => new THREE.ShaderMaterial({
  uniforms: { ...U }, name: 'glass', transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `${SITE_VERT} varying vec3 vP, vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; vN=mat3(uSiteInv)*mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${COMMON} varying vec3 vP, vN; void main(){ vec3 V=normalize(uCam-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float F=.05+.95*fres(dot(N,V));
    float drops=smoothstep(.69,.74,texture2D(uCloudTex,vec2(vP.x+vP.z,vP.y)*1.7).a)*.04;
    gl_FragColor=vec4(skyRough(R,.05)*F*.7+drops*uBase[3]*.4, clamp(F*.8+.05+drops,0.,1.)); }`,
});
