/** 눈의 위치와 시선. 입력과 무관하므로 걷기 말고 다른 것(예: 자동 카메라)도 이 값만 바꾸면 된다. 좌표는 현장 좌표. */
import * as THREE from 'three';
import { SITE_ROT, type View } from '../world/layout';

export class Viewpoint {
  readonly pos = new THREE.Vector3();
  yaw = 0; // 0이면 -Z를 본다
  pitch = 0;
  roll = 0;
  fov = 43.5;
  readonly offset = new THREE.Vector3(); // 발걸음 흔들림
  private static Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), SITE_ROT);
  set(v: Pick<View, 'pos' | 'look' | 'fov'>) {
    this.pos.set(...v.pos);
    const d = new THREE.Vector3(...v.look).sub(this.pos).normalize();
    this.yaw = Math.atan2(-d.x, -d.z);
    this.pitch = Math.asin(d.y);
    this.roll = 0;
    this.fov = v.fov;
    this.offset.set(0, 0, 0);
  }
  apply(cam: THREE.PerspectiveCamera) {
    cam.position.copy(this.pos).add(this.offset).applyQuaternion(Viewpoint.Q);
    cam.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ')).premultiply(Viewpoint.Q);
    if (cam.fov !== this.fov) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }
}
