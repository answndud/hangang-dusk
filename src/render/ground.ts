/** 비에 젖은 광장 바닥. 블록 포장, 아스팔트 자전거도로, 콘크리트 띠, 물웅덩이를 한 재질로 그린다. */
import * as THREE from 'three';
import { SHORE, SITE_ROT } from '../world/layout';
import { GROUND_MAPS, mapSize } from '../world/static';
import { COURT, RUBBER, zoneMap } from '../world/zones';
import { tileFbm } from '../core/rng';
import { COMMON, SITE_VERT } from './glsl';
import { MIRROR_GLSL, type Mirror } from './mirror';
import { split } from './planes';
import { bikeMark } from './signArt';
import { tex } from './textures';
import { U } from './uniforms';

const [G0, G1] = GROUND_MAPS;
/** 대표 구도에 맞춰 놓은 물웅덩이: x, z, 긴 반지름, 짧은 반지름, 각도, 깊이 */
const POOLS: [number, number, number, number, number, number][] = [
  [-6.9, 5.8, 3.9, 2.0, -0.87, 1.0],
  [-2.6, 7.6, 1.5, 0.7, -1.2, 0.72],
  [-8.2, 1.2, 1.5, 0.6, -0.5, 0.72],
  [-4.0, 1.9, 0.9, 0.45, -0.9, 0.7],
  [-3.9, 5.0, 0.8, 0.35, -0.6, 0.66],
  [-13.8, 4.6, 2.4, 0.8, -0.5, 0.76],
  [-13.6, 10.6, 2.0, 0.7, -0.3, 0.72],
  [-20.5, 6.4, 2.6, 0.9, -0.4, 0.82],
  [-27.5, 8.4, 2.6, 1.0, -0.2, 0.82],
  [-18.5, 12.2, 3.2, 0.5, 0.02, 0.7],
  [-31.5, 5.2, 1.8, 0.8, -0.3, 0.74],
  [-7.0, 12.9, 4.2, 0.42, 0.0, 0.75],
  [-10.6, 3.4, 1.7, 0.5, -0.7, 0.7],
  [-5.4, 8.9, 1.2, 0.45, -1.0, 0.7],
  [-9.6, 9.1, 1.0, 0.5, 0.2, 0.68],
  [-2.9, 3.4, 0.55, 0.28, -0.4, 0.7],
  [-5.6, 3.3, 0.7, 0.22, -1.1, 0.68],
  [-16.6, 8.7, 1.9, 0.5, -0.2, 0.7],
  [-22.5, 10.4, 1.4, 0.6, 0.4, 0.72],
  [-17.5, 3.0, 1.6, 0.7, 0.9, 0.7],
  [-24.0, 1.2, 2.4, 0.9, -0.4, 0.68],
  [-33.0, 12.9, 3.4, 0.4, 0.0, 0.7],
  [-3.0, -4.5, 2.2, 1.1, 0.9, 0.7],
  [-15, -6, 3, 1.3, 0.2, 0.7],
  [6, 3, 2.6, 1.2, 1.1, 0.7],
  [-40.2, -2.6, 1.9, 0.7, -0.5, 0.8],
  [-43.0, -8.9, 1.5, 0.6, 0.9, 0.78],
  [-38.6, -8.6, 1.3, 0.5, -0.2, 0.76],
  [-35.6, -7.2, 1.7, 0.6, 0.6, 0.78],
  [-36.4, -2.6, 1.1, 0.5, 0.1, 0.74], // 먹거리 자리
  [-18.3, -17.2, 1.5, 0.5, 0.95, 0.8],
  [-21.6, -24.6, 1.3, 0.45, 1.2, 0.8],
  [-23.6, -31.2, 1.6, 0.6, 1.4, 0.84],
  [-16.2, -12.4, 1.0, 0.36, 1.1, 0.74],
  [15.2, -5.3, 1.3, 0.5, -0.35, 0.82],
  [20.4, -6.9, 0.9, 0.4, 0.3, 0.78], // 나들목 가는 길, 달 마당
];
function poolTexture(): THREE.DataTexture {
  const w = 1480,
    h = 640,
    d = new Uint8Array(w * h),
    n1 = tileFbm(512, 6, 5, 77),
    n2 = tileFbm(512, 20, 4, 78),
    at = (n: Float32Array, u: number, v: number) => n[(Math.floor(v * 512) & 511) * 512 + (Math.floor(u * 512) & 511)];
  // 웅덩이마다 제 둘레의 칸만 본다. 모든 칸에서 모든 웅덩이를 보면 여는 데 몇 초가 더 걸린다
  const X = (i: number) => G0.x0 + ((i + 0.5) / w) * (G0.x1 - G0.x0),
    Z = (j: number) => G0.z0 + ((j + 0.5) / h) * (G0.z1 - G0.z0);
  const big = (x: number, z: number) => at(n1, x / 37, z / 37) - 0.5,
    small = (x: number, z: number) => at(n2, x / 23, z / 23) - 0.5,
    v = new Float64Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = 0.3 + big(X(i), Z(j)) * 0.75 + small(X(i), Z(j)) * 0.35;
  const range = (c: number, r: number, a: number, b: number, n: number) => [
    Math.max(0, Math.floor(((c - r - a) / (b - a)) * n) - 1),
    Math.min(n - 1, Math.ceil(((c + r - a) / (b - a)) * n) + 1),
  ];
  for (const [px, pz, ra, rb, r, dep] of POOLS) {
    const c = Math.cos(r),
      s = Math.sin(r),
      reach = 2.2 * Math.max(ra, rb),
      [i0, i1] = range(px, reach, G0.x0, G0.x1, w),
      [j0, j1] = range(pz, reach, G0.z0, G0.z1, h);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = X(i),
          z = Z(j),
          dx = x - px,
          dz = z - pz,
          q = Math.hypot((dx * c - dz * s) / ra, (dx * s + dz * c) / rb),
          k = j * w + i;
        if (q < 2.2) v[k] = Math.max(v[k], dep * (1.05 - q * 0.62) + big(x, z) * 0.95 + small(x, z) * 0.75);
      }
  }
  for (let j = 0; j < h; j++) {
    const bike = Z(j) > SHORE.bikeZ0 && Z(j) < SHORE.bikeZ1 ? 0.1 : 0;
    for (let i = 0; i < w; i++) d[j * w + i] = Math.max(0, Math.min(255, (v[j * w + i] - bike) * 255));
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
/** 바닥 구역까지의 거리 지도 */
export function zoneTexture(): THREE.DataTexture {
  const { data, w, h } = zoneMap(),
    t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, w, h);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** 갈래별로 모은 바닥 빛 → RGBA 두 장 */
export function lightMaps(raw: Uint8Array, i: number): [THREE.DataTexture, THREE.DataTexture] {
  const [w, h] = mapSize(GROUND_MAPS[i]);
  return split(raw).map((d) => {
    const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, w, h);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }) as [THREE.DataTexture, THREE.DataTexture];
}
const v4 = (m: (typeof GROUND_MAPS)[number]) => `vec4(${[m.x0, m.z0, m.x1 - m.x0, m.z1 - m.z0].map((v) => v.toFixed(3)).join(',')})`;

export function createGround(mirror: Mirror, maps: THREE.DataTexture[][], zone: THREE.Texture, taps: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(900, 620).rotateX(-Math.PI / 2).translate(-150, 0, SHORE.edgeZ - 310);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'ground',
      defines: { TAPS: taps },
      uniforms: {
        ...U,
        ...mirror.uniforms,
        uSite: { value: new THREE.Matrix4().makeRotationY(SITE_ROT) },
        tPool: { value: poolTexture() },
        tZone: { value: zone },
        tA0: { value: maps[0][0] },
        tA1: { value: maps[0][1] },
        tB0: { value: maps[1][0] },
        tB1: { value: maps[1][1] },
        tMark: { value: bikeMark() },
        tFd: { value: tex('floor_d', true) },
        tFn: { value: tex('floor_n') },
        tAd: { value: tex('asphalt_d', true) },
        tAn: { value: tex('asphalt_n') },
      },
      vertexShader: `${SITE_VERT} varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON}${MIRROR_GLSL}
    varying vec3 vP; uniform sampler2D tPool, tZone, tMark, tA0, tA1, tB0, tB1, tFd, tFn, tAd, tAn;
    float aaLine(float d, float w, float fw){ return clamp((w-d)/fw+.5,0.,1.); }
    /** 반코트의 흰 줄과 색. q는 엔드라인 한가운데가 원점이고 +y가 하프라인 쪽 */
    float courtLines(vec2 q, float px, out float key){
      float X=abs(q.x), w=.028; vec2 rim=vec2(0.,1.575); float r=length(q-rim), l=0.; key=step(X,2.45)*step(0.,q.y)*step(q.y,5.8);
      bool inn=X<7.05&&q.y>-.05&&q.y<${f1(COURT.d + 0.05)}; if(!inn) return 0.;
      l=max(aaLine(abs(X-7.),w,px),max(aaLine(abs(q.y),w,px),aaLine(abs(q.y-${f1(COURT.d)}),w,px)));
      l=max(l,step(q.y,5.83)*aaLine(abs(X-2.45),w,px)); l=max(l,step(X,2.48)*aaLine(abs(q.y-5.8),w,px)); l=max(l,step(5.8,q.y)*aaLine(abs(length(q-vec2(0.,5.8))-1.8),w,px));
      l=max(l,q.y<2.99?aaLine(abs(X-6.1),w,px):aaLine(abs(r-6.26),w,px)); l=max(l,step(1.575,q.y)*aaLine(abs(r-1.25),w,px)); return l; }
    void main(){
      vec3 V=uCam-vP; float ds=length(V); V/=ds; vec2 p=vP.xz; vec2 fw2=fwidth(p); float px=max(fw2.x,fw2.y)+1e-5;
      vec4 n1=texture2D(uCloudTex,p*.031), n2=texture2D(uCloudTex,p*.21+.3), n3=texture2D(uCloudTex,p*1.7);
      vec2 r0=vec2(${G0.x0.toFixed(1)},${G0.z0.toFixed(1)}), rs=vec2(${(G0.x1 - G0.x0).toFixed(1)},${(G0.z1 - G0.z0).toFixed(1)}); vec2 pu=(p-r0)/rs; bool in0=all(greaterThan(pu,vec2(0.)))&&all(lessThan(pu,vec2(1.)));
      float pool = in0 ? texture2D(tPool,pu).r : .3+(n1.b-.5)*.8;
      vec3 alb; vec2 slope=vec2(0.); float micro, low=0., film; // low: 주변보다 낮은 정도
      float near=smoothstep(45.,6.,ds), fine=clamp(.012/px,0.,1.);
      if(p.y>${f1(SHORE.bikeZ0)} && p.y<${f1(SHORE.bikeZ1)}){
        // 자전거도로: 아스팔트
        vec2 uv=p*.42; vec3 t=texture2D(tAd,uv).rgb/.1; alb=vec3(.050,.049,.054)*mix(vec3(1.),t,.8)*(.8+.4*n1.g); vec2 nn=texture2D(tAn,uv).xy*2.-1.; slope=nn*.35*near; micro=.13; film=.55+.25*n2.b;
        float dz=p.y-${f1((SHORE.bikeZ0 + SHORE.bikeZ1) / 2)}, worn=smoothstep(.30,.52,n3.a*.6+n2.g*.4+.06);
        float edge=max(aaLine(abs(p.y-${f1(SHORE.bikeZ0 + 0.18)}),.05,px),aaLine(abs(p.y-${f1(SHORE.bikeZ1 - 0.18)}),.05,px)), mid=aaLine(abs(dz),.05,px)*step(fract(p.x/5.),.62);
        alb=mix(alb,vec3(.42,.42,.40),edge*worn*.85); alb=mix(alb,vec3(.42,.25,.05),mid*worn*.85);
        // 자전거 표시: 차로마다 18m 간격, 가는 방향으로 선다
        float sd=dz>0.?1.:-1.; vec2 mk=vec2(-(dz-sd*1.05)*sd/1.0+.5, (fract((p.x*sd+4.)/18.)*18.)/2.0); if(mk.x>0.&&mk.x<1.&&mk.y<1.) alb=mix(alb,vec3(.42),texture2D(tMark,mk).r*worn*.9);
      } else if(p.y>=${f1(SHORE.bikeZ1)}){
        // 난간 쪽 콘크리트 띠
        vec2 uv=p*.5; alb=vec3(.105,.100,.096)*mix(vec3(1.),texture2D(tFd,uv).rgb/.095,.9)*(.75+.5*n1.g); slope=(texture2D(tFn,uv).xy*2.-1.)*.4*near; micro=.10; film=.6;
        float j=aaLine(abs(fract(p.x/3.)-.5)*3.,.0,px+.02); alb*=1.-.4*aaLine((.5-abs(fract(p.x/3.)-.5))*3.,.01,px);
      } else {
        // 블록 포장: 20x10cm, 한 줄씩 어긋나게. 구역마다 붉은 갈색과 회색이 바뀐다.
        vec2 zone=floor(p/vec2(4.8,4.8)); float band=step(fract(p.x/9.6),.0834); float red=step(.44,hash12(zone+3.)); red=mix(red,0.,band);
        vec2 q=p/vec2(.2,.1); float row=floor(q.y); q.x+=.5*mod(row,2.); vec2 id=floor(q), fq=fract(q); vec2 h=hash22(id+.5); float h3=hash12(id*1.7+9.);
        vec2 e=min(fq,1.-fq)*vec2(.2,.1); float d=min(e.x,e.y), jn=aaLine(d,.0028+.0014*n2.a,px)*clamp(.006/px+.25,0.,1.); float bevel=(1.-smoothstep(.003,.009,d))*fine*fine; // 멀어지면 블록 하나하나의 높낮이를 지운다
        vec3 cr=mix(vec3(.118,.058,.046),vec3(.150,.082,.062),h.x), cg=mix(vec3(.088,.085,.086),vec3(.135,.128,.124),h.x); if(h3>.93) red=1.-red;
        alb=mix(cg,cr,red)*(.72+.5*h.y*h.y+.12*h3); vec3 t=texture2D(tFd,p*1.1+h*.7).rgb/.095; alb*=mix(vec3(1.),t,.85)*(.72+.56*n1.g);
        float sunk=smoothstep(.62,.72,n2.g+(h.x-.5)*.08); low=sunk*.05+((h.y-.5)*.012+jn*.030)*fine; // 블록마다 크게 다르면 물가가 벽돌 모양 계단이 된다
        vec2 dir=step(e.yx,e.xy).yx*sign(.5-fq)*vec2(1.); vec2 bs=(e.x<e.y?vec2(sign(.5-fq.x),0.):vec2(0.,sign(.5-fq.y)));
        slope=((h-.5)*.030*fine+bs*bevel*.35+(texture2D(tFn,p*1.1+h*.7).xy*2.-1.)*.28)*near; micro=.105+.05*h3; film=.30+.75*smoothstep(.35,.66,n2.b*.5+n1.r*.5)+.14*(h3-.5);
        vec3 moss=vec3(.030,.040,.018); alb=mix(alb,mix(vec3(.030,.027,.026),moss,smoothstep(.45,.6,n2.r)),jn*.9);
        // 점자블록과 배수로
        float tz=p.y-12.95; if(abs(tz)<.3){ vec2 tb=p/.3, tf=fract(tb*vec2(1.,1.)); vec2 te=min(tf,1.-tf)*.3; float stop=step(.92,hash12(floor(vec2(p.x/6.,2.)))); vec2 bar=vec2(0.,fract(tb.y*4.)-.5), dot2=fract(tb*5.)-.5; float up=mix(1.-smoothstep(.24,.34,abs(bar.y)),1.-smoothstep(.26,.36,length(dot2)),stop)*fine;
          float tj=aaLine(min(te.x,te.y),.002,px); alb=vec3(.33,.215,.035)*(.55+.55*hash12(floor(tb)+2.))*(.72+.5*n1.g)*mix(.75,1.,smoothstep(.35,.5,n3.a)); alb*=1.-.5*tj; low=-.03+(1.-up)*.03; slope=(bar*.0+(texture2D(tFn,p*1.1).xy*2.-1.)*.25+vec2(0.,bar.y)*step(.24,abs(bar.y))*(1.-stop)*fine)*near; micro=.13; }
        float gz=p.y-13.44; if(abs(gz)<.14){ float bar=step(.45,fract(p.x/.032))*fine+.55*(1.-fine), fr=step(.115,abs(gz)); vec2 pj=abs(fract(p.x)-.5)*vec2(1.); float g0=max(max(bar*step(abs(fract(gz/.115)-.5),.42),fr),step(.488,pj.x)); alb=mix(vec3(.006),vec3(.085,.087,.09),g0); low=mix(-.4,-.05,g0); micro=.16; film=.35*g0; slope*=.3; }
      }
      // 다리 밑은 비가 들이치지 않아 덜 젖었다
      float under=smoothstep(-111.5,-107.,p.x)*smoothstep(-83.,-87.5,p.x+(n1.g-.5)*7.)*step(p.y,13.); pool-=under*.22; film*=1.-under*.35;
      // 구역: 고무 바닥, 산책길, 화단, 잔디
      vec4 zn=in0?(texture2D(tZone,pu)-.5)*4.:vec4(-2.); float zp=clamp(zn.g/px+.5,0.,1.), zr=clamp(zn.b/px+.5,0.,1.), zb=clamp((zn.a+(n2.a-.5)*.10)/px+.5,0.,1.);
      if(zp>0.){ // 물이 빠지는 자갈 콘크리트: 잔돌이 드러난 따뜻한 회색. 가장자리에 화강석 경계
        vec2 g=p/.016; vec2 gi=floor(g); float gr=hash12(gi+5.), gd2=length(fract(g)-.5+(hash22(gi)-.5)*.3); vec3 pc=mix(vec3(.105,.092,.077),vec3(.205,.180,.148),gr*gr)*(1.-.35*smoothstep(.34,.5,gd2)*fine); pc=mix(vec3(.128,.114,.096),pc,fine)*(.72+.56*n1.g)*(.86+.28*n2.a);
        float ed=aaLine(zn.g,.11,px)*step(-.02,zn.g), ej=aaLine(abs(fract((p.x+p.y*.6)/.98)-.5)*.98,.006,px); pc=mix(pc,vec3(.155,.153,.150)*(.75+.5*n3.a)*(1.-.5*ej),ed);
        alb=mix(alb,pc,zp); slope=mix(slope,((hash22(gi+3.)-.5)*.10*fine+(texture2D(tFn,p*.9).xy*2.-1.)*.22)*near,zp); micro=mix(micro,.15,zp); film=mix(film,.34+.5*smoothstep(.38,.66,n2.b*.5+n1.r*.5),zp); low=mix(low,ed*-.05,zp); }
      if(zr>0.){ // 우레탄 코트와 운동 자리
        vec3 rc; float lines=0.; if(p.x<-86.){ float key; lines=courtLines(vec2(p.x-(${f1(COURT.x)}),p.y-(${f1(COURT.z)})),px,key); bool play=abs(p.x-(${f1(COURT.x)}))<7.&&p.y>${f1(COURT.z)}&&p.y<${f1(COURT.z + COURT.d)}; rc=play?mix(vec3(.022,.082,.098),vec3(.150,.062,.030),key):vec3(.030,.052,.046); }
        else { rc=mix(vec3(.115,.047,.030),vec3(.128,.092,.040),smoothstep(-.02,.02,length((p-vec2(${f1(RUBBER[1][0] + 2.2)},${f1(RUBBER[1][1])}))*vec2(.8,1.))-2.4)); rc*=.7+.75*step(.72,hash12(floor(p/.012)))*fine+.25*(1.-fine); }
        rc*=(.78+.44*n1.g)*(.90+.2*n2.a); float worn=smoothstep(.62,.40,n3.a*.55+n2.g*.45); rc=mix(rc,vec3(.36,.36,.34),lines*(.62+.38*worn));
        alb=mix(alb,rc,zr); slope=mix(slope,((texture2D(tAn,p*1.6).xy*2.-1.)*.16)*near,zr); micro=mix(micro,.115,zr); film=mix(film,.45+.45*smoothstep(.40,.62,n2.b*.6+n1.r*.4),zr); low=mix(low,.0,zr); }
      if(zb>0.){ vec3 sc=mix(vec3(.030,.021,.015),vec3(.066,.046,.031),n3.a)*(.7+.6*n2.b); alb=mix(alb,sc,zb); film=mix(film,.16,zb); low=mix(low,-.2,zb); micro=mix(micro,.3,zb); slope=mix(slope,(n3.rg-.5)*.7*near,zb); }
      float gd=max(max(-38.-p.y,(-120.-p.x)*step(p.y,13.)),p.x-52.)+(n2.a-.5)*1.2+(n1.r-.5)*3.; if(in0) gd=max(zn.r,min(gd,-max(max(zn.g,zn.b),zn.a)));
      float curb=in0?aaLine(abs(zn.r+.05),.05,px)*step(p.y,12.6)*(1.-zb):0.; if(curb>0.){ alb=mix(alb,vec3(.120,.118,.115)*(.7+.6*n3.a),curb); low=mix(low,-.12,curb); film=mix(film,.45,curb); }
      // 젖은 잔디: 짙은 풀색과 마른 잎, 밟혀서 드러난 흙
      float grass=p.y>12.6?0.:clamp((gd-(in0?0.:0.)+(n3.b-.5)*.07)/max(px*1.3,.03)+.5,0.,1.);
      if(grass>0.){ float bare=smoothstep(.60,.72,n2.g*.6+n1.b*.4), dryg=smoothstep(.36,.66,n2.b*.55+n1.a*.45); vec3 gc=mix(vec3(.040,.064,.017),vec3(.100,.090,.036),dryg)*(.42+1.15*n3.a)*(.75+.5*n3.r);
        // 잎결: 방향이 조금씩 다른 가는 줄무늬 두 겹. 멀어지면 평균 밝기로 돌아간다
        float a0=(n2.a-.5)*3.5; vec2 q0=mat2(cos(a0),-sin(a0),sin(a0),cos(a0))*p, q1=vec2(q0.x*.6-q0.y*.8,q0.x*.8+q0.y*.6); float bl=texture2D(uCloudTex,q0*vec2(9.,1.6)).a*texture2D(uCloudTex,q1*vec2(7.,1.3)+.4).b*4.; gc*=mix(1.,.35+.75*bl*bl,clamp(.030/px,0.,1.)*.75); gc=mix(gc,vec3(.046,.034,.023)*(.7+.6*n3.a),bare*.65); alb=mix(alb,gc,grass); film=mix(film,.06+.2*bare,grass); low=mix(low,-.42+bare*.1,grass); slope=mix(slope,(n3.gb-.5)*.55*near,grass); micro=mix(micro,.3,grass); }
      // 맨홀 뚜껑 셋
      for(int i=0;i<3;i++){ vec2 mc=i==0?vec2(-9.6,9.9):i==1?vec2(-30.2,2.2):vec2(-49.,15.2); vec2 q=p-mc; float r=length(q); if(r<.40){ vec2 k=fract(q/.06)-.5; float tread=(1.-smoothstep(.16,.26,min(abs(k.x+k.y),abs(k.x-k.y))))*fine; float ring=aaLine(abs(r-.335),.008,px), rim=smoothstep(.375,.385,r); alb=mix(vec3(.060,.056,.054)*(.7+.6*n3.g),vec3(.10,.097,.092),rim)*(1.-.8*ring); low=.02*(1.-tread)-.04; slope=k*.25*fine*(1.-rim); micro=.14; film=.7; } }
      // 젖어 달라붙은 버들잎
      if(ds<30.){ float lf=smoothstep(.46,.66,n2.g*.6+n1.a*.4+exp(-abs(p.y-13.)*1.6)*.16+exp(-abs(p.y-18.6)*3.)*.2+(in0?.17*smoothstep(1.3,.0,abs(zn.r+.2))*step(p.y,12.)+.12*grass:0.)); for(int i=0;i<2;i++){ vec2 q=p*(i==0?7.:4.7)+float(i)*17.3, id=floor(q); vec2 h=hash22(id+31.*float(i)); float a=h.x*6.28; vec2 c=(fract(q)-.5-(h.yx-.5)*.45)*mat2(cos(a),-sin(a),sin(a),cos(a)); float L=length(c*vec2(1.,5.5)+vec2(0.,sin(c.x*5.)*.4)); float on=step(hash12(id+77.),lf*.34); float m=on*clamp((.38-L)/(px*9.)+.5,0.,1.)*clamp(.03/px,0.,1.); alb=mix(alb,mix(vec3(.19,.125,.030),vec3(.095,.052,.022),hash12(id+5.))*(.7+.6*abs(c.y*9.)),m); low-=m*.05; slope=mix(slope,vec2(.04)*c,m); film=mix(film,.55,m); } }
      // 물 높이: 천천히 변하는 웅덩이 지도 + 가장자리를 흩트리는 잔 얼룩 + 꺼진 블록
      float lvl=pool+low+(n3.r-.5)*.07+(n2.a-.5)*.06, edge=clamp(fwidth(lvl)*.9,.018,.16), water=smoothstep(.56-edge,.56+edge,lvl), damp=smoothstep(.30,.56,lvl);
      // 마른 자리: 밝고 윤기 없음. 젖은 자리: 색이 짙어지고 하늘을 비춘다.
      float dry=smoothstep(.56,.40,n2.b*.55+n1.r*.45+(pool-.30)*.9+(n3.a-.5)*.10)*(1.-damp);
      alb*=mix(mix(.62,1.12,dry),.36,damp); film=clamp(film*(1.-dry*.80)+damp*.6,0.,1.); micro=mix(micro,.3,dry);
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
      float amt=mix(film*film*mix(.33,1.15,smoothstep(16.,43.,uMinutes)),1.,water); // 어두워질수록 젖은 자리의 반사가 이끈다
      amt=min(amt,1.);  col=mix(col*(1.-F*amt),col*.55*(1.-F),water)+refl*F*amt;
      gl_FragColor=vec4(haze(col,ds),ds);
    }`,
    }),
  );
  m.name = 'ground';
  return m;
}
function f1(n: number) {
  return n.toFixed(3);
}
