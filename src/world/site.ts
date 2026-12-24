/** 걸어 다니는 구역: 편의점, 앞마당, 산책로 시설. 현장 좌표를 그대로 쓴다. (바닥면 자체는 render/ground.ts) */
import { GLOW, Geo, rgb, v3, type Chunk, type Light } from './geo';
import { SHORE, STORE, WATER_Y } from './layout';
import { rng } from '../core/rng';

const WOOD = rgb(0x8a6a50), DARK = rgb(0x33363c), GALV = rgb(0x8d9196), PANEL = rgb(0xb9bbbd);

/** 로컬 +Z가 정면 */
function store(g: Geo, lights: Light[]) {
  const { w, d, h } = STORE, warm = rgb(0xffe9c8);
  const world = (x: number, y: number, z: number) => v3(STORE.x + x * Math.cos(STORE.rot) + z * Math.sin(STORE.rot), y, STORE.z - x * Math.sin(STORE.rot) + z * Math.cos(STORE.rot));
  const out = v3(Math.sin(STORE.rot), 0, Math.cos(STORE.rot)), side = v3(Math.cos(STORE.rot), 0, -Math.sin(STORE.rot));
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => {
    g.use('conc', rgb(0x8d8983)); g.box(w + 0.5, 0.16, d + 0.9, 0, 0.08, 0.1, { seg: 0.7 }, 'b');
    g.use('paint', PANEL);
    g.box(w, h - 3.05, d, 0, 3.05 + (h - 3.05) / 2, 0, { seg: 0.8 }); g.box(0.16, 2.9, d, -w / 2 + 0.08, 1.6, 0, { seg: 0.8 }, 'b'); g.box(0.16, 2.9, d, w / 2 - 0.08, 1.6, 0, { seg: 0.8 }, 'b'); g.box(w, 2.9, 0.16, 0, 1.6, -d / 2 + 0.08, { seg: 0.8 }, 'b');
    g.use('floor', rgb(0xb8b4aa)); g.box(w - 0.3, 0.02, d - 0.2, 0, 0.17, 0, { seg: 0.7 }, 'b');
    for (let i = 0; i < 4; i++) { const x = -3 + i * 2; g.use('paint', rgb(0xd8d4cc)); g.box(1.0, 1.5, 0.45, x, 0.92, -0.4, { seg: 0.4 }); g.box(1.0, 1.9, 0.4, x, 1.1, -2.9, { seg: 0.4 }); }
    g.use('metal', DARK); for (let i = 0; i <= 5; i++) g.box(0.06, 2.75, 0.1, -w / 2 + 0.2 + (i * (w - 0.4)) / 5, 1.55, d / 2 - 0.15, {}, 'bt'); g.box(w, 0.08, 0.12, 0, 2.95, d / 2 - 0.15);
    g.box(w + 0.3, 0.1, 1.5, 0, 3.12, d / 2 + 0.72, { seg: 0.7 });
    g.glow(GLOW.store, 1.9, warm, () => { for (const z of [-2, 0, 2]) g.box(w - 1.4, 0.04, 0.25, 0, 2.98, z); });
    g.glow(GLOW.store, 0.95, rgb(0xcfe9f2), () => g.box(6.0, 0.7, 0.14, -0.6, 3.72, d / 2 + 0.1));
    g.glow(GLOW.store, 0.7, rgb(0xffd9a0), () => g.box(1.5, 0.95, 0.03, -2.6, 5.1, d / 2 + 0.02));
    g.use('glass', [1, 1, 1]); g.quad(v3(-w / 2 + 0.2, 0.2, d / 2 - 0.12), v3(w / 2 - 0.2, 0.2, d / 2 - 0.12), v3(w / 2 - 0.2, 2.92, d / 2 - 0.12), v3(-w / 2 + 0.2, 2.92, d / 2 - 0.12));
    g.use('metal', GALV); for (let i = 0; i < 16; i++) g.box(1.0, 0.05, 0.28, w / 2 + 0.55, 0.2 + i * 0.2, d / 2 - 0.6 - i * 0.28, { seg: 0.5 });
  });
  // 천장 등이 실내와 유리 너머로 내는 빛
  for (const z of [-2, 0, 2]) lights.push({ basis: 'store', pos: world(0, 2.93, z), dir: v3(0, -1, 0), power: 1.9, n: 1, rect: [side.clone().multiplyScalar(w - 1.4), out.clone().multiplyScalar(0.7)], range: 40 });
  lights.push({ basis: 'store', pos: world(-0.6, 3.72, d / 2 + 0.2), dir: out.clone(), power: 0.95, n: 1, rect: [side.clone().multiplyScalar(6), v3(0, 0.7, 0)], range: 40 });
  // 차양 아래 매입등
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => g.glow(GLOW.store, 4, warm, () => { for (let i = 0; i < 4; i++) g.box(0.16, 0.02, 0.16, -3.3 + i * 2.2, 3.06, d / 2 + 0.85, {}, 't'); }));
  for (let i = 0; i < 4; i++) lights.push({ basis: 'store', pos: world(-3.3 + i * 2.2, 3.0, d / 2 + 0.85), dir: v3(0, -1, 0), power: 2.6, n: 1.5, range: 25 });
}

function table(g: Geo, x: number, z: number, r: number) {
  g.at(x, 0, z, r, () => {
    g.use('wood', WOOD);
    for (let i = 0; i < 5; i++) g.box(1.8, 0.045, 0.145, 0, 0.75, -0.31 + i * 0.155, { seg: 0.45 });
    for (const s of [-1, 1]) { for (const k of [0, 1]) g.box(1.8, 0.045, 0.14, 0, 0.45, s * (0.62 + k * 0.15), { seg: 0.45 }); for (const q of [-0.62, 0.62]) g.strut(v3(q, 0, s * 0.62), v3(q, 0.73, s * 0.22), 0.05, 0.1, 0.05, 0.1, v3(1, 0, 0), { seg: 0.4 }); }
    for (const q of [-0.62, 0.62]) { g.box(0.05, 0.1, 1.55, q, 0.38, 0, { seg: 0.4 }); g.box(0.05, 0.08, 0.7, q, 0.69, 0, { seg: 0.4 }); }
    g.use('metal', GALV); g.cyl(0.024, 0.024, 2.5, 0, 0, 0, 8, { seg: 0.4 });
    g.use('paint', rgb(0x9c4a3c)); g.cyl(0.15, 0.045, 1.35, 0, 1.12, 0, 10, { seg: 0.3 });
  });
}

function promenade(g: Geo, lights: Light[]) {
  g.use('metal', rgb(0x3a3d42));
  for (let x = -112; x <= 60; x += 2) g.cyl(0.038, 0.038, 1.12, x, 0, SHORE.railZ, 8, {}, false);
  for (const y of [0.42, 0.76, 1.1]) for (let x = -112; x < 60; x += 6) g.tube([v3(x, y, SHORE.railZ), v3(x + 6, y, SHORE.railZ)], y > 1 ? 0.034 : 0.022, 7);
  for (const [x, z] of [[-36, 18.3], [-62, 18.3], [-86, 18.3], [8, 18.3], [32, 18.3], [-24, -9], [-58, -12]] as const) {
    g.use('metal', DARK); g.cyl(0.085, 0.055, 5, x, 0, z, 12, { seg: 1 }, false); g.cyl(0.16, 0.13, 0.35, x, 0, z, 12);
    g.tube([v3(x, 5, z), v3(x, 5.15, z - 0.05), v3(x, 5.22, z - 0.35), v3(x, 5.24, z - 0.75)], 0.035, 7); g.box(0.24, 0.07, 0.55, x, 5.23, z - 0.95);
    g.glow(GLOW.park, 8, rgb(0xffe2b0), () => g.box(0.18, 0.02, 0.42, x, 5.185, z - 0.95, {}, 't'));
    lights.push({ basis: 'park', pos: v3(x, 5.15, z - 0.95), dir: v3(0, -1, 0), power: 7, n: 1.3, range: 30 });
  }
  // 호안: 비탈에 쌓은 돌
  g.use('conc', rgb(0x8d8983)); g.box(190, 0.3, 0.5, -30, -0.13, SHORE.edgeZ - 0.05, { seg: 1.5 }, 'b');
  const r = rng(11);
  g.use('rock', rgb(0x6b6660)); g.quad(v3(-125, WATER_Y - 0.8, SHORE.toeZ + 1.6), v3(65, WATER_Y - 0.8, SHORE.toeZ + 1.6), v3(65, -0.25, SHORE.edgeZ + 0.1), v3(-125, -0.25, SHORE.edgeZ + 0.1), { seg: 1.5 });
  for (let i = 0; i < 1500; i++) {
    const x = -120 + r() * 180, t = r(), s = 0.28 + r() * 0.5, y = -0.3 - t * (-WATER_Y + 0.4), z = SHORE.edgeZ + 0.3 + t * (SHORE.toeZ + 1 - SHORE.edgeZ), k = 0.7 + r() * 0.5;
    const j = () => 0.5 * s * (0.62 + r() * 0.5), c = rgb(0x77726b).map((v) => v * k) as [number, number, number];
    g.at(x, y, z, r() * 6.3, () => g.hexa([v3(-j(), -j(), -j()), v3(j(), -j(), -j()), v3(j(), -j(), j()), v3(-j(), -j(), j()), v3(-j(), j() * 0.8, -j()), v3(j(), j() * 0.8, -j()), v3(j(), j() * 0.8, j()), v3(-j(), j() * 0.8, j())], { col: c }, 'b'), (r() - 0.5) * 0.9, (r() - 0.5) * 0.9);
  }
}

export function siteChunk(): Chunk {
  const geo = new Geo(), lights: Light[] = [];
  store(geo, lights);
  table(geo, -36.6, 6.6, 1.35); table(geo, -35.2, 9.7, 1.5); table(geo, -37.6, 12.0, 1.25);
  promenade(geo, lights);
  return { name: 'site', geo, z: [0], bakeAt: 0, lights };
}
