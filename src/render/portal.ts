/**
 * 매장 안에서는 바깥이 정면 유리와 강 쪽 창으로만 보인다. 눈과 창틀을 잇는 뿔 밖의 것은 그리지 않는다.
 * 거울 그림에서는 창도 거울면에 뒤집어 놓고 같은 방법을 쓴다.
 */
import * as THREE from 'three';
import { SHOP, STORE, toStore } from '../world/layout';

const c = Math.cos(STORE.rot),
  s = Math.sin(STORE.rot),
  P = (x: number, y: number, z: number) => new THREE.Vector3(STORE.x + x * c + z * s, y, STORE.z - x * s + z * c),
  R = SHOP.river;
/** 안에서 볼 때의 창 둘레와 그 가운데 */
const HOLES = [
  [P(SHOP.x0, SHOP.floor, SHOP.z1), P(SHOP.x1, SHOP.floor, SHOP.z1), P(SHOP.x1, SHOP.ceil, SHOP.z1), P(SHOP.x0, SHOP.ceil, SHOP.z1)],
  [P(SHOP.x0 - 0.1, R.y0, R.z0), P(SHOP.x0 - 0.1, R.y0, R.z1), P(SHOP.x0 - 0.1, R.y1, R.z1), P(SHOP.x0 - 0.1, R.y1, R.z0)],
];
const A = new THREE.Vector3(),
  M = new THREE.Vector3(),
  Q = new THREE.Vector3(),
  T = new THREE.Box3();
export class Portal {
  /** 눈이 매장 안에 있는지, 문 앞까지 넓혀서 가까이 있는지, 바깥이 조금이라도 화면에 들어오는지 */
  inside = false;
  near = false;
  outside = true;
  /** 0(멀리) ~ 1(안) */
  blend = 0;
  private cones: THREE.Plane[][] = [];
  update(eye: THREE.Vector3) {
    const [x, z] = toStore(eye.x, eye.z),
      y = eye.y,
      gap = Math.hypot(Math.max(SHOP.x0 - x, x - SHOP.x1, 0), Math.max(SHOP.z0 - z, z - SHOP.z1, 0));
    this.inside = gap === 0 && y > SHOP.floor && y < SHOP.ceil;
    this.near = gap < 2.4 && y < 4;
    this.blend = y < 4 ? 1 - THREE.MathUtils.smoothstep(gap, 1.0, 2.3) : 0;
  }
  /** 눈마다 뿔을 다시 만든다. flip은 거울면의 높이, 거울 속 눈이면 준다 */
  aim(eye: THREE.Vector3, flip: number | null, grow = 0) {
    this.cones.length = 0;
    if (!this.inside) return;
    for (const h of HOLES) {
      const q = h.map((v) => (flip === null ? v.clone() : v.clone().setY(2 * flip - v.y)));
      M.set(0, 0, 0);
      for (const v of q) M.addScaledVector(v, 0.25);
      if (grow) for (const v of q) v.add(A.copy(v).sub(M).setLength(grow));
      const out: THREE.Plane[] = [];
      for (let i = 0; i < 4; i++) {
        const n = A.copy(q[i])
          .sub(eye)
          .cross(Q.copy(q[(i + 1) % 4]).sub(eye));
        if (n.lengthSq() < 1e-9) continue;
        const p = new THREE.Plane().setFromNormalAndCoplanarPoint(n.clone().normalize(), eye);
        if (p.distanceToPoint(M) < 0) p.negate();
        out.push(p);
      }
      this.cones.push(out);
    }
  }
  /** 창 너머로 보일 수 있는 상자인지 */
  through(b: THREE.Box3) {
    return (
      !this.inside ||
      this.cones.some((c) =>
        c.every((p) => {
          Q.set(p.normal.x > 0 ? b.max.x : b.min.x, p.normal.y > 0 ? b.max.y : b.min.y, p.normal.z > 0 ? b.max.z : b.min.z);
          return p.distanceToPoint(Q) >= 0;
        }),
      )
    );
  }
  /** 눈에서 d 쪽으로 난 시선이 창을 지나는지 */
  ray(eye: THREE.Vector3, d: THREE.Vector3) {
    return !this.inside || this.cones.some((c) => c.every((p) => p.distanceToPoint(Q.copy(eye).add(d)) >= -0.02));
  }
  /** 창이 화면에 들어오는지 */
  shows(f: THREE.Frustum) {
    return !this.inside || HOLES.some((h) => f.intersectsBox(T.setFromPoints(h)));
  }
}
export const portal = new Portal();
/** 매장 건물 전체. 안에 있어도 언제나 보일 수 있다 */
export const SHELL = new THREE.Box3().setFromPoints(
  [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [P(x * 4.4, 0, z * 3.5), P(x * 4.4, 3.1, z * 3.5)])),
);
