/** 인스턴스로 그리는 식물: 관목, 억새 무리, 카메라 둘레의 잔디 잎. 빛은 구운 바닥 지도에서 가져온다. */
import { portal } from './portal';
import * as THREE from 'three';
import { rng } from '../core/rng';
import { GROUND_MAPS } from '../world/static';
import { LEVEE } from '../world/rear';
import { planting, type Plant } from '../world/planting';
import { MATS, TENTS } from '../world/east';
import { ZONES, zoneAt } from '../world/zones';
import type { Eye } from './batch';
import { COMMON } from './glsl';
import { U } from './uniforms';

const G = GROUND_MAPS[0],
  n3 = (v: number) => v.toFixed(3);
const LIGHT =
  /* glsl */ `uniform sampler2D tA0, tA1; vec3 floorLight(vec2 p, out float sky){ vec2 u=(p-vec2(${n3(G.x0)},${n3(G.z0)}))/vec2(${n3(G.x1 - G.x0)},${n3(G.z1 - G.z0)}); vec4 a=texture2DLodEXT0(tA0,u), b=texture2DLodEXT0(tA1,u); sky=skyVis(a); return irradiance(a,b); }`.replace(
    /texture2DLodEXT0/g,
    'texture2D',
  );
/** 잎 하나하나를 모은 덩어리. 색 r은 안쪽 그늘, g는 색 섞기, b는 흔들리는 폭 */
class Leaves {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  strip(
    p: (v: number) => THREE.Vector3,
    side: THREE.Vector3,
    w: (v: number) => number,
    nv: number,
    n: THREE.Vector3,
    c: (v: number) => [number, number, number],
  ) {
    const b = this.pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv,
        q = p(v),
        k = w(v),
        l = c(v);
      for (const s of [-1, 1]) {
        this.pos.push(q.x + side.x * k * s, q.y + side.y * k * s, q.z + side.z * k * s);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(...l);
      }
      if (j) this.idx.push(b + j * 2 - 2, b + j * 2 - 1, b + j * 2 + 1, b + j * 2 - 2, b + j * 2 + 1, b + j * 2);
    }
  }
  geometry() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color3', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function shrub(count: number, big: number): Leaves {
  const l = new Leaves(),
    r = rng(12);
  {
    const b = 0;
    for (let j = 0; j <= 5; j++)
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * 6.283,
          e = (j / 5) * 1.5708,
          k = 0.8 + 0.06 * Math.sin(i * 5 + j * 3),
          d = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
        l.pos.push(d.x * k, d.y * k * 1.2, d.z * k);
        l.nor.push(d.x, d.y, d.z);
        l.col.push(0.22, 0.2, 0);
        if (i && j) {
          const q = b + j * 11 + i;
          l.idx.push(q, q - 11, q - 12, q, q - 12, q - 1);
        }
      }
  }
  for (let i = 0; i < count; i++) {
    const a = r() * 6.283,
      y = r() ** 0.8,
      q = Math.sqrt(1 - y * y),
      lump = 0.86 + 0.16 * Math.sin(a * 3 + y * 5) * Math.cos(y * 7 + a),
      k = lump * (0.84 + r() * 0.2),
      d = V(q * Math.cos(a), y, q * Math.sin(a)),
      c = V(d.x * k, d.y * k * 1.2 + 0.03, d.z * k),
      t = V(r() - 0.5, r() - 0.3, r() - 0.5)
        .addScaledVector(d, 0.7)
        .normalize(),
      s = t.clone().cross(d).normalize(),
      L = (0.13 + r() * 0.07) * big,
      n = d
        .clone()
        .multiplyScalar(0.8)
        .add(V((r() - 0.5) * 0.7, 0.3 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.7))
        .normalize(),
      sh = (0.35 + 0.65 * Math.min(1, y * 1.3 + 0.1)) * (0.35 + 0.65 * ((k - 0.62) / 0.42)),
      h = r();
    l.strip(
      (v) => c.clone().addScaledVector(t, (v - 0.3) * L),
      s,
      (v) => 0.036 * big * Math.sin(Math.min(1, 0.12 + v * 0.88) * Math.PI),
      2,
      n,
      () => [sh, h, 0.012],
    );
  }
  return l;
}
function pampa(): Leaves {
  const l = new Leaves(),
    r = rng(31);
  for (let i = 0; i < 74; i++) {
    const a = r() * 6.283,
      h = 0.75 + r() * 0.6,
      out = 0.35 + r() * 0.75,
      b = r() * 0.2,
      c = Math.cos(a),
      s = Math.sin(a),
      hue = r();
    l.strip(
      (v) => V(c * (b + out * v * v), h * (1.35 * v - 0.62 * v * v * v), s * (b + out * v * v)),
      V(-s, 0, c),
      (v) => 0.0075 * (1.1 - v),
      4,
      V(c * 0.4, 0.8, s * 0.4),
      (v) => [0.25 + 0.75 * v, 0.35 + hue * 0.4, 0.09 * v * v],
    );
  }
  for (let i = 0; i < 13; i++) {
    const a = r() * 6.283,
      h = 1.45 + r() * 0.5,
      out = 0.12 + r() * 0.45,
      c = Math.cos(a),
      s = Math.sin(a),
      at = (v: number) => V(c * out * v * v, h * v, s * out * v * v);
    l.strip(
      at,
      V(-s, 0, c),
      () => 0.005,
      4,
      V(c, 0.6, s).normalize(),
      (v) => [0.4 + 0.6 * v, 0.6, 0.12 * v * v],
    );
    for (let k = 0; k < 20; k++) {
      const u = 0.76 + 0.24 * (k / 20),
        p = at(u),
        b = r() * 6.283,
        sp = 0.045 * (1.25 - (u - 0.76) * 3),
        L = 0.13 + r() * 0.07;
      l.strip(
        (v) => V(p.x + Math.cos(b) * sp * v + c * 0.05 * v, p.y + L * v * (1 - 0.25 * v), p.z + Math.sin(b) * sp * v + s * 0.05 * v),
        V(-Math.sin(b), 0, Math.cos(b)),
        (v) => 0.0085 * (1.05 - v),
        2,
        V(Math.cos(b) * 0.5, 0.8, Math.sin(b) * 0.5),
        () => [0.85 + r() * 0.15, 0.9 + r() * 0.1, 0.14],
      );
    }
  }
  return l;
}
const FRAG = `${COMMON} varying vec3 vP, vE, vK; varying float vS; void main(){ float d=length(uCam-vP); vec3 c=vK*(vE+trainLight(vP,vec3(0.,1.,0.))); gl_FragColor=vec4(haze(c,d),d); }`;
function plantMesh(l: Leaves, list: Plant[], cols: [string, string], maps: THREE.DataTexture[], name: string): THREE.Mesh {
  const g = l.geometry();
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([x, z, k, a]) => [x, z, k, a])), 4));
  g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(new Float32Array(list.map((p) => p[4])), 1));
  g.instanceCount = list.length;
  const b = new THREE.Box3();
  for (const [x, z] of list) b.expandByPoint(V(x, 0, z));
  b.expandByScalar(2);
  b.max.y = 8;
  g.boundingBox = b;
  g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name,
      side: THREE.DoubleSide,
      uniforms: { ...U, tA0: { value: maps[0] }, tA1: { value: maps[1] } },
      vertexShader: `${COMMON} ${LIGHT} uniform mat4 uSiteInv; attribute vec4 iPos; attribute float iSeed; attribute vec3 color3; varying vec3 vP, vE, vK; varying float vS;
      void main(){ float c=cos(iPos.w), s=sin(iPos.w); vec3 p=position*iPos.z; p.xz=mat2(c,-s,s,c)*p.xz; vec3 n=normal; n.xz=mat2(c,-s,s,c)*n.xz; p.xz+=iPos.xy+color3.b*vec2(sin(uTime*1.1+iPos.x*.7+position.y),cos(uTime*.83+iPos.y*.6))*.6;
        vP=p; p.y+=max(0.,(${n3(LEVEE.toe)}-iPos.y)*${n3(LEVEE.h / (LEVEE.toe - LEVEE.crest))}); vP=p; vec2 o=iPos.xy+normalize(n.xz+1e-4)*iPos.z*1.25; o.y=max(o.y,${n3(LEVEE.toe + 0.6)}); vE=floorLight(o,vS); vE*=.62+.5*n.y; vK=mix(${cols[0]},${cols[1]},color3.g*.75+iSeed*.25)*color3.r*(.8+.4*iSeed); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
      fragmentShader: FRAG,
    }),
  );
  m.name = name;
  return m;
}
/** 카메라 앞쪽을 따라다니는 잔디. 자리는 격자에 고정되어 걸어도 미끄러지지 않는다 */
const SPAN = 20,
  STEP = 0.19;
function grassMesh(maps: THREE.DataTexture[], zone: THREE.Texture): THREE.Mesh {
  const l = new Leaves(),
    r = rng(77);
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.283,
      b = r() * 6.283,
      q = r() * 0.1,
      h = 0.6 + r() * 0.6,
      out = 0.35 + r() * 0.55,
      c = Math.cos(a),
      s = Math.sin(a),
      hue = r();
    l.strip(
      (v) => V(Math.cos(b) * q + c * out * v * v * 0.075, h * 0.105 * v * (1 - 0.18 * v), Math.sin(b) * q + s * out * v * v * 0.075),
      V(-s, 0, c),
      (v) => 0.0032 * (1.08 - v),
      2,
      V(c * 0.3, 0.9, s * 0.3),
      (v) => [0.3 + 0.8 * v, hue, 0.006 * v * v],
    );
  }
  const n = Math.floor(SPAN / STEP),
    at = new Float32Array(n * n * 2);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      at[(j * n + i) * 2] = (i + r()) * STEP;
      at[(j * n + i) * 2 + 1] = (j + r()) * STEP;
    }
  const g = l.geometry();
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 2));
  g.instanceCount = n * n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'grass',
      side: THREE.DoubleSide,
      uniforms: { ...U, tA0: { value: maps[0] }, tA1: { value: maps[1] }, tZone: { value: zone }, uMid: { value: new THREE.Vector2() } },
      vertexShader: `${COMMON} ${LIGHT} uniform mat4 uSiteInv; uniform sampler2D tZone; uniform vec2 uMid; attribute vec2 iAt; attribute vec3 color3; varying vec3 vP, vE, vK; varying float vS;
      void main(){ vec2 lo=uMid-${n3((n * STEP) / 2)}, q=lo+mod(iAt-lo,${n3(n * STEP)}); vec4 z=(texture2D(tZone,(q-vec2(${n3(ZONES.x0)},${n3(ZONES.z0)}))/vec2(${n3(ZONES.x1 - ZONES.x0)},${n3(ZONES.z1 - ZONES.z0)}))-.5)*4.;
        vec4 n1=texture2D(uCloudTex,q*.031), n2=texture2D(uCloudTex,q*.21+.3); float bare=smoothstep(.60,.72,n2.g*.6+n1.b*.4), h=hash12(floor(iAt*97.)+3.), d=length(q-uCam.xz), k=smoothstep(.02,.16,z.r)*(1.-bare)*smoothstep(${n3(SPAN * 0.5)},${n3(SPAN * 0.3)},length(q-uMid))*(.65+.7*h)*step(length(q-uMid),${n3(SPAN * 0.5)});
        ${[...MATS, ...TENTS].map(([x, z, a]) => `{ vec2 m=q-vec2(${n3(x)},${n3(z)}); m=vec2(m.x*${n3(Math.cos(a))}-m.y*${n3(Math.sin(a))},m.x*${n3(Math.sin(a))}+m.y*${n3(Math.cos(a))}); if(abs(m.x)<1.02&&abs(m.y)<.78) k=0.; }`).join('')} if(k<.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float a=h*6.283, c=cos(a), s=sin(a); vec3 p=position; p.xz=mat2(c,-s,s,c)*p.xz; p*=vec3(1.,k*(.8+.5*n2.b),1.); p.xz*=1.+.9*smoothstep(1.5,9.,d); // 멀수록 넓혀서 드문드문해 보이지 않게 한다
        p.xz+=q+color3.b*vec2(sin(uTime*1.7+q.x*2.),cos(uTime*1.3+q.y*2.));
        float dry=smoothstep(.36,.66,n2.b*.55+n1.a*.45); vP=p; vE=floorLight(q,vS); vK=mix(mix(vec3(.030,.062,.014),vec3(.066,.090,.022),color3.g),mix(vec3(.105,.085,.032),vec3(.150,.122,.055),color3.g),dry*.75+step(.86,color3.g)*.25)*color3.r; vK+=vec3(.02)*step(.8,color3.r)*h; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`,
      fragmentShader: FRAG,
    }),
  );
  m.frustumCulled = false;
  m.name = 'grass';
  return m;
}
const BOX = new THREE.Box3();
export class Foliage {
  readonly group = new THREE.Group();
  readonly grass: THREE.Mesh;
  private plants: THREE.Mesh[] = [];
  constructor(maps: THREE.DataTexture[], zone: THREE.Texture) {
    const { shrubs, pampas, bank } = planting(),
      S = shrub(230, 1.2),
      F = shrub(64, 2.1),
      Q = pampa(),
      cells = (l: Plant[]) => {
        const m = new Map<string, Plant[]>();
        for (const p of l) {
          const k = `${Math.floor(p[0] / 30)},${Math.floor(p[1] / 24)}`;
          m.set(k, [...(m.get(k) ?? []), p]);
        }
        return [...m.values()];
      };
    for (const c of cells(shrubs)) this.plants.push(plantMesh(S, c, ['vec3(.020,.034,.012)', 'vec3(.052,.070,.022)'], maps, 'shrub'));
    for (const c of cells(bank)) this.plants.push(plantMesh(F, c, ['vec3(.022,.032,.012)', 'vec3(.070,.066,.024)'], maps, 'bank'));
    for (const c of cells(pampas)) this.plants.push(plantMesh(Q, c, ['vec3(.060,.056,.022)', 'vec3(.330,.270,.185)'], maps, 'pampas'));
    this.grass = grassMesh(maps, zone);
    this.group.add(...this.plants, this.grass);
  }
  /** 가까이에 잔디가 없으면 잔디 잎을 그리지 않고, 거울에서는 먼 관목을 뺀다 */
  look(eye: Eye, main: boolean) {
    const p = eye.pos;
    for (const m of this.plants) {
      const q = m.geometry.boundingSphere!;
      m.visible = (main || q.center.distanceTo(p) < 45) && eye.sees(q.getBoundingBox(BOX));
    }
    if (!main) this.grass.visible = false;
    else if (portal.inside) this.grass.visible &&= portal.shows(eye.frustum);
  }
  place(x: number, z: number, yaw: number) {
    const cx = x - Math.sin(yaw) * SPAN * 0.36,
      cz = z - Math.cos(yaw) * SPAN * 0.36;
    ((this.grass.material as THREE.ShaderMaterial).uniforms.uMid.value as THREE.Vector2).set(cx, cz);
    let on = false;
    for (let i = -2; i <= 2 && !on; i++)
      for (let j = -2; j <= 2; j++)
        if (zoneAt(cx + i * 3, cz + j * 3)[0] > -1.4) {
          on = true;
          break;
        }
    this.grass.visible = on;
  }
}
