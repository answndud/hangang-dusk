import * as THREE from 'three';
import { lightLater, onDownload } from './core/assets';
import { GraphicsError, breathe, downloaded, failed, opened } from './core/boot';
import { type Params, params, parseParams } from './core/params';
import { Viewpoint } from './core/viewpoint';
import { Walker } from './core/walker';
import { doorway } from './render/borrow';
import { loadStatic } from './render/assemble';
import { Eye } from './render/batch';
import { DynamicScale, refreshPeriod } from './render/dynamic';
import { Foliage } from './render/foliage';
import { createGround, lightMaps, zoneTexture } from './render/ground';
import { setSignTexture } from './render/materials';
import { Mirror } from './render/mirror';
import type { Marks } from './render/perf';
import { Post } from './render/post';
import { portal } from './render/portal';
import { ROOM, captureRoom } from './render/room';
import { signTexture } from './render/signArt';
import { createSky } from './render/sky';
import { createSteam } from './render/steam';
import { noiseTexture, texturesReady, waveTexture } from './render/textures';
import { U, applyEvening, lutData } from './render/uniforms';
import { createWater } from './render/water';
import { Sound } from './sound/sound';
import { evening } from './time/evening';
import { Flow } from './time/flow';
import { type Quality, Ui } from './ui';
import { createWalkers } from './world/walkers';
import { StoreDoor } from './world/door';
import { createFar } from './world/far';
import { SHORE, SITE_ROT, VIEWS, WATER_Y, trainParamToZ, type View } from './world/layout';
import { Traffic } from './world/traffic';

/** 화질: scale 장면을 그리는 배율과 그 상한(백만 화소), out 화면에 내보내는 배율, 다중 표본, 바닥·강물 거울의 크기, 번짐 표본 수, 목표 프레임 */
const QUALITY = {
  high: { scale: 1.5, cap: 3.7, out: 2, msaa: 4, gmsaa: 4, gm: 0.75, wm: 0.5, taps: 12, fps: 30 },
  medium: { scale: 1.25, cap: 2.1, out: 1.25, msaa: 4, gmsaa: 4, gm: 0.6, wm: 0.36, taps: 8, fps: 60 },
  low: { scale: 0.8, cap: 1.4, out: 0.8, msaa: 0, gmsaa: 0, gm: 0.36, wm: 0.26, taps: 5, fps: 60 },
} as const;
/** 몇 픽셀보다 작은 조각을 빼는지: 본 화면, 바닥 거울, 강물 거울 */
const CUT = [1.2, 2.2, 3] as const;
function createRenderer() {
  try {
    const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace; // 색 변환은 post.ts가 맡는다
    document.body.prepend(r.domElement);
    return r;
  } catch (e) {
    throw new GraphicsError(String(e));
  }
}
const go = document.getElementById('go')!,
  fade = document.getElementById('fade')!;
const viewOf = (p: Params): View =>
  p.cam
    ? { name: '개발용', pos: [p.cam[0], p.cam[1], p.cam[2]], look: [p.cam[3], p.cam[4], p.cam[5]], fov: p.cam[6] }
    : (VIEWS[p.view ?? 1] ?? VIEWS[1]);

async function start() {
  if (params.still) document.body.classList.add('still');
  const renderer = createRenderer();
  const scene = new THREE.Scene(),
    site = new THREE.Group();
  site.rotation.y = SITE_ROT;
  scene.add(site);
  scene.matrixWorldAutoUpdate = false;
  await breathe(0.04);
  U.uCloudTex.value = noiseTexture();
  {
    const t = await signTexture();
    setSignTexture(t.signs, t.goods);
  }
  await breathe(0.12);
  const { group, ground: raw, look: lookStatic, relight } = await loadStatic();
  await breathe(0.5);
  const steam = createSteam(),
    far = createFar(),
    sky = createSky();
  site.add(group, steam, far);
  scene.add(sky);
  far.add(createWalkers());
  const traffic = new Traffic();
  site.add(traffic.group);
  const door = new StoreDoor();
  doorway.length = 0; // 문짝에 빛을 옮겼으니 원본은 놓아준다
  site.add(door.group);
  const view = new Viewpoint(),
    flow = new Flow(params.time ?? 15),
    camera = new THREE.PerspectiveCamera(43.5, 1, 0.08, 9000);
  let quality: Quality = params.quality && params.quality in QUALITY ? (params.quality as Quality) : params.still ? 'high' : 'medium',
    q = QUALITY[quality];
  const msaa = (n: number) => params.msaa ?? n,
    gm = new Mirror(0, q.gm, msaa(q.gmsaa), (_, z) => z < SHORE.edgeZ),
    wm = new Mirror(WATER_Y, q.wm, 0, (_, z) => z > SHORE.edgeZ);
  const maps = raw.map((r, i) => lightMaps(r, i)),
    zone = zoneTexture(),
    foliage = new Foliage(maps[0], zone);
  site.add(foliage.group);
  const ground = createGround(gm, maps, zone, q.taps),
    water = createWater(wm, waveTexture(), q.taps),
    hide: THREE.Object3D[] = [ground, water];
  site.add(ground, water);
  const post = new Post(msaa(q.msaa));
  post.setEffects(params.fx);
  scene.updateMatrixWorld(true);

  const eye = new Eye(),
    look = (cam: THREE.PerspectiveCamera, height: number, cut: number, flip: number | null = null) => {
      U.uViewH.value = height;
      eye.set(cam, height, cut, U.uSiteInv.value, site.matrixWorld, flip);
      const main = flip === null;
      lookStatic(eye, main && portal.near);
      traffic.look(eye);
      foliage.look(eye, main);
      door.look(eye);
      if (main) {
        const out = portal.shows(eye.frustum);
        steam.visible = far.visible = sky.visible = ground.visible = water.visible = out;
      } else steam.visible = far.visible = sky.visible = true;
    };
  const lookGm = (c: THREE.PerspectiveCamera, h: number) => look(c, h, CUT[1], 0),
    lookWm = (c: THREE.PerspectiveCamera, h: number) => look(c, h, CUT[2], WATER_Y);
  let dynamic = new DynamicScale(1 / q.fps, (k) => rescale(k));
  const rescale = (k: number) => {
    post.use(k);
    gm.use(k);
    wm.use(k);
  };
  /** 화면에 내보내는 크기와 장면을 그리는 크기는 따로다. 장면을 조금 작게 그리고 후처리에서 또렷하게 키운다. */
  const resize = () => {
    const dpr = quality === 'low' ? devicePixelRatio * q.out : devicePixelRatio,
      w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(dpr, q.out));
    renderer.setSize(w, h);
    const out = renderer.domElement,
      k = Math.min(params.scale ?? Math.min(dpr, q.scale), Math.sqrt((q.cap * 1e6) / (w * h)), out.width / w),
      a = Math.max(16, Math.round(w * k)),
      b = Math.max(16, Math.round(h * k));
    post.setSize(a, b, out.width);
    gm.setSize(a, b);
    wm.setSize(a, b);
    rescale(dynamic.scale);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const setQuality = (n: Quality) => {
    quality = n;
    q = QUALITY[n];
    dynamic.reset(1 / q.fps);
    gm.configure(q.gm, msaa(q.gmsaa));
    wm.configure(q.wm, 0);
    post.configure(msaa(q.msaa));
    for (const m of [ground, water]) {
      const t = m.material as THREE.ShaderMaterial;
      t.defines.TAPS = q.taps;
      t.needsUpdate = true;
    }
    resize();
  };
  const none: Marks = () => {};
  const draw = (dt: number, mark: Marks = none) => {
    view.apply(camera);
    U.uCam.value.copy(camera.position).applyMatrix4(U.uSiteInv.value);
    portal.update(U.uCam.value);
    ROOM.uShop.value = portal.blend; // 매장 안에서는 창 너머로 보이는 것만 그린다
    mark(0, true);
    gm.render(renderer, scene, camera, hide, lookGm);
    mark(0, false); // 바닥이나 강이 화면에 없으면 거울도 건너뛴다
    mark(1, true);
    wm.render(renderer, scene, camera, hide, lookWm);
    mark(1, false);
    mark(2, true);
    foliage.place(view.pos.x, view.pos.z, view.yaw);
    look(camera, post.used.h, CUT[0]);
    renderer.setRenderTarget(post.rt);
    renderer.render(scene, camera);
    mark(2, false);
    mark(3, true);
    post.render(renderer, dt);
    mark(3, false);
  };
  let shown = -1;
  const light = (m: number, step: number) => {
    if (m === shown || Math.abs(m - shown) < step) return;
    shown = m;
    applyEvening(evening(m, lutData));
  };
  /** 매개변수만으로 정해지는 한 장. 렌더링이 느려도 언제나 같은 그림이 나온다. */
  const still = (p: Params) => {
    const c = p.clock ?? 0;
    U.uTime.value = c;
    traffic.update(c, p.train === null ? null : trainParamToZ(p.train));
    light(p.time ?? 15, 0);
    view.set(viewOf(p));
    door.set(p.door ?? 0);
    post.setEffects(p.fx);
    draw(Infinity);
    draw(Infinity);
  };

  await breathe(0.66);
  view.set(viewOf(params));
  await texturesReady();
  await breathe(0.72);
  resize();
  applyEvening(evening(15, lutData));
  const room = () => captureRoom(renderer, scene, eye, U.uSiteInv.value, site.matrixWorld, group, lookStatic);
  room();
  if (!params.still) {
    // 시작하기 전에 셰이더를 모두 준비하고, 네 방향을 한 번씩 그려 텍스처와 버퍼도 올려 둔다. 걷다가 처음 보는 곳에서 멈추지 않게 한다
    await breathe(0.76);
    renderer.setRenderTarget(post.rt);
    await renderer.compileAsync(scene, camera);
    light(params.time ?? 15, 0);
    for (let i = 0; i < 4; i++) {
      view.yaw = (i * Math.PI) / 2;
      traffic.update(0, 20 + i * 40);
      draw(Infinity);
      await breathe(0.86 + i * 0.04);
    }
  }
  if (!params.still && !params.perf) dynamic = new DynamicScale(1 / q.fps, (k) => rescale(k), await refreshPeriod());
  still(params);
  addEventListener('resize', () => {
    resize();
    if (params.still) still(params);
  });
  const w = window as unknown as {
    __ready: boolean;
    __show: (s: string) => void;
    __state: () => unknown;
    __scale: (k: number) => void;
    __full: boolean;
  };
  w.__scale = rescale;
  w.__show = (s) => {
    still(parseParams(s));
    renderer.getContext().finish();
  };
  w.__ready = true;
  if (params.still) {
    opened(false);
    return;
  }
  if (params.perf) {
    const { measure } = await import('./render/perf'),
      px = (t: THREE.WebGLRenderTarget) => t.width * t.height,
      c = renderer.domElement;
    document.body.classList.add('open');
    go.textContent = '재는 중';
    let t = 0;
    (window as unknown as { __perf: unknown }).__perf = await measure(
      renderer,
      Object.keys(VIEWS).map(Number),
      (v) => still({ ...params, view: v, time: params.time ?? 15, train: params.train ?? 0.5 }),
      (mark) => {
        t += 1 / 60;
        U.uTime.value = t;
        draw(1 / 60, mark);
      },
      () => ({
        화면: `${c.width}x${c.height}`,
        장면: `${post.rt.width}x${post.rt.height}`,
        표본: post.rt.samples,
        '픽셀(백만)': +((px(post.rt) + px(gm.rt) + px(wm.rt) + c.width * c.height) / 1e6).toFixed(2),
      }),
    );
    go.textContent = '다 쟀습니다';
    still(params);
    return;
  }

  /** 미리보기로 열었으면 본 빛이 오는 대로 바꾼다. 걷는 중에 멈칫하지 않게 한 장에 몇 ms씩만 한다 */
  const brighten = async (swap: NonNullable<typeof relight>) => {
    let spent = 0;
    const { ground: fresh, steps } = swap(await lightLater()),
      next = () =>
        new Promise<void>((ok) => {
          const t = setTimeout(ok, 200); // 가려진 탭에서는 그리기가 오지 않는다
          requestAnimationFrame(() => {
            clearTimeout(t);
            ok();
          });
        });
    for (const s of steps) {
      const t = performance.now();
      s();
      if ((spent += performance.now() - t) < 4) continue;
      spent = 0;
      await next();
    }
    for (const [i, r] of fresh.entries()) {
      await next();
      lightMaps(r, i).forEach((t, k) => {
        maps[i][k].image.data = t.image.data;
        maps[i][k].needsUpdate = true;
      });
    }
    await next();
    // 매장 그림은 처음 찍을 때와 같은 조건(바깥에서, 15분)으로 다시 찍는다
    portal.inside = false;
    ROOM.uShop.value = 0;
    applyEvening(evening(15, lutData));
    room();
    shown = -1;
    w.__full = true;
  };
  w.__full = !relight;
  if (relight) void brighten(relight);

  const fixed = params.view !== null || params.time !== null || params.train !== null || params.cam !== null;
  const walker = new Walker(view, renderer.domElement, () => ui.wake()),
    sound = new Sound(),
    ui = new Ui(flow, quality, sound, {
      start: () => {
        walker.enabled = true;
        walker.lock();
        flow.playing = true;
      },
      quality: setQuality,
    });
  walker.onStep = (speed) => sound.step(speed);
  for (const e of ['keydown', 'mousedown', 'click']) addEventListener(e, () => sound.unlock());
  if (fixed) walker.enabled = true;
  opened(!fixed);
  w.__state = () => ({
    minutes: flow.minutes,
    playing: flow.playing,
    x: view.pos.x,
    y: view.pos.y,
    z: view.pos.z,
    inside: door.inside,
    door: door.open,
    yaw: view.yaw,
    pitch: view.pitch,
    clock,
    quality,
    scale: dynamic.scale,
    sound: sound.state,
  });
  let clock = params.clock ?? 0,
    last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(),
      real = (now - last) / 1000,
      dt = Math.min(real, 0.1);
    last = now;
    if (!fixed && !document.hidden) dynamic.tick(real);
    clock += dt;
    U.uTime.value = clock;
    flow.update(dt);
    light(flow.minutes, flow.playing ? 0.04 : 0);
    fade.style.opacity = String(1 - flow.light);
    walker.update(dt);
    door.update(dt, view.pos.x, view.pos.z);
    sound.update(SHORE.edgeZ - view.pos.z, door.inside ? 1 - door.open * 0.35 : 0, () => traffic.heard(view.pos.x, view.pos.z), view.pos.z);
    ui.update(dt);
    traffic.update(clock, params.train === null ? null : trainParamToZ(params.train));
    draw(dt);
  });
}
onDownload(downloaded);
start().catch(failed);
