/** 3단계: 크기·거리·구도만 맞추는 단순 형태. 이후 단계에서 요소별 모듈로 교체한다. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRIDGE as B, SHORE, STORE, TRAIN, TRAIN_LEN, WATER_Y } from './layout';

const mat = (c: number, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const M = {
  steel: mat(0x55586a), conc: mat(0x8a7f7c), dark: mat(0x3a3a4a), ground: mat(0x4a4450), bike: mat(0x33313c),
  store: mat(0x9a98a0), glow: new THREE.MeshBasicMaterial({ color: 0xffe9b8 }), lamp: new THREE.MeshBasicMaterial({ color: 0xfff2cc }),
  train: mat(0xb9bac4), rock: mat(0x45434e), far: mat(0x26305a), hill: mat(0x5d5f8c), wood: mat(0x6a5348), tree: mat(0x2c3040), green: mat(0x31415a),
};
type G = THREE.BufferGeometry;
const flat = (g: G): G => (g.index ? g.toNonIndexed() : g);
const box = (w: number, h: number, d: number, x: number, y: number, z: number): G => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** 두 점을 잇는 사각 단면 부재 */
function strut(a: THREE.Vector3, b: THREE.Vector3, w: number, d0: number, d1: number): G {
  const len = a.distanceTo(b);
  const g = new THREE.BoxGeometry(w, len, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 2 * 0.5 * (p.getY(i) < 0 ? d0 : d1));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  g.computeVertexNormals();
  return g;
}

function pierShaft(): G {
  // 양 끝이 둥글고 위로 갈수록 넓어지는 벽식 교각
  const r = B.pierT / 2, half = B.pierW / 2 - r;
  const s = new THREE.Shape();
  s.moveTo(-half, -r); s.lineTo(half, -r); s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-half, r); s.absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const h = B.pierTopY - WATER_Y;
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.86 + 0.14 * (p.getY(i) / h)));
  g.translate(0, WATER_Y, 0);
  return g;
}

function bridge(): THREE.Group {
  const g = new THREE.Group();
  const steel: G[] = [], conc: G[] = [], lamps: G[] = [];
  const L = B.zSouth - B.zNorth, zc = (B.zSouth + B.zNorth) / 2;
  steel.push(box(B.upperWidth, B.slabT, L, 0, B.roadY - B.slabT / 2, zc));
  for (const s of [-1, 1]) {
    steel.push(box(1.6, B.roadY - B.slabT - B.girderBottomY, L, s * B.girderX, (B.roadY - B.slabT + B.girderBottomY) / 2, zc));
    steel.push(box(0.25, 1.1, L, s * (B.upperWidth / 2 - 0.15), B.roadY + 0.35, zc));
    steel.push(box(0.1, 1.1, L, s * (B.lowerWidth / 2 - 0.1), B.railY + 0.35, zc));
  }
  steel.push(box(B.lowerWidth, 0.5, L, 0, B.railY - 0.45, zc));
  steel.push(box(6.2, B.railY - 0.7 - B.railGirderBottomY, L, 0, (B.railY - 0.7 + B.railGirderBottomY) / 2, zc));
  for (let z = -70; z < 700; z += 3) for (const s of [-1, 1]) {
    steel.push(strut(new THREE.Vector3(s * 8.4, B.girderBottomY + 0.8, z), new THREE.Vector3(s * 13.2, B.roadY - 0.9, z), 0.25, 0.7, 0.7));
  }
  for (let i = 0; i < B.vPierCount; i++) {
    const z = B.firstPierZ + i * B.span;
    conc.push(pierShaft().translate(0, 0, z));
    conc.push(new THREE.CylinderGeometry(1, 1.03, 0.9, 40).scale(9.4, 1, 4.6).translate(0, WATER_Y + 0.35, z));
    for (const s of [-1, 1]) for (const d of [-1, 1])
      steel.push(strut(new THREE.Vector3(s * B.girderX * 0.9, B.pierTopY - 0.3, z + d * 0.6), new THREE.Vector3(s * B.girderX, B.girderBottomY + 0.4, z + d * B.legReach), 1.5, 1.7, 2.7));
  }
  const south = B.firstPierZ + (B.vPierCount - 1) * B.span;
  const bents: number[] = [...B.landBents];
  for (let z = south + 65; z < B.zSouth; z += 40) bents.push(z);
  for (const z of bents) for (const s of [-1, 1]) {
    conc.push(new THREE.CylinderGeometry(1.5, 1.5, B.girderBottomY - WATER_Y, 24).translate(s * 8.2, (B.girderBottomY + WATER_Y) / 2, z));
    if (s > 0) conc.push(box(16, 1.8, 2, 0, B.railGirderBottomY - 0.9, z));
  }
  for (let z = -75; z < B.zSouth; z += 30) for (const s of [-1, 1]) {
    const x = s * 13.2, zz = z + (s > 0 ? 0 : 15);
    steel.push(box(0.18, 9.5, 0.18, x, B.roadY + 4.75, zz), box(1.8, 0.12, 0.14, x - s * 0.9, B.roadY + 9.5, zz));
    lamps.push(box(0.7, 0.16, 0.34, x - s * 1.8, B.roadY + 9.4, zz));
  }
  g.add(new THREE.Mesh(mergeGeometries(steel.map(flat))!, M.steel));
  g.add(new THREE.Mesh(mergeGeometries(conc.map(flat))!, M.conc));
  g.add(new THREE.Mesh(mergeGeometries(lamps)!, M.lamp));
  g.position.x = B.x;
  return g;
}

export function train(): THREE.Group {
  const g = new THREE.Group();
  const body: G[] = [], win: G[] = [], dark: G[] = [];
  const w = TRAIN.width, y0 = B.railY + TRAIN.floor - 0.25;
  for (let c = 0; c < TRAIN.cars; c++) {
    const z = -TRAIN_LEN / 2 + (c + 0.5) * TRAIN.carLen, len = TRAIN.carLen - TRAIN.gap;
    body.push(box(w, TRAIN.height - TRAIN.floor + 0.25, len, 0, y0 + (TRAIN.height - TRAIN.floor + 0.25) / 2, z));
    dark.push(box(w - 0.4, 0.8, len - 1, 0, B.railY + 0.5, z), box(1.9, 0.35, 5, 0, B.railY + TRAIN.height + 0.17, z - 5), box(1.9, 0.35, 5, 0, B.railY + TRAIN.height + 0.17, z + 5));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const dz = z - 7.35 + i * 4.9;
      win.push(box(0.04, 0.85, 1.15, s * (w / 2), B.railY + 2.45, dz));
      if (i < 3) win.push(box(0.04, 0.8, 1.9, s * (w / 2), B.railY + 2.45, dz + 2.45));
    }
  }
  g.add(new THREE.Mesh(mergeGeometries(body)!, M.train), new THREE.Mesh(mergeGeometries(dark)!, M.dark), new THREE.Mesh(mergeGeometries(win)!, M.glow));
  return g;
}

function store(): THREE.Group {
  const g = new THREE.Group(); // 로컬 +Z가 정면
  const { w, d, h } = STORE, a: G[] = [], glow: G[] = [], dark: G[] = [];
  a.push(box(w, 0.25, d, 0, 0.1, 0), box(w, 0.3, d, 0, 3.25, 0), box(w, h - 3.4, d, 0, 3.4 + (h - 3.4) / 2, 0), box(w, 3, 0.2, 0, 1.6, -d / 2 + 0.1), box(0.2, 3, d, -w / 2 + 0.1, 1.6, 0), box(0.2, 3, d, w / 2 - 0.1, 1.6, 0));
  glow.push(box(w - 0.5, 2.6, 0.1, 0, 1.6, d / 2 - 0.25));
  glow.push(box(6.2, 0.75, 0.15, -0.8, 3.75, d / 2 + 0.12), box(1.5, 1.0, 0.05, -2.6, 5.2, d / 2 + 0.02));
  dark.push(box(w, 0.12, 1.5, 0, 3.1, d / 2 + 0.7));
  for (let i = 0; i < 16; i++) dark.push(box(1.0, 0.06, 0.28, w / 2 + 0.55, 0.2 + i * 0.2, d / 2 - 0.6 - i * 0.28));
  g.add(new THREE.Mesh(mergeGeometries(a)!, M.store), new THREE.Mesh(mergeGeometries(glow)!, M.glow), new THREE.Mesh(mergeGeometries(dark)!, M.dark));
  g.position.set(STORE.x, 0, STORE.z); g.rotation.y = STORE.rot;
  return g;
}

function yard(): THREE.Group {
  const g = new THREE.Group(), wood: G[] = [], dark: G[] = [], lamp: G[] = [], tree: G[] = [], reed: G[] = [];
  const table = (x: number, z: number, r: number) => {
    const t = [box(1.8, 0.05, 0.75, 0, 0.74, 0), box(1.8, 0.05, 0.28, 0, 0.45, 0.68), box(1.8, 0.05, 0.28, 0, 0.45, -0.68), box(0.1, 0.7, 1.4, 0.65, 0.37, 0), box(0.1, 0.7, 1.4, -0.65, 0.37, 0)];
    for (const k of t) wood.push(k.rotateY(r).translate(x, 0, z));
    dark.push(new THREE.CylinderGeometry(0.1, 0.18, 1.7, 8).translate(x, 1.75, z), new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6).translate(x, 1.2, z));
  };
  table(-36.6, 6.6, 1.35); table(-35.2, 9.7, 1.5); table(-37.6, 12.0, 1.25);
  dark.push(box(0.55, 1.35, 0.5, -39.6, 0.68, 3.0), box(0.55, 1.35, 0.5, -39.4, 0.68, 3.7));
  // 강변 난간
  for (let x = -135; x <= 60; x += 2) dark.push(box(0.07, 1.1, 0.07, x, 0.55, SHORE.railZ));
  for (const y of [0.4, 0.75, 1.1]) dark.push(box(195, 0.05, 0.05, -37.5, y, SHORE.railZ));
  // 공원 가로등
  for (const [x, z] of [[-4.2, 12.8], [-21.5, 12.8], [-55, 12.8], [-80, 12.8], [20, 12.8], [-24, -9]] as const) {
    dark.push(new THREE.CylinderGeometry(0.06, 0.09, 5.2, 10).translate(x, 2.6, z), box(0.9, 0.06, 0.1, x - 0.4, 5.2, z));
    lamp.push(box(0.5, 0.07, 0.2, x - 0.75, 5.15, z));
  }
  // 나무와 억새 (덩어리만)
  for (const [x, z, s] of [[-60, 21, 5], [-1.2, 21.4, 6], [-62, -2, 6], [-70, 4, 5], [-20, -22, 7], [22, -8, 7]] as const) {
    tree.push(new THREE.CylinderGeometry(0.12, 0.2, s * 0.6, 7).translate(x, s * 0.3, z));
    tree.push(new THREE.IcosahedronGeometry(s * 0.3, 1).scale(1, 1.05, 1).translate(x, s * 0.72, z));
  }
  for (let x = -130; x < 50; x += 3.1) if (Math.sin(x * 0.31) > -0.2) reed.push(new THREE.ConeGeometry(0.5, 0.5 + 0.4 * Math.abs(Math.sin(x * 1.7)), 6).translate(x, 0.2, SHORE.edgeZ + 0.8 + 0.5 * Math.sin(x)));
  const add = (l: G[], m: THREE.Material) => g.add(new THREE.Mesh(mergeGeometries(l.map(flat))!, m));
  add(wood, M.wood); add(dark, M.dark); add(lamp, M.lamp); add(tree, M.tree); add(reed, M.green);
  return g;
}

function far(): THREE.Group {
  const g = new THREE.Group(), b: G[] = [], hill: G[] = [], w: G[] = [], br: G[] = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tower = (x: number, z: number, wd: number, h: number) => {
    b.push(box(wd, h, wd * 0.6, x, h / 2, z));
    const n = Math.floor(h / 7);
    for (let i = 0; i < n; i++) if (rnd() < 0.45) w.push(box(wd * (0.15 + 0.3 * rnd()), 1.4, 0.4, x + (rnd() - 0.5) * wd * 0.5, 6 + i * 6.5, z + (z > 0 ? -1 : 1) * (wd * 0.3 + 0.2)));
  };
  b.push(box(5200, 6, 260, -900, 1, SHORE.farZ + 130)); // 건너편 둔치
  for (let x = -2600; x < 1500; x += 24 + rnd() * 24) tower(x, SHORE.farZ + 60 + rnd() * 300, 20 + rnd() * 26, 24 + rnd() * 46 + (rnd() < 0.12 ? 70 : 0));
  tower(-150, SHORE.farZ + 210, 34, 165); tower(-205, SHORE.farZ + 230, 34, 150); tower(330, SHORE.farZ + 240, 44, 190);
  // 북쪽과 서쪽의 아파트
  for (let x = -900; x < 400; x += 60 + rnd() * 30) tower(x, -330 - rnd() * 160, 34 + rnd() * 16, 40 + rnd() * 50);
  // 먼 산: 낮고 넓은 능선
  for (let i = 0; i < 12; i++) hill.push(new THREE.ConeGeometry(700 + rnd() * 420, 120 + rnd() * 90, 14).translate(-4300 + i * 480, 15, 3300 - i * 40));
  // 영동대교
  const yx = -1080;
  br.push(box(25, 2.6, 1150, yx, 12, 520));
  for (let z = 20; z < 1050; z += 50) br.push(box(16, 13, 3, yx, 5, z));
  const lp: G[] = []; for (let z = -40; z < 1080; z += 35) lp.push(box(1.4, 1.0, 1.4, yx + 11, 22, z));
  const add = (l: G[], m: THREE.Material) => g.add(new THREE.Mesh(mergeGeometries(l.map(flat))!, m));
  add(b, M.far); add(hill, M.hill); add(w, M.glow); add(br, M.dark); add(lp, M.lamp);
  return g;
}

export function buildBlockout(): THREE.Group {
  const site = new THREE.Group();
  const plaza = new THREE.Mesh(box(420, 1, 340, -60, -0.5, SHORE.edgeZ - 170), M.ground);
  const bike = new THREE.Mesh(box(420, 0.02, SHORE.bikeZ1 - SHORE.bikeZ0, -60, 0.005, (SHORE.bikeZ0 + SHORE.bikeZ1) / 2), M.bike);
  const slope = new THREE.Mesh(strut(new THREE.Vector3(-60, -0.35, SHORE.edgeZ - 0.2), new THREE.Vector3(-60, WATER_Y - 0.6, SHORE.toeZ), 420, 0.7, 0.7), M.rock);
  site.add(plaza, bike, slope, bridge(), store(), yard(), far());
  return site;
}
