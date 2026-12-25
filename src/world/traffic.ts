/** 움직이는 것: 전동차 편성과 위층의 드문드문한 차량. 모두 장면 시계 하나로 자리가 정해진다. */
import * as THREE from 'three';
import { rng } from '../core/rng';
import { dynamicMeshes } from '../render/assemble';
import type { Eye, Sorted } from '../render/batch';
import { U } from '../render/uniforms';
import type { Heard } from '../sound/around';
import { GLOW, Geo, rgb } from './geo';
import { BRIDGE as B, TRAIN, TRAIN_LEN } from './layout';
import { type CarKind, carGeo, insideBake, outsideBake } from './train';
import { type TrainState, trackAt, trainsAt } from './track';

const KINDS: CarKind[] = ['head', 'tail', 'midA', 'midB'];
const FORMATION = (dir: 1 | -1): CarKind[] => {
  const f: CarKind[] = ['tail', 'midA', 'midB', 'midA', 'midB', 'midB', 'midA', 'head'];
  return dir > 0 ? f : [...f].reverse();
};
const MAX = 4;
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(1, 1, 1),
  E = new THREE.Euler(),
  LINE = new THREE.Box3();

export class Traffic {
  readonly group = new THREE.Group();
  private cars = new Map<CarKind, THREE.InstancedMesh[]>();
  private road: THREE.InstancedMesh[] = [];
  private sorted: Sorted[] = [];
  private spans: [number, number, number][] = [];
  private lanes: { x: number; v: number; phase: number; big: boolean }[] = [];
  constructor() {
    for (const k of KINDS) {
      const c = carGeo(k),
        src = [...dynamicMeshes(c.out, outsideBake), ...dynamicMeshes(c.inside, insideBake)],
        n = k === 'head' || k === 'tail' ? MAX : MAX * 3;
      this.cars.set(
        k,
        src.map((s) => {
          const m = s.mesh,
            i = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, n);
          this.sorted.push(s);
          i.frustumCulled = false;
          i.count = 0;
          this.group.add(i);
          return i;
        }),
      );
    }
    // 위층 차량: 지붕 윤곽과 등만 보인다
    const g = new Geo();
    g.use('metal', rgb(0x24262b));
    g.box(1.8, 0.62, 4.4, 0, 0.72, 0);
    g.box(1.6, 0.55, 2.4, 0, 1.28, -0.2);
    g.glow(GLOW.always, 9, rgb(0xfff0d8), () => {
      for (const s of [-1, 1]) g.box(0.34, 0.16, 0.04, s * 0.66, 0.78, 2.21);
    });
    g.glow(GLOW.always, 3.2, rgb(0xff2014), () => {
      for (const s of [-1, 1]) g.box(0.36, 0.13, 0.04, s * 0.68, 0.86, -2.21);
    });
    const r = rng(99),
      N = 34;
    for (let i = 0; i < N; i++) {
      const south = i % 2 === 0,
        lane = Math.floor(r() * 3);
      this.lanes.push({
        x: (south ? -1 : 1) * (2.4 + lane * 3.4),
        v: (south ? 1 : -1) * (15 + r() * 5 - lane),
        phase: r() * 1500,
        big: r() < 0.12,
      });
    }
    this.road = dynamicMeshes(g, outsideBake).map((s) => {
      const m = new THREE.InstancedMesh(s.mesh.geometry, s.mesh.material as THREE.Material, N);
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    });
    this.group.position.x = B.x;
  }
  /** fixed를 주면 그 자리에 한 편성만 세운다 */
  update(clock: number, fixed: number | null) {
    const list: TrainState[] = fixed === null ? trainsAt(clock) : [{ dir: -1, s: fixed, off: B.trackX, id: 0 }],
      n: Record<CarKind, number> = { head: 0, tail: 0, midA: 0, midB: 0 };
    S.set(1, 1, 1);
    this.spans.length = 0;
    for (const t of list) this.spans.push([t.s - TRAIN_LEN / 2, t.s + TRAIN_LEN / 2, t.id]);
    list.forEach((t, i) => {
      FORMATION(t.dir).forEach((k, c) => {
        const s = t.s - TRAIN_LEN / 2 + (c + 0.5) * TRAIN.carLen,
          a = trackAt(s - 6.9, t.off),
          b = trackAt(s + 6.9, t.off),
          h = Math.atan2(b.x - a.x, b.z - a.z);
        // 거의 보이지 않을 만큼의 흔들림
        const w = Math.sin(clock * 5.3 + c * 1.9 + i) * 0.0016 + Math.sin(clock * 2.1 + c) * 0.0012;
        P.set((a.x + b.x) / 2, B.railY + Math.abs(w) * 0.8, (a.z + b.z) / 2);
        Q.setFromEuler(E.set(0, h + (t.dir > 0 ? 0 : Math.PI) + (k === 'tail' ? Math.PI : 0), w, 'YXZ')); // 꼬리 칸은 뒤를 본다
        if (k === 'midA' || k === 'midB' || k === 'head' || k === 'tail') {
          M.compose(P, Q, S);
          for (const m of this.cars.get(k)!) m.setMatrixAt(n[k], M);
          n[k]++;
        }
      });
    });
    for (const [k, ms] of this.cars)
      for (const m of ms) {
        m.count = n[k];
        m.instanceMatrix.needsUpdate = true;
      }
    for (let i = 0; i < U.uTrain.value.length; i++) {
      const t = list[i];
      if (t && t.s > -150) U.uTrain.value[i].set(t.s - TRAIN_LEN / 2, t.s + TRAIN_LEN / 2, B.x + t.off, 1.35);
      else U.uTrain.value[i].set(-9999, -9998, 0, 0);
    }
    this.lanes.forEach((l, i) => {
      const s = ((((l.phase + l.v * clock) % 1500) + 1500) % 1500) - 390,
        a = trackAt(s, l.x); // 다리 양 끝 밖에서만 되돌아간다
      P.set(a.x, B.roadY + 0.02, a.z);
      Q.setFromEuler(E.set(0, a.heading * -1 + (l.v > 0 ? 0 : Math.PI), 0));
      S.set(l.big ? 1.3 : 1, l.big ? 2.0 : 1, l.big ? 2.2 : 1);
      M.compose(P, Q, S);
      for (const m of this.road) m.setMatrixAt(i, M);
    });
    for (const m of this.road) m.instanceMatrix.needsUpdate = true;
  }
  /** x, z(현장 좌표)에서 들리는 편성들 */
  heard(x: number, z: number): Heard[] {
    return this.spans
      .map(([from, to, id]) => {
        const dz = Math.max(from - z, 0, z - to);
        return { id, from, to, dist: Math.hypot(x - B.x, B.railY, dz) };
      })
      .filter((t) => t.dist < 420);
  }
  /** 눈에서 가장 가까운 편성까지의 거리로 전동차의 세부를 고르고, 화면에 없으면 그리지 않는다 */
  look(eye: Eye) {
    let near = 1e9;
    for (const [a, b] of this.spans) {
      if (b > -60) (LINE.min.set(B.x - 4, B.railY, a), LINE.max.set(B.x + 4, B.railY + 5, b));
      else (LINE.min.set(B.x - 5, B.railY, a), LINE.max.set(B.x + 200, B.railY + 5, b + 45));
      if (eye.sees(LINE)) near = Math.min(near, LINE.distanceToPoint(eye.pos));
    }
    for (const ms of this.cars.values()) for (const m of ms) m.visible = near < 1e9 && m.count > 0;
    const min = eye.minSize(near);
    for (const s of this.sorted) s.look(min);
  }
}
