/** 원경: 강남, 북쪽 아파트, 영동대교, 산. 낮은 디테일의 입체에 창은 셰이더로 켠다. */
import * as THREE from 'three';
import { rng } from '../core/rng';
import { COMMON, SITE_VERT } from '../render/glsl';
import { TREE_KINDS, treeTexture } from '../render/trees';
import { U } from '../render/uniforms';
import { SHORE, WATER_Y } from './layout';
import { LEVEE } from './rear';

export function createFar(): THREE.Group {
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    info: number[] = [],
    idx: number[] = [],
    r = rng(2024);
  // info: 씨앗, 종류(0 아파트, 1 사무실, 2 무광, 3 산; 7 잔디), 밝기
  const quad = (p: number[][], n: number[], w: number, h: number, i: number[]) => {
    const b = pos.length / 3;
    p.forEach((v, k) => {
      pos.push(...v);
      nor.push(...n);
      uv.push(k === 1 || k === 2 ? w : 0, k > 1 ? h : 0);
      info.push(...i);
    });
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const box = (x: number, z: number, w: number, d: number, h: number, i: number[], rot = 0, y0 = -3) => {
    const c = Math.cos(rot),
      s = Math.sin(rot),
      P = (a: number, b: number, y: number) => [x + a * c + b * s, y, z - a * s + b * c],
      X = w / 2,
      Z = d / 2,
      N = (a: number, b: number) => [a * c + b * s, 0, -a * s + b * c];
    quad([P(-X, Z, y0), P(X, Z, y0), P(X, Z, h), P(-X, Z, h)], N(0, 1), w, h - y0, i);
    quad([P(X, -Z, y0), P(-X, -Z, y0), P(-X, -Z, h), P(X, -Z, h)], N(0, -1), w, h - y0, i);
    quad([P(X, Z, y0), P(X, -Z, y0), P(X, -Z, h), P(X, Z, h)], N(1, 0), d, h - y0, i);
    quad([P(-X, -Z, y0), P(-X, Z, y0), P(-X, Z, h), P(-X, -Z, h)], N(-1, 0), d, h - y0, i);
    quad([P(-X, Z, h), P(X, Z, h), P(X, -Z, h), P(-X, -Z, h)], [0, 1, 0], 0, 0, [i[0], 2, i[2]]);
  };
  /** 먼 등불: 한 픽셀보다 작아져도 깜빡이지 않게 점으로 그린다. 폭, 높이, 색, 밝기 */
  const lamps: number[] = [],
    WARM = [1, 0.8, 0.5],
    WHITE = [1, 0.93, 0.8],
    RED = [1, 0.1, 0.05],
    lamp = (x: number, y: number, z: number, w: number, h: number, c: number[], k: number) =>
      lamps.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, Math.sqrt(w * h));
  const tower = (x: number, z: number, w: number, d: number, h: number, kind: number, rot = 0) => {
    const i = [r(), kind, 0.7 + r() * 0.6];
    box(x, z, w, d, h, i, rot);
    box(x + (r() - 0.5) * w * 0.3, z, w * 0.3, d * 0.5, h + 3 + r() * 3, [i[0], 2, 0.8], rot, h);
    if (h > 95) {
      box(x, z, 0.7, 0.7, h + 16, [0, 2, 0.5], 0, h);
      lamp(x, h + 16.1, z, 1.5, 1.4, RED, 2.2);
    } // 항공장애등
  };
  // 강남 쪽 강변: 아파트 단지가 띄엄띄엄 무리 짓고 그 뒤로 높은 건물
  for (let x = -2900; x < 1900;) {
    const n = 2 + Math.floor(r() * 5),
      h0 = 28 + r() * 34,
      w = 16 + r() * 24,
      rot = (r() - 0.5) * 0.7,
      z0 = SHORE.farZ + 55 + r() * 60;
    for (let k = 0; k < n; k++) tower(x + k * (w + 13), z0 + r() * 55, w, 13 + r() * 4, h0 * (0.86 + r() * 0.28), 0, rot);
    x += n * (w + 13) + 18 + r() * 70;
  }
  for (let i = 0; i < 95; i++) {
    const h = 40 + r() ** 2.2 * 120,
      w = 18 + r() * 24;
    tower(-3000 + r() * 4900, SHORE.farZ + 230 + r() * 620, w, w * (0.6 + r() * 0.5), h, r() < 0.55 ? 1 : 0, r() * 1.5);
  }
  for (const [x, z, w, h] of [
    [-300, 1250, 34, 150],
    [-352, 1262, 34, 138],
    [420, 1330, 46, 200],
    [470, 1290, 30, 120],
    [-1250, 1330, 30, 128],
    [-1296, 1346, 30, 118],
  ] as const)
    tower(x, z, w, w * 0.75, h, 1, 0.3);
  // 서쪽(성수)과 북쪽의 아파트, 고가도로
  for (let i = 0; i < 80; i++) {
    const x = -1500 + r() * 2300,
      z = -190 - r() * 420 - (x < -500 ? 60 : 0);
    tower(x, z, 22 + r() * 26, 13 + r() * 3, 36 + r() * 42 + (r() < 0.12 ? 60 : 0), 0, (r() - 0.5) * 1.1);
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 40 - 60,
      x = 420 - a * 1.0,
      z = -118 - 16 * Math.sin(a / 260);
    box(x, z, 41, 11, 11.8, [0, 2, 1.1], 0.03, 9.8);
    box(x, z, 3, 3, 9.8, [0, 2, 1.2]);
    if (i % 1 === 0) {
      box(x, z + 5, 0.25, 0.25, 20.5, [0, 2, 0.6], 0, 11.8);
      lamp(x, 20.4, z + 4.2, 1.1, 0.4, WARM, 7);
    }
  }
  // 건너편 둔치와 올림픽대로의 등불
  box(-700, SHORE.farZ + 40, 6400, 70, 5.5, [0, 2, 0.55]);
  box(-1100, SHORE.farZ + 560, 7000, 900, 9, [0, 2, 0.55]);
  for (let x = -2700; x < 1800; x += 31) lamp(x + r() * 6, 13.1, SHORE.farZ + 6, 0.9, 0.9, WARM, 5 + r() * 3);
  for (let i = 0; i < 260; i++) lamp(-2700 + r() * 4500, 6.8 + r() * 0.3, SHORE.farZ + 5, 0.8, 0.8, r() < 0.45 ? RED : WHITE, 3.5);
  // 나무(가지 그림을 붙인 판): 서쪽 강변, 북쪽 제방 아래와 위. 뒤에서 앞으로 그리도록 거리순으로 놓는다
  const trees: number[][] = [],
    grove = (x: number, z: number, h: number, y0 = -0.1) =>
      trees.push([x, z, h * (0.85 + r() * 0.3), h, y0, Math.floor(r() * TREE_KINDS), 0.7 + r() * 0.6, r() < 0.5 ? 1 : -1]);
  for (let i = 0; i < 210; i++) {
    const x = -135 - r() ** 1.3 * 1150;
    grove(x, SHORE.edgeZ - 4 - r() * 50 - (-x - 135) * 0.02, 6 + r() * 7);
  }
  for (let i = 0; i < 105; i++) {
    const x = -330 + r() * 620,
      z = -36 - r() * 8,
      near = x > LEVEE.x0 - 40 && x < LEVEE.x1 + 14;
    if (!near) grove(x, z, 6.5 + r() * 6);
    else if (i % 3 === 0) grove(x, LEVEE.crest - 6 - r() * 5, 6 + r() * 5, LEVEE.h - 0.1);
  }
  for (let i = 0; i < 110; i++) grove(-420 + r() * 800, -72 - r() * 26, 7 + r() * 6, 5.2);
  for (let i = 0; i < 55; i++) grove(66 + r() * 300, -40 + r() * 54, 7 + r() * 6);
  {
    const { toe, crest, h, x0, x1 } = LEVEE,
      bank = (a: number, b: number) => {
        const n = Math.ceil((b - a) / 100);
        for (let i = 0; i < n; i++) {
          const p = a + ((b - a) * i) / n,
            q = a + ((b - a) * (i + 1)) / n;
          quad(
            [
              [p, -0.05, toe],
              [q, -0.05, toe],
              [q, h, crest],
              [p, h, crest],
            ],
            [0, 0.94, 0.33],
            100,
            17,
            [0.2, 7, 1],
          );
        }
      };
    bank(-900, x0);
    bank(x1, 700);
    for (let x = -900; x < 700; x += 100)
      quad(
        [
          [x, h - 0.02, crest - 8.9],
          [x + 100, h - 0.02, crest - 8.9],
          [x + 100, h - 0.02, -400],
          [x, h - 0.02, -400],
        ],
        [0, 1, 0],
        100,
        300,
        [0.2, 7, 0.8],
      );
    for (const [a, b] of [
      [-900, x0],
      [x1, 700],
    ])
      quad(
        [
          [a, h - 0.02, crest],
          [b, h - 0.02, crest],
          [b, h - 0.02, crest - 9],
          [a, h - 0.02, crest - 9],
        ],
        [0, 1, 0],
        100,
        9,
        [0.2, 7, 0.8],
      );
  }
  for (let x = -260; x < 260; x += 26) {
    box(x, LEVEE.crest - 5, 0.14, 0.14, 11.4, [0, 2, 0.5], 0, 5.2);
    lamp(x, 11.4, LEVEE.crest - 4.6, 0.7, 0.3, WARM, 7);
  }
  // 영동대교: 약 1.05km 서쪽. 낮은 거더교
  for (let z = -20; z < 1130; z += 50) {
    box(-1160, z, 24, 50.5, 13.2, [0, 2, 0.8], 0, 10.2);
    box(-1160, z, 14, 3.2, 10.2, [0, 2, 1.0], 0, WATER_Y - 1);
    for (const s of [-1, 1]) {
      box(-1160 + s * 11, z + 12, 0.3, 0.3, 23, [0, 2, 0.5], 0, 13);
      lamp(-1160 + s * 10, 22.8, z + 12, 1.5, 0.6, WARM, 9);
    }
  }
  // 산: 겹친 능선
  for (const [R, h, k, o] of [
    [4600, 235, 3, 0.4],
    [3500, 150, 5, 2.1],
  ] as const) {
    let prev: number[] | null = null;
    for (let i = 0; i <= 150; i++) {
      const a = -0.5 + (i / 150) * 4.2,
        y =
          h *
          (0.42 +
            0.3 * Math.sin(a * k + o) +
            0.18 * Math.sin(a * k * 2.7 + o * 3) +
            0.07 * Math.sin(a * k * 7.1) +
            0.03 * Math.sin(a * k * 19)),
        q = [Math.cos(a) * R, Math.max(y, 12), Math.sin(a) * R];
      if (prev)
        quad([[prev[0], -10, prev[2]], [q[0], -10, q[2]], q, prev], [-Math.cos(a), 0, -Math.sin(a)], 1, 1, [0, 3, R > 4000 ? 1.25 : 1]);
      prev = q;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'far',
      side: THREE.DoubleSide,
      uniforms: { ...U },
      vertexShader: `${SITE_VERT} attribute vec3 info; varying vec3 vP,vN,vI; varying vec2 vUv2; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; vN=normal; vI=info; vUv2=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON} varying vec3 vP,vN,vI; varying vec2 vUv2;
    void main(){ vec3 V=uCam-vP; float d=length(V); vec3 n=normalize(vN); int k=int(vI.y+.5);
      vec3 E=uBase[1]*(.45+.3*n.y)+mix(uBase[2],uBase[0],smoothstep(-.6,.9,dot(n.xz,SUN)))*.38; vec3 c;
      if(k==3){ c=E*vec3(.05,.062,.09)*vI.z; gl_FragColor=vec4(mix(uHaze,c,exp(-d*.00013)),d); return; }
      if(k==7){ c=E*mix(vec3(.085,.075,.046),vec3(.052,.060,.034),texture2D(uCloudTex,vP.xz*.013).r)*vI.z*mix(1.05,1.,smoothstep(90.,260.,abs(vP.x+10.)))*(.45+.7*texture2D(uCloudTex,vP.xz*.09).a+.4*texture2D(uCloudTex,vP.xz*.43).a); gl_FragColor=vec4(haze(c,d),d); return; }
      c=E*vec3(.018,.030,.058)*vI.z;
      if(k<2){
        bool ap=k==0; vec2 cell=ap?vec2(3.4,2.85):vec2(2.1,3.7), q=vUv2/cell, id=floor(q), f=fract(q), w=fwidth(q); float s=vI.x*97.;
        float h=hash12(id+s), fl=hash12(vec2(id.y,s)), bl=hash12(vec2(floor(id.x/4.),s+3.));
        float frac=uWindow*(ap?.95:1.15)*(.45+1.1*vI.x)*(ap?.7+.6*bl:(fl>.72?2.4:.45));
        float on=smoothstep(frac,frac-.03,h), t=hash12(id*1.31+s);
        vec2 e=smoothstep(vec2(.5),vec2(.5)-w*.5-.02,abs(f-.5)/(ap?vec2(.74,.52):vec2(.88,.58))); float win=mix(e.x*e.y,ap?.36:.48,smoothstep(.45,1.1,max(w.x,w.y)));
        vec3 wc=t<.66?vec3(1.,.72,.40):t<.93?vec3(1.,.88,.68):vec3(.80,.90,1.); float fade=smoothstep(1.5,.6,max(w.x,w.y));
        c*=mix(1.,.72,win); c+=skyRough(reflect(-V/d,n),.2)*win*(ap?.02:.05);
        c+=wc*win*mix(frac*.8,on,fade)*(.12+1.1*pow(hash12(id+s*2.),2.2))*(ap?.62:.75)*mix(1.,.62,smoothstep(21.,46.,uMinutes));
      }
      gl_FragColor=vec4(haze(c,d*.45),d); }`,
    }),
  );
  m.frustumCulled = false;
  const grp = new THREE.Group();
  grp.add(m, treeCards(trees), lampPoints(lamps));
  return grp;
}

/** 눈높이에서 늘 정면으로 보이는 판. 반투명으로 섞어 잔가지가 뭉치거나 깜빡이지 않게 한다 */
function treeCards(list: number[][]): THREE.Mesh {
  list.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
  const pos: number[] = [],
    off: number[] = [],
    uv: number[] = [],
    shade: number[] = [],
    idx: number[] = [];
  list.forEach(([x, z, w, h, y0, k, sh, flip], i) => {
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(x, y0 + v * h, z);
      off.push((u - 0.5) * w * flip);
      uv.push(((k % 4) + 0.004 + u * 0.992) / 4, (1 - (k >> 2) + 0.004 + v * 0.992) / 2);
      shade.push(sh);
    }
    const b = i * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('off', new THREE.Float32BufferAttribute(off, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      name: 'trees',
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { ...U, tTree: { value: treeTexture() } },
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: `${SITE_VERT} attribute float off, shade; varying vec3 vP; varying vec2 vT; varying float vS; void main(){ vec3 p=position; vec2 e=normalize(p.xz-(uSiteInv*vec4(cameraPosition,1.)).xz+1e-4); p.xz+=vec2(-e.y,e.x)*off; vec4 w=modelMatrix*vec4(p,1.); vP=(uSiteInv*w).xyz; vT=uv; vS=shade; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON} varying vec3 vP; varying vec2 vT; varying float vS; uniform sampler2D tTree; void main(){ vec4 t=texture2D(tTree,vT); float a=clamp(t.r*1.35,0.,1.); if(a<.01) discard; float d=length(uCam-vP);
      vec3 E=uBase[1]*.45+uBase[2]*.2+uBase[0]*.12, c=E*vec3(.060,.054,.050)*vS*(.4+1.1*t.g/max(t.r,.05)); gl_FragColor=vec4(haze(c,d),a); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
}

function lampPoints(l: number[]): THREE.Points {
  const g = new THREE.BufferGeometry(),
    b = new THREE.InterleavedBuffer(new Float32Array(l), 7);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0));
  g.setAttribute('aCol', new THREE.InterleavedBufferAttribute(b, 3, 3));
  g.setAttribute('aSize', new THREE.InterleavedBufferAttribute(b, 1, 6));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      name: 'lamps',
      uniforms: { ...U },
      vertexShader: `${SITE_VERT} attribute vec3 aCol; attribute float aSize; uniform float uViewH, uLite, uGlow[8]; varying vec4 vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; float d=length(uCam-(uSiteInv*w).xyz), px=aSize*length(vec3(projectionMatrix[0][1],projectionMatrix[1][1],projectionMatrix[2][1]))*uViewH*.5/d, s=max(px,2.); gl_PointSize=s; vL=vec4(aCol*max(uGlow[4],.02)*(1.+uLite*3.)*(px*px)/(s*s),d); }`,
      fragmentShader: `varying vec4 vL; void main(){ gl_FragColor=vL; }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}
