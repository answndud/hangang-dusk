/** 비에 젖은 광장 바닥. 블록 포장, 아스팔트 자전거도로, 콘크리트 띠, 물웅덩이를 한 재질로 그린다. */
import * as THREE from 'three';
import { SHORE, SITE_ROT } from '../world/layout';
import { GROUND_MAPS, mapSize } from '../world/static';
import { tileFbm } from '../core/rng';
import { COMMON, SITE_VERT } from './glsl';
import { MIRROR_GLSL, type Mirror } from './mirror';
import { tex } from './textures';
import { U } from './uniforms';

const [G0, G1] = GROUND_MAPS;
/** 대표 구도에 맞춰 놓은 물웅덩이: x, z, 긴 반지름, 짧은 반지름, 각도, 깊이 */
const POOLS: [number, number, number, number, number, number][] = [
  [-6.9, 5.8, 3.9, 2.0, -0.87, 1.0], [-2.6, 7.6, 1.5, 0.7, -1.2, 0.72], [-8.2, 1.2, 1.5, 0.6, -0.5, 0.72], [-4.0, 1.9, 0.9, 0.45, -0.9, 0.7], [-3.9, 5.0, 0.8, 0.35, -0.6, 0.66],
  [-13.8, 4.6, 2.4, 0.8, -0.5, 0.76], [-13.6, 10.6, 2.0, 0.7, -0.3, 0.72], [-20.5, 6.4, 2.6, 0.9, -0.4, 0.82], [-27.5, 8.4, 2.6, 1.0, -0.2, 0.82], [-18.5, 12.2, 3.2, 0.5, 0.02, 0.7], [-31.5, 5.2, 1.8, 0.8, -0.3, 0.74], [-7.0, 12.9, 4.2, 0.42, 0.0, 0.75],
  [-24.0, 1.2, 2.4, 0.9, -0.4, 0.68], [-33.0, 12.9, 3.4, 0.4, 0.0, 0.7], [-3.0, -4.5, 2.2, 1.1, 0.9, 0.7], [-15, -6, 3, 1.3, 0.2, 0.7], [6, 3, 2.6, 1.2, 1.1, 0.7],
];
function poolTexture(): THREE.DataTexture {
  const w = 1480, h = 640, d = new Uint8Array(w * h), n1 = tileFbm(512, 6, 5, 77), n2 = tileFbm(512, 20, 4, 78), at = (n: Float32Array, u: number, v: number) => n[(Math.floor(v * 512) & 511) * 512 + (Math.floor(u * 512) & 511)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = G0.x0 + ((i + 0.5) / w) * (G0.x1 - G0.x0), z = G0.z0 + ((j + 0.5) / h) * (G0.z1 - G0.z0);
    const a = at(n1, x / 37, z / 37) - 0.5, b = at(n2, x / 23, z / 23) - 0.5; let v = 0.30 + a * 0.75 + b * 0.35;
    for (const [px, pz, ra, rb, r, dep] of POOLS) { const dx = x - px, dz = z - pz, u = (dx * Math.cos(r) - dz * Math.sin(r)) / ra, t = (dx * Math.sin(r) + dz * Math.cos(r)) / rb, q = Math.hypot(u, t); if (q < 2.2) v = Math.max(v, dep * (1.05 - q * 0.62) + a * 0.95 + b * 0.75); }
    if (z > SHORE.bikeZ0 && z < SHORE.bikeZ1) v -= 0.1;
    d[j * w + i] = Math.max(0, Math.min(255, v * 255));
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** 구운 바닥 빛 8채널 → RGBA 두 장 */
export function lightMaps(raw: Uint8Array, i: number): [THREE.DataTexture, THREE.DataTexture] {
  const [w, h] = mapSize(GROUND_MAPS[i]);
  return [0, 4].map((o) => { const d = new Uint8Array(w * h * 4); for (let k = 0; k < w * h; k++) for (let c = 0; c < 4; c++) d[k * 4 + c] = raw[k * 8 + o + c]; const t = new THREE.DataTexture(d, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }) as [THREE.DataTexture, THREE.DataTexture];
}
const v4 = (m: (typeof GROUND_MAPS)[number]) => `vec4(${[m.x0, m.z0, m.x1 - m.x0, m.z1 - m.z0].map((v) => v.toFixed(3)).join(',')})`;

export function createGround(mirror: Mirror, maps: THREE.DataTexture[][], taps: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(900, 620).rotateX(-Math.PI / 2).translate(-150, 0, SHORE.edgeZ - 310);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: 'ground', defines: { TAPS: taps },
    uniforms: { ...U, ...mirror.uniforms, uSite: { value: new THREE.Matrix4().makeRotationY(SITE_ROT) }, tPool: { value: poolTexture() }, tA0: { value: maps[0][0] }, tA1: { value: maps[0][1] }, tB0: { value: maps[1][0] }, tB1: { value: maps[1][1] },
      tFd: { value: tex('floor_d', true) }, tFn: { value: tex('floor_n') }, tAd: { value: tex('asphalt_d', true) }, tAn: { value: tex('asphalt_n') } },
    vertexShader: `${SITE_VERT} varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}${MIRROR_GLSL}
    varying vec3 vP; uniform sampler2D tPool, tA0, tA1, tB0, tB1, tFd, tFn, tAd, tAn;
    float aaLine(float d, float w, float fw){ return clamp((w-d)/fw+.5,0.,1.); }
    void main(){
      vec3 V=uCam-vP; float ds=length(V); V/=ds; vec2 p=vP.xz; vec2 fw2=fwidth(p); float px=max(fw2.x,fw2.y)+1e-5;
      vec4 n1=texture2D(uCloudTex,p*.031), n2=texture2D(uCloudTex,p*.21+.3), n3=texture2D(uCloudTex,p*1.7);
      vec2 r0=vec2(${G0.x0.toFixed(1)},${G0.z0.toFixed(1)}), rs=vec2(${(G0.x1 - G0.x0).toFixed(1)},${(G0.z1 - G0.z0).toFixed(1)}); vec2 pu=(p-r0)/rs; bool in0=all(greaterThan(pu,vec2(0.)))&&all(lessThan(pu,vec2(1.)));
      float pool = in0 ? texture2D(tPool,pu).r : .3+(n1.b-.5)*.8;
      vec3 alb; vec2 slope=vec2(0.); float micro, low=0., film; // low: 주변보다 낮은 정도
      float near=smoothstep(45.,6.,ds);
      if(p.y>${f1(SHORE.bikeZ0)} && p.y<${f1(SHORE.bikeZ1)}){
        // 자전거도로: 아스팔트
        vec2 uv=p*.42; vec3 t=texture2D(tAd,uv).rgb/.1; alb=vec3(.050,.049,.054)*mix(vec3(1.),t,.8)*(.8+.4*n1.g); vec2 nn=texture2D(tAn,uv).xy*2.-1.; slope=nn*.35*near; micro=.13; film=.55+.25*n2.b;
        float dz=p.y-${f1((SHORE.bikeZ0 + SHORE.bikeZ1) / 2)}, worn=smoothstep(.30,.52,n3.a*.6+n2.g*.4+.06);
        float edge=max(aaLine(abs(p.y-${f1(SHORE.bikeZ0 + 0.18)}),.05,px),aaLine(abs(p.y-${f1(SHORE.bikeZ1 - 0.18)}),.05,px)), mid=aaLine(abs(dz),.05,px)*step(fract(p.x/5.),.62);
        alb=mix(alb,vec3(.42,.42,.40),edge*worn*.85); alb=mix(alb,vec3(.42,.25,.05),mid*worn*.85);
      } else if(p.y>=${f1(SHORE.bikeZ1)}){
        // 난간 쪽 콘크리트 띠
        vec2 uv=p*.5; alb=vec3(.105,.100,.096)*mix(vec3(1.),texture2D(tFd,uv).rgb/.095,.9)*(.75+.5*n1.g); slope=(texture2D(tFn,uv).xy*2.-1.)*.4*near; micro=.10; film=.6;
        float j=aaLine(abs(fract(p.x/3.)-.5)*3.,.0,px+.02); alb*=1.-.4*aaLine((.5-abs(fract(p.x/3.)-.5))*3.,.01,px);
      } else {
        // 블록 포장: 20x10cm, 한 줄씩 어긋나게. 구역마다 붉은 갈색과 회색이 바뀐다.
        vec2 zone=floor(p/vec2(4.8,4.8)); float band=step(fract(p.x/9.6),.0834); float red=step(.44,hash12(zone+3.)); red=mix(red,0.,band);
        vec2 q=p/vec2(.2,.1); float row=floor(q.y); q.x+=.5*mod(row,2.); vec2 id=floor(q), fq=fract(q); vec2 h=hash22(id+.5); float h3=hash12(id*1.7+9.);
        vec2 e=min(fq,1.-fq)*vec2(.2,.1); float d=min(e.x,e.y), jn=aaLine(d,.0028+.0014*n2.a,px)*clamp(.006/px+.25,0.,1.); float fine=clamp(.012/px,0.,1.); float bevel=(1.-smoothstep(.003,.009,d))*fine*fine; // 멀어지면 블록 하나하나의 높낮이를 지운다
        vec3 cr=mix(vec3(.118,.058,.046),vec3(.150,.082,.062),h.x), cg=mix(vec3(.088,.085,.086),vec3(.135,.128,.124),h.x); if(h3>.93) red=1.-red;
        alb=mix(cg,cr,red)*(.72+.5*h.y*h.y+.12*h3); vec3 t=texture2D(tFd,p*1.1+h*.7).rgb/.095; alb*=mix(vec3(1.),t,.85)*(.72+.56*n1.g);
        float sunk=smoothstep(.62,.72,n2.g+(h.x-.5)*.08); low=sunk*.10+((h.y-.5)*.035+jn*.10)*fine;
        vec2 dir=step(e.yx,e.xy).yx*sign(.5-fq)*vec2(1.); vec2 bs=(e.x<e.y?vec2(sign(.5-fq.x),0.):vec2(0.,sign(.5-fq.y)));
        slope=((h-.5)*.030*fine+bs*bevel*.35+(texture2D(tFn,p*1.1+h*.7).xy*2.-1.)*.28)*near; micro=.105+.05*h3; film=.30+.75*smoothstep(.35,.66,n2.b*.5+n1.r*.5)+.14*(h3-.5);
        vec3 moss=vec3(.030,.040,.018); alb=mix(alb,mix(vec3(.030,.027,.026),moss,smoothstep(.45,.6,n2.r)),jn*.9);
      }
      // 물 높이: 천천히 변하는 웅덩이 지도 + 가장자리를 흩트리는 잔 얼룩 + 꺼진 블록
      float lvl=pool+low+(n3.r-.5)*.07+(n2.a-.5)*.06, water=smoothstep(.545-px*.35,.575+px*.35,lvl), damp=smoothstep(.30,.56,lvl);
      alb*=mix(.78,.42,damp); film=clamp(film+damp*.55,0.,1.);
      vec4 a0,a1; vec2 u1=(p-${v4(G1)}.xy)/${v4(G1)}.zw; vec2 u0=(p-${v4(G0)}.xy)/${v4(G0)}.zw;
      a0=texture2D(tA0,u0); a1=texture2D(tA1,u0);
      float in1=smoothstep(0.,.04,min(min(u1.x,1.-u1.x),min(u1.y,1.-u1.y))); if(in1>0.){ a0=mix(a0,texture2D(tB0,u1),in1); a1=mix(a1,texture2D(tB1,u1),in1); }
      vec3 E=irradiance(a0,a1); vec3 Ng=normalize(vec3(-slope.x,1.,-slope.y)); E*=clamp(1.+dot(Ng.xz,vec2(-.5,.4)),.6,1.4);
      vec3 col=alb*E;
      float j=ign(gl_FragCoord.xy);
      // 젖은 표면: 눈높이의 얇은 각도에서 길게 번진 반사
      vec2 s=slope*(1.-water); float sig=mix(micro,.0013,water);
      vec2 rip=(n3.rg-.5)*.0035*water; 
      vec3 refl=mirrorBlur(vP,V,s*.55+rip,sig,ds,j);
      float nv=max(dot(normalize(vec3(-s.x*.5,1.,-s.y*.5)),V),0.), nr=sqrt(nv*nv+sig*sig*1.2), F=.02+.98*fres(nr);
      float amt=mix(film*film*.42,1.,water); col=mix(col*(1.-F*amt),col*.55*(1.-F),water)+refl*F*amt;
      gl_FragColor=vec4(haze(col,ds),ds);
    }`,
  }));
  m.name = 'ground';
  return m;
}
function f1(n: number) { return n.toFixed(3); }
