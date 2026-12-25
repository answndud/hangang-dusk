/**
 * 편의점 자동문. 다가가면 두 짝이 옆 유리 뒤로 미끄러져 들어가고, 안팎 모두에서 멀어지면 닫힌다.
 * 움직이는 문짝이라 정적인 덩어리와 따로 그린다. 소리는 여기서 내지 않는다. onOpen, onClose, onInside에 걸면 된다.
 */
import * as THREE from 'three';
import { doorMeshes } from '../render/borrow';
import type { Eye } from '../render/batch';
import { setDoor } from './colliders';
import { Geo, rgb, v3 } from './geo';
import { SHOP, STORE, inShop, toStore } from './layout';

const { door: D, floor: F } = SHOP,
  MID = (D.x0 + D.x1) / 2,
  HALF = (D.x1 - D.x0) / 2;
/** 문짝 하나. 로컬 원점은 문짝 가운데 아래, s는 어느 쪽 짝인지 */
export function leaf(g: Geo, s: number) {
  const w = HALF - 0.004,
    h = D.top - F - 0.012,
    y = F + 0.012,
    T = 0.034,
    bar = 0.042;
  g.use('metal', rgb(0x9a9ea2));
  for (const q of [-1, 1]) g.box(bar, h, T, q * (w / 2 - bar / 2), y + h / 2, 0, { seg: 0.5 });
  g.box(w - bar * 2, 0.075, T, 0, y + 0.0375, 0, { seg: 0.4 });
  g.box(w - bar * 2, 0.05, T, 0, y + h - 0.025, 0, { seg: 0.4 });
  g.use('metal', rgb(0x1a1b1d));
  g.box(0.008, h, T * 0.6, -s * (w / 2 + 0.002), y + h / 2, 0); // 맞닿는 고무
  g.use('glass', [1, 1, 1]);
  g.quad(
    v3(-w / 2 + bar, y + 0.075, 0),
    v3(w / 2 - bar, y + 0.075, 0),
    v3(w / 2 - bar, y + h - 0.05, 0),
    v3(-w / 2 + bar, y + h - 0.05, 0),
  );
  g.use('metal', rgb(0xc4c7c9));
  const hx = -s * (w / 2 - 0.1);
  for (const q of [-1, 1]) {
    g.cyl(0.011, 0.011, 0.5, hx, F + 0.82, q * 0.05, 10);
    for (const e of [0.88, 1.26]) g.box(0.014, 0.014, 0.04, hx, F + e, q * 0.03);
  }
  if (s < 0) {
    g.sign('door', 0.34, 0.157, -0.02, F + 1.42, 0.004);
    g.at(0, 0, 0, Math.PI, () => g.sign('door', 0.34, 0.157, 0.02, F + 1.42, 0.004));
  }
  g.use('metal', rgb(0xf4f6f4));
  for (let i = 0; i < 9; i++)
    for (const q of [0, Math.PI]) g.at(0, 0, 0, q, () => g.box(0.03, 0.03, 0.001, (i - 4) * 0.076, F + 1.12, 0.003, {}, 'nbtew')); // 부딪히지 말라고 붙인 점
}

export class StoreDoor {
  readonly group = new THREE.Group();
  /** 문이 열리기 시작하는 순간, 닫히기 시작하는 순간, 매장 안팎을 드나든 순간 */
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  onInside: (inside: boolean) => void = () => {};
  /** 0 닫힘 ~ 1 다 열림 */
  get open() {
    return this.x / D.slide;
  }
  /** 사람이 매장 안에 있는지 */
  inside = false;
  private x = 0;
  private v = 0;
  private hold = 0;
  private want = false;
  private leaves: THREE.Group[] = [];
  private shut = new THREE.Group();
  private box = new THREE.Box3();
  constructor() {
    this.group.position.set(STORE.x, 0, STORE.z);
    this.group.rotation.y = STORE.rot;
    for (const s of [-1, 1]) {
      const g = new Geo(),
        l = new THREE.Group();
      leaf(g, s);
      l.add(...doorMeshes(g, MID + (s * HALF) / 2, D.leafZ));
      this.group.add(l);
      this.leaves.push(l);
    }
    {
      const g = new Geo();
      for (const s of [-1, 1]) g.at((s * HALF) / 2, 0, 0, 0, () => leaf(g, s));
      this.shut.position.set(MID, 0, D.leafZ);
      this.shut.add(...doorMeshes(g, MID, D.leafZ));
      this.group.add(this.shut);
    } // 닫혀 있는 동안은 두 짝을 한 번에 그린다
    this.group.updateMatrixWorld(true);
    this.box.setFromCenterAndSize(new THREE.Vector3(STORE.x, 1.3, STORE.z), new THREE.Vector3(1, 1, 1));
    const c = Math.cos(STORE.rot),
      k = Math.sin(STORE.rot);
    this.box.makeEmpty();
    for (const x of [-1.8, 1.9])
      for (const y of [F, 2.4]) this.box.expandByPoint(new THREE.Vector3(STORE.x + x * c + D.leafZ * k, y, STORE.z - x * k + D.leafZ * c));
    this.box.expandByScalar(0.1);
    this.place();
  }
  /** 감지기: 문 앞뒤의 네모난 자리. 문턱에 선 사람도 그 안이라 닫히지 않는다 */
  private sees(x: number, z: number) {
    const [a, b] = toStore(x, z);
    return Math.abs(a - MID) < 1.35 && b > D.z - 1.75 && b < D.z + 2.3;
  }
  update(dt: number, x: number, z: number) {
    const near = this.sees(x, z),
      now = inShop(x, z);
    if (now !== this.inside) {
      this.inside = now;
      this.onInside(now);
    }
    this.hold = near ? 1.1 : Math.max(0, this.hold - dt);
    const want = this.hold > 0;
    if (want !== this.want) {
      this.want = want;
      if (want) this.onOpen();
      else this.onClose();
    }
    // 부드럽게 떠나 부드럽게 멎는다
    const goal = want ? D.slide : 0,
      top = want ? 1.15 : 0.6,
      acc = want ? 3.2 : 1.6;
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120),
        d = goal - this.x,
        v = Math.sign(d) * Math.min(top, Math.sqrt(2 * acc * Math.abs(d)) * 0.92);
      this.v += Math.max(-acc * h * 1.6, Math.min(acc * h * 1.6, v - this.v));
      this.x = Math.min(D.slide, Math.max(0, this.x + this.v * h));
      if (Math.abs(goal - this.x) < 0.0008) {
        this.x = goal;
        this.v = 0;
      }
    }
    this.place();
  }
  /** 바로 그만큼 열어 둔다 (고정 시점) */
  set(open: number) {
    this.x = open * D.slide;
    this.v = 0;
    this.hold = 0;
    this.want = false;
    this.place();
  }
  private place() {
    setDoor(this.x);
    this.shut.visible = this.x === 0;
    this.leaves.forEach((l, i) => {
      l.visible = this.x > 0;
      const s = i ? 1 : -1;
      l.position.set(MID + s * (HALF / 2 + this.x), 0, D.leafZ);
      l.updateMatrix();
      l.updateMatrixWorld(true);
    });
  }
  look(eye: Eye) {
    this.group.visible = eye.sees(this.box) && this.box.distanceToPoint(eye.pos) < 60;
  }
}
