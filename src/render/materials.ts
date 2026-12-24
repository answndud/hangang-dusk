/** 구운 빛을 쓰는 고체 재질 하나로 콘크리트, 강철, 나무 등을 모두 그린다. */
import * as THREE from 'three';
import { COMMON, SITE_VERT } from './glsl';
import { ROOM, ROOM_GLSL } from './room';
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
const FRAG = /* glsl */ `${COMMON}${ROOM_GLSL}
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
  #ifdef BODY
    // 점원: uv.x는 머리카락, uv.y는 살. 나머지는 천이다. 머리카락의 가장자리는 가닥 무늬로 갈라 살 위에 흩어지게 한다
    float hairy=clamp(vUv2.x,0.,1.), fleshy=clamp(vUv2.y,0.,1.), hq=vP.x*.8+vP.z*.6, near1=smoothstep(4.5,1.2,dist);
    { float a=texture2D(uCloudTex,vec2(hq*9.,vP.y*1.1)).a, b=texture2D(uCloudTex,vec2((vP.z-vP.x)*17.+.4,vP.y*2.3)).a, st=a*.55+b*.45; hairy=smoothstep(.5-.12/(.3+near1),.5+.12/(.3+near1),hairy+(st-.5)*1.5*hairy*(1.-hairy)*4.*near1);
      vec3 c1=texture2D(uCloudTex,vec2(hq,vP.y)*3.1).rgb, c2=texture2D(uCloudTex,vec2(vP.z-vP.x,vP.y)*11.).rgb; float fl=(c1.b-.5)*.10+(c2.g-.5)*.05*near1; vec3 hairC=vec3(.021,.0165,.0145)*(.55+st*.9);
      vec3 skinC=alb*(1.+vec3(-.2,1.,.9)*fl); float w1=texture2D(uCloudTex,vec2(hq*31.,vP.y*7.)).a, w2=texture2D(uCloudTex,vec2(hq*7.,vP.y*33.)).a; vec3 clothC=alb*(1.+((w1+w2-1.)*.16*near1+(c1.r-.5)*.08));
      alb=mix(mix(clothC,skinC,fleshy),hairC*clamp(dot(vC,vec3(.33))*9.,.25,1.),hairy); rough=mix(mix(.9,.56,fleshy),.46,hairy); }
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
  #ifndef BODY
  alb *= 1.-uGrime*(streak*.42+smoothstep(.42,.70,g1.b)*.15+smoothstep(.45,.70,g3.b)*.12);
  float wet = clamp(N0.y,0.,1.)*.8 + streak*uGrime*.4; alb*=1.-wet*.35; 
  #ifdef TURN
    rough=mix(rough,.42,wet); alb*=1.-wet*.25;
  #else
    rough=mix(rough,.18,wet*.7);
  #endif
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
  // 매장 안: 하늘 대신 매장이 비친다
  if(uShop>.002&&uLite<.5){ vec3 q=inStore(vP); if(within(q)){ vec3 rl=dirIn(R); env=mix(env,roomRef(q,rl+step(abs(rl),vec3(1e-4))*1e-4,R,clamp(1.5+rough*6.5,0.,6.))*(1.-rough*.55)+E*.12*rough,uShop); } }
  #ifdef MATTE
    vec3 c=alb*E;
  #elif defined(BODY)
    vec3 c=alb*E+min(env,E*1.6+.02)*(.03+.5*fres(nv)*(1.-rough))*mix(fleshy*.75,1.1,hairy)+E*alb*pow(1.-nv,3.)*.22*(1.-fleshy)*(1.-hairy);
  #else
    vec3 c=alb*(1.-uMetal*.85)*E+env*F*mix(1.,.55,rough);
  #endif
  #ifdef SIGN
    c+=alb*em*uGlow[eg];
  #endif
  gl_FragColor=vec4(haze(c,dist),dist);
}`;

interface Def {
  map?: string;
  avg?: number;
  scale?: number;
  bump?: number;
  rough: number;
  roughMap?: [number, number];
  metal?: number;
  grime?: number;
  detail?: number;
  formwork?: boolean;
  sway?: boolean;
  turn?: boolean;
  sign?: boolean;
  matte?: boolean;
  turf?: boolean;
  ribs?: boolean;
  tiles?: boolean;
  body?: boolean;
  double?: boolean;
}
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
  body: { rough: 0.8, body: true },
  turf: { rough: 1, matte: true, turf: true },
  sign: { rough: 0.4, grime: 0.06, sign: true },
  goods: { rough: 0.3, sign: true },
};

let signTex: THREE.Texture | null = null,
  goodsTex: THREE.Texture | null = null;
/** 간판 그림은 글꼴을 읽은 뒤에 만들어지므로 재질보다 먼저 넣어 준다 */
export const setSignTexture = (t: THREE.Texture, goods: THREE.Texture) => {
  signTex = t;
  goodsTex = goods;
};

export function solidMaterial(k: MatKey): THREE.ShaderMaterial {
  const d = DEFS[k]!,
    u: Record<string, THREE.IUniform> = {
      ...U,
      ...ROOM,
      uScale: { value: d.scale ?? 1 },
      uBump: { value: d.bump ?? 0 },
      uRough: { value: d.rough },
      uMetal: { value: d.metal ?? 0 },
      uGrime: { value: d.grime ?? 0 },
      uDetail: { value: d.detail ?? 0 },
      uRoughMap: { value: new THREE.Vector2(...(d.roughMap ?? [0, 0])) },
      uAvg: { value: new THREE.Vector3(...new THREE.Color(d.avg ?? 0xffffff).toArray()) },
      tD: { value: null },
      tN: { value: null },
      tR: { value: null },
    };
  const defines: Record<string, number> = {};
  if (d.map) {
    defines.MAPPED = 1;
    u.tD.value = tex(d.map + '_d', true);
    u.tN.value = tex(d.map + '_n');
    u.tR.value = tex(d.map + '_r');
  }
  if (d.formwork) defines.FORMWORK = 1;
  if (d.turn) defines.TURN = 1;
  if (d.tiles) defines.TILES = 1;
  if (d.ribs) defines.RIBS = 1;
  if (d.matte) defines.MATTE = 1;
  if (d.body) defines.BODY = 1;
  if (d.turf) defines.TURF = 1;
  if (d.sway) defines.SWAY = 1;
  if (d.sign) {
    defines.SIGN = 1;
    u.tD.value = k === 'goods' ? goodsTex : signTex;
  }
  return new THREE.ShaderMaterial({
    uniforms: u,
    defines,
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: d.double ? THREE.DoubleSide : THREE.FrontSide,
    name: k,
  });
}

/** 발광체. uv.x=묶음, uv.y=세기 */
export const glowMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { ...U },
    name: 'glow',
    vertexShader: `${SITE_VERT} attribute vec3 aCol; varying vec3 vP; centroid varying vec3 vC; centroid varying vec2 vG; void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
    vec4 w=m*vec4(position,1.); vC=aCol; vP=(uSiteInv*w).xyz; vG=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON} varying vec3 vP; centroid varying vec3 vC; centroid varying vec2 vG; void main(){ float d=length(uCam-vP); int g=int(vG.x+.5); vec3 c=clamp(vC,0.,1.)*(clamp(vG.y,0.,16.)*uGlow[g]+.03); gl_FragColor=vec4(haze(c,d*.6),d); }`,
  });
/**
 * 유리. 바깥쪽에서 보면 하늘이, 매장 안쪽에서 보면 매장이 옅게 비친다.
 * 빗방울은 비를 맞은 바깥 유리에만, 가까이서만 하나씩 보인다. 방울 속에는 바깥이 거꾸로 맺혀 위가 어둡고 아래가 밝다.
 */
export const glassMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { ...U, ...ROOM },
    name: 'glass',
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    vertexShader: `${SITE_VERT} varying vec3 vP, vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; vN=mat3(uSiteInv)*mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}${ROOM_GLSL} varying vec3 vP, vN;
    /** 방울 하나: xy는 방울 안의 자리, z는 덮은 정도 */
    vec3 bead(vec2 p, float cell, float size, float keep, float px){ vec2 id=floor(p/cell), h=hash22(id+3.1), k=hash22(id*1.7+9.); float r=size*(.35+.65*h.x*h.x); vec2 c=(id+.5+(k-.5)*(1.-2.2*size/cell))*cell, d=(p-c)*vec2(1.,.86+.1*k.y)/r; return vec3(d,step(h.y,keep)*clamp((1.-length(d))*r/px+.5,0.,1.)); }
    void main(){ vec3 to=uCam-vP; float dist=length(to); vec3 V=to/dist, N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float F=.05+.95*fres(dot(N,V));
    vec3 q=inStore(vP), nl=dirIn(N); bool shop=vP.y<3.&&within(q+nl*.12), skin=vP.y<3.&&(abs(q.z-RM1.z)<.12||q.x<RM0.x+.1); // skin: 바깥 공기와 닿는 유리
    vec3 ref=skyRough(R,.05)*.7; float a=F*.8+.05;
    if(shop&&uShop>.002&&uLite<.5){ vec3 rl=dirIn(R); ref=mix(ref,roomRef(q+nl*.03,rl+step(abs(rl),vec3(1e-4))*1e-4,R,1.)*.62,uShop); a=mix(a,F*.7+.02,uShop); }
    vec3 col=ref*F; float px=max(length(fwidth(vP)),1e-5), close=clamp(.0022/px-.35,0.,1.);
    float far=smoothstep(.69,.74,texture2D(uCloudTex,vec2(vP.x+vP.z,vP.y)*1.7).a)*.04*(1.-close)*(skin&&uShop>.5?0.:1.); col+=far*uBase[3]*.4; a+=far;
    if(skin&&close>0.&&uLite<.5){ vec2 p=vec2(q.x<RM0.x+.1?q.z:q.x,vP.y); float open=q.x<RM0.x+.1?1.:smoothstep(1.9,.5,vP.y)*.55; // 정면은 차양이 가려 아래쪽에만 튄다
      float wetness=open*smoothstep(.34,.62,texture2D(uCloudTex,p*.23).b*.6+texture2D(uCloudTex,p*.9).a*.4+.06);
      vec3 b=bead(p,.023,.0056,.30*wetness,px), s=bead(p+7.3,.0095,.0018,.30*wetness,px); if(s.z>b.z) b=s;
      float m=b.z*close; if(m>.002){ float up=b.y*.5+.5, rim=smoothstep(.62,1.,length(b.xy)); vec3 sky=skyRough(normalize(vec3(-V.x,.18+.3*(1.-up),-V.z)),.1), low=uHaze*.10+uBase[3]*(shop?.010:.05); // 거꾸로 맺힌 바깥
        vec3 inb=mix(sky*.85,low,smoothstep(.28,.72,up))*(1.-.55*rim)+uBase[3]*.045*smoothstep(.34,.12,length(b.xy-vec2(-.3,.42))); float o=m*.62; col=mix(col,inb*o+col*(1.-o),1.); a=a+(1.-a)*o; } }
    gl_FragColor=vec4(col,clamp(a,0.,1.)); }`,
  });
