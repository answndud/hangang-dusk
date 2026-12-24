import * as THREE from 'three';
import { type Params, params, parseParams } from './core/params';
import { Viewpoint } from './core/viewpoint';
import { Walker } from './core/walker';
import { loadStatic } from './render/assemble';
import { createGround, lightMaps } from './render/ground';
import { setSignTexture } from './render/materials';
import { Mirror } from './render/mirror';
import { Post } from './render/post';
import { signTexture } from './render/signArt';
import { createSky } from './render/sky';
import { createSteam } from './render/steam';
import { noiseTexture, texturesReady, waveTexture } from './render/textures';
import { U, applyEvening, lutData } from './render/uniforms';
import { createWater } from './render/water';
import { evening } from './time/evening';
import { Flow } from './time/flow';
import { type Quality, Ui } from './ui';
import { createFar } from './world/far';
import { SITE_ROT, VIEWS, WATER_Y, trainParamToZ, type View } from './world/layout';
import { Traffic } from './world/traffic';

/** 화질: 화면 배율 상한, 다중 표본, 바닥·강물 거울의 크기, 번짐 표본 수 */
const QUALITY = { high: { dpr: 2, msaa: 4, gm: 0.75, wm: 0.5, taps: 12 }, medium: { dpr: 1.25, msaa: 4, gm: 0.5, wm: 0.36, taps: 8 }, low: { dpr: 0.8, msaa: 0, gm: 0.36, wm: 0.26, taps: 5 } } as const;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 색 변환은 post.ts가 맡는다
document.body.prepend(renderer.domElement);
const go = document.getElementById('go') as HTMLButtonElement, fade = document.getElementById('fade')!;
const viewOf = (p: Params): View => (p.cam ? { name: '개발용', pos: [p.cam[0], p.cam[1], p.cam[2]], look: [p.cam[3], p.cam[4], p.cam[5]], fov: p.cam[6] } : (VIEWS[p.view ?? 1] ?? VIEWS[1]));

async function start() {
  const scene = new THREE.Scene(), site = new THREE.Group(); site.rotation.y = SITE_ROT; scene.add(site); scene.matrixWorldAutoUpdate = false;
  U.uCloudTex.value = noiseTexture(); setSignTexture(await signTexture());
  const { group, ground: raw } = await loadStatic(); site.add(group, createSteam(), createFar()); scene.add(createSky());
  const traffic = new Traffic(); site.add(traffic.group);
  const view = new Viewpoint(), flow = new Flow(params.time ?? 15), camera = new THREE.PerspectiveCamera(43.5, 1, 0.08, 9000);
  let quality: Quality = params.quality && params.quality in QUALITY ? (params.quality as Quality) : params.still ? 'high' : 'medium', q = QUALITY[quality];
  const gm = new Mirror(0, q.gm, q.msaa), wm = new Mirror(WATER_Y, q.wm, 0), hide: THREE.Object3D[] = [];
  const ground = createGround(gm, raw.map((r, i) => lightMaps(r, i)), q.taps), water = createWater(wm, waveTexture(), q.taps); site.add(ground, water); hide.push(ground, water);
  const post = new Post(q.msaa); post.setEffects(params.fx); scene.updateMatrixWorld(true);

  const resize = () => { renderer.setPixelRatio(Math.min(devicePixelRatio * (quality === 'low' ? q.dpr : 1), q.dpr)); renderer.setSize(innerWidth, innerHeight); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); post.setSize(s.x, s.y); gm.setSize(s.x, s.y); wm.setSize(s.x, s.y); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  const setQuality = (n: Quality) => { quality = n; q = QUALITY[n]; gm.configure(q.gm, q.msaa); wm.configure(q.wm, 0); post.configure(q.msaa); for (const m of [ground, water]) { const t = m.material as THREE.ShaderMaterial; t.defines.TAPS = q.taps; t.needsUpdate = true; } resize(); };
  const fwd = new THREE.Vector3();
  const draw = (dt: number) => {
    view.apply(camera); U.uCam.value.copy(camera.position).applyMatrix4(U.uSiteInv.value);
    gm.render(renderer, scene, camera, hide); camera.getWorldDirection(fwd).transformDirection(U.uSiteInv.value); if (fwd.z > -0.8) wm.render(renderer, scene, camera, hide); // 강을 등지면 강물 거울을 건너뛴다
    renderer.setRenderTarget(post.rt); renderer.clear(); renderer.render(scene, camera); post.render(renderer, dt);
  };
  let shown = -1; const light = (m: number, step: number) => { if (Math.abs(m - shown) < step) return; shown = m; applyEvening(evening(m, lutData)); };
  /** 매개변수만으로 정해지는 한 장. 렌더링이 느려도 언제나 같은 그림이 나온다. */
  const still = (p: Params) => { const c = p.clock ?? 0; U.uTime.value = c; traffic.update(c, p.train === null ? null : trainParamToZ(p.train)); light(p.time ?? 15, 0); view.set(viewOf(p)); post.setEffects(p.fx); draw(Infinity); draw(Infinity); };

  view.set(viewOf(params)); await texturesReady(); resize(); still(params);
  addEventListener('resize', () => { resize(); if (params.still) still(params); });
  const w = window as unknown as { __ready: boolean; __show: (s: string) => void; __state: () => unknown }; w.__show = (s) => { still(parseParams(s)); renderer.getContext().finish(); }; w.__ready = true;
  if (params.still) return;

  const fixed = params.view !== null || params.time !== null || params.train !== null || params.cam !== null;
  const walker = new Walker(view, renderer.domElement, () => ui.wake()), ui = new Ui(flow, quality, { start: () => { walker.enabled = true; walker.lock(); flow.playing = true; }, quality: setQuality });
  if (fixed) walker.enabled = true; else { ui.welcome(); go.disabled = false; go.textContent = '걷기 시작'; }
  w.__state = () => ({ minutes: flow.minutes, playing: flow.playing, x: view.pos.x, z: view.pos.z, yaw: view.yaw, clock, quality });
  let clock = params.clock ?? 0, last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1); last = now; clock += dt; U.uTime.value = clock;
    flow.update(dt); light(flow.minutes, flow.playing ? 0.04 : 0); fade.style.opacity = String(1 - flow.light); walker.update(dt); ui.update(dt);
    traffic.update(clock, params.train === null ? null : trainParamToZ(params.train)); draw(dt);
  });
}
start().catch((e) => { console.error(e); go.textContent = '이 브라우저에서는 열 수 없습니다'; document.getElementById('start')!.hidden = false; });
