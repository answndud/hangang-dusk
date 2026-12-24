import * as THREE from 'three';
import { params } from './core/params';
import { loadStatic } from './render/assemble';
import { createGround, lightMaps } from './render/ground';
import { Mirror } from './render/mirror';
import { Post } from './render/post';
import { createSky } from './render/sky';
import { noiseTexture, texturesReady, waveTexture } from './render/textures';
import { U, applyEvening, lutData } from './render/uniforms';
import { createWater } from './render/water';
import { evening } from './time/evening';
import { createFar } from './world/far';
import { SITE_ROT, VIEWS, WATER_Y, trainParamToZ, type View } from './world/layout';
import { Traffic } from './world/traffic';

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 색 변환은 post.ts가 맡는다
document.body.appendChild(renderer.domElement);

async function start() {
  const scene = new THREE.Scene(), site = new THREE.Group(); site.rotation.y = SITE_ROT; scene.add(site);
  U.uCloudTex.value = noiseTexture();
  applyEvening(evening(params.time ?? 15, lutData));

  const { group, ground: raw } = await loadStatic(); site.add(group);
  const far = createFar(); site.add(far); scene.add(createSky());
  const traffic = new Traffic(); site.add(traffic.group);
  const clock = params.clock ?? 0; U.uTime.value = clock; traffic.update(clock, params.train === null ? null : trainParamToZ(params.train));

  const gm = new Mirror(0, 0.75, 4), wm = new Mirror(WATER_Y, 0.5, 0), TAPS = 12;
  const ground = createGround(gm, raw.map((r, i) => lightMaps(r, i)), TAPS), water = createWater(wm, waveTexture(), TAPS); site.add(ground, water);
  const post = new Post(4);

  const c = params.cam, v: View = c?.length === 7 ? { name: '개발용', pos: [c[0], c[1], c[2]], look: [c[3], c[4], c[5]], fov: c[6] } : (VIEWS[params.view ?? 1] ?? VIEWS[1]);
  const camera = new THREE.PerspectiveCamera(v.fov, 1, 0.08, 9000);
  site.updateMatrixWorld(true);
  camera.position.copy(site.localToWorld(new THREE.Vector3(...v.pos))); camera.lookAt(site.localToWorld(new THREE.Vector3(...v.look)));
  const resize = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); post.setSize(s.x, s.y); gm.setSize(s.x, s.y); wm.setSize(s.x, s.y); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  const draw = () => {
    camera.updateMatrixWorld(); U.uCam.value.copy(camera.position).applyMatrix4(U.uSiteInv.value);
    gm.render(renderer, scene, camera, [ground, water]); wm.render(renderer, scene, camera, [ground, water]);
    renderer.setRenderTarget(post.rt); renderer.clear(); renderer.render(scene, camera); post.render(renderer);
  };
  await texturesReady(); resize(); draw(); draw();
  addEventListener('resize', () => { resize(); draw(); });
  (window as unknown as { __ready: boolean }).__ready = true;
}
void start();
