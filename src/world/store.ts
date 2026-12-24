/** 물결편의점. 로컬 +Z가 정면(동쪽 광장), 로컬 -X가 강 쪽. 상호와 상품은 지어낸 것이다. */
import { rng } from '../core/rng';
import { clerk } from './clerk';
import { GLOW, Geo, rgb, v3, type Light } from './geo';
import { STORE } from './layout';

const DARK = rgb(0x2c2f34), GALV = rgb(0x9a9ea2), PANEL = rgb(0xa9adb0), WHITE = rgb(0xe6e4dc), WARM = rgb(0xffe9c8), F = 0.18; // 실내 바닥 높이

export function store(g: Geo, lights: Light[]) {
  const { w, d, h } = STORE, W = w / 2, D = d / 2, r = rng(404);
  const world = (x: number, y: number, z: number) => v3(STORE.x + x * Math.cos(STORE.rot) + z * Math.sin(STORE.rot), y, STORE.z - x * Math.sin(STORE.rot) + z * Math.cos(STORE.rot));
  const out = v3(Math.sin(STORE.rot), 0, Math.cos(STORE.rot)), side = v3(Math.cos(STORE.rot), 0, -Math.sin(STORE.rot));
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => { shell(g, W, D, h); inside(g, W, D, r); front(g, W, D); outside(g, W, D, h); upstairs(g, W, D, r); });
  upstairsLights(W, D, (x, y, z, dir, power, n, range) => lights.push({ basis: 'store', pos: world(x, y, z), dir: side.clone().multiplyScalar(dir[0]).addScaledVector(out, dir[2]).add(v3(0, dir[1], 0)).normalize(), power, n, range }));
  // 천장 등, 냉장고 등, 간판과 차양 아래 등
  for (const z of [-2.1, 0, 2.1]) lights.push({ basis: 'store', pos: world(0, 2.93, z), dir: v3(0, -1, 0), power: 1.9, n: 1, rect: [side.clone().multiplyScalar(w - 1.4), out.clone().multiplyScalar(0.7)], range: 40 });
  lights.push({ basis: 'store', pos: world(-0.7, 3.72, D + 0.24), dir: out.clone(), power: 0.55, n: 1, rect: [side.clone().multiplyScalar(6), v3(0, 0.7, 0)], range: 40 });
  lights.push({ basis: 'store', pos: world(-2.1, 1.5, -2.55), dir: out.clone(), power: 0.7, n: 1, rect: [side.clone().multiplyScalar(4), v3(0, 1.8, 0)], range: 12 });
  g.at(STORE.x, 0, STORE.z, STORE.rot, () => g.glow(GLOW.store, 4, WARM, () => { for (let i = 0; i < 4; i++) g.box(0.16, 0.02, 0.16, -3.3 + i * 2.2, 3.055, D + 0.85, {}, 't'); }));
  for (let i = 0; i < 4; i++) lights.push({ basis: 'store', pos: world(-3.3 + i * 2.2, 3.0, D + 0.85), dir: v3(0, -1, 0), power: 7, n: 1.2, range: 30 });
}

function shell(g: Geo, W: number, D: number, h: number) {
  const w = W * 2, d = D * 2, y0 = 3.05;
  g.use('conc', rgb(0x8d8983)); g.box(w + 0.5, 0.16, d + 0.9, 0, 0.08, 0.1, { seg: 0.6 }, 'b');
  g.use('paint', PANEL);
  // 2층은 창을 뚫은 외벽: 정면에 창 넷
  const win = [[0.45, 1.25], [1.35, 2.15], [2.25, 3.05], [3.15, 3.95]], a = 4.42, b = 5.42;
  g.box(w, a - y0, 0.14, 0, (a + y0) / 2, D - 0.07, { seg: 0.4 }); g.box(w, h - b, 0.14, 0, (h + b) / 2, D - 0.07, { seg: 0.2 });
  let x = -W; for (const [p, q] of [...win, [W, W]]) { g.box(p - x, b - a, 0.14, (p + x) / 2, (a + b) / 2, D - 0.07, { seg: 0.4 }); x = q; }
  g.use('panel', PANEL); // 옆벽과 뒷벽은 골판
  g.box(0.14, h - y0, d, -W + 0.07, (h + y0) / 2, 0, { seg: 0.7 }); g.box(0.14, h - y0, d, W - 0.07, (h + y0) / 2, 0, { seg: 0.7 }); g.box(w, h - y0, 0.14, 0, (h + y0) / 2, -D + 0.07, { seg: 0.7 }); g.use('paint', PANEL); g.box(w, 0.12, d, 0, h - 0.2, 0, { seg: 0.9 }); g.use('panel', PANEL);
  g.box(0.16, 2.9, d, -W + 0.08, 1.6, 0, { seg: 0.6 }, 'b'); g.box(0.16, 2.9, d, W - 0.08, 1.6, 0, { seg: 0.6 }, 'b'); g.box(w, 2.9, 0.16, 0, 1.6, -D + 0.08, { seg: 0.6 }, 'b');
  g.use('paint', WHITE); g.box(w, 0.1, d, 0, 3.02, 0, { seg: 0.7 }); // 천장
  // 2층 창: 안쪽은 불 켜진 식당
  for (const [i, [p, q]] of win.entries()) {
    g.use('metal', DARK); for (const e of [p, q]) g.box(0.05, b - a, 0.18, e, (a + b) / 2, D - 0.06); for (const e of [a, b]) g.box(q - p, 0.05, 0.18, (p + q) / 2, e, D - 0.06); g.box(0.03, b - a, 0.05, (p + q) / 2, (a + b) / 2, D - 0.06);
    g.use('cloth', rgb(0xcdb993)); const roll = [0.34, 0.12, 0.12, 0.22][i]; g.box(q - p - 0.07, roll, 0.012, (p + q) / 2, b - roll / 2, D - 0.17, { seg: 0.3 }); g.box(q - p - 0.06, 0.025, 0.025, (p + q) / 2, b - roll, D - 0.17); // 말아 올린 가림천
    g.use('glass', [1, 1, 1]); g.quad(v3(p, a, D - 0.05), v3(q, a, D - 0.05), v3(q, b, D - 0.05), v3(p, b, D - 0.05));
  }
  // 외벽 패널 이음과 물끊기, 지붕 턱
  g.use('metal', rgb(0x7d8184)); for (let q = -W; q <= W + 0.01; q += 1.1) for (const s of [-1, 1]) if (s < 0 || q < 0.4) g.box(0.025, h - y0, 0.02, q, (h + y0) / 2, s * (D + 0.004)); for (let q = -D; q <= D + 0.01; q += 1.1) for (const s of [-1, 1]) { g.box(0.02, h - y0, 0.025, s * (W + 0.004), (h + y0) / 2, q); g.box(0.02, 2.8, 0.025, s * (W + 0.004), 1.6, q); }
  g.box(w + 0.16, 0.14, 0.16, 0, h, D); g.box(w + 0.16, 0.14, 0.16, 0, h, -D); g.box(0.16, 0.14, d, W, h, 0); g.box(0.16, 0.14, d, -W, h, 0); g.box(w + 0.1, 0.06, d + 0.1, 0, 3.07, 0);
}

/** 선반 한 면에 상품을 채운다. dir은 바라보는 쪽(로컬 ±Z) */
function shelf(g: Geo, r: () => number, x0: number, x1: number, z: number, dir: 1 | -1, hs: number[], dep: number, kind: 'pack' | 'box' | 'cup' | 'can') {
  g.use('paint', WHITE); for (const y of hs) g.box(x1 - x0, 0.025, dep, (x0 + x1) / 2, F + y, z + (dir * dep) / 2);
  g.use('paint', rgb(0xe8d48a)); for (const y of hs) g.box(x1 - x0, 0.035, 0.008, (x0 + x1) / 2, F + y - 0.005, z + dir * (dep + 0.004));
  hs.forEach((y, k) => {
    let id = Math.floor(r() * 12), left = 2 + Math.floor(r() * 3); const step = kind === 'pack' ? 0.17 : kind === 'box' ? 0.15 : kind === 'cup' ? 0.125 : 0.075;
    for (let x = x0 + step * 0.6; x < x1 - step * 0.4; x += step) {
      if (left-- <= 0) { id = Math.floor(r() * 12); left = 2 + Math.floor(r() * 4); } if (r() < 0.05) continue; // 빈자리
      const zf = z + dir * (dep - 0.05 - r() * 0.03), yy = F + y + 0.013;
      if (kind === 'pack') { // 봉지는 크기가 제각각이고 조금씩 삐뚤고, 더러 앞으로 기운다
        const wd = [0.15, 0.13, 0.165, 0.14][id % 4], hh = wd * [1.4, 1.62, 1.3, 1.5][id % 4], tw = (r() - 0.5) * 0.36, back = r() < 0.12 ? 0.12 : 0, z1 = zf - dir * back; g.sign(`pack${id}`, wd, hh, x + (r() - 0.5) * 0.014, yy + hh / 2, z1, 0, 0, dir > 0 ? tw : Math.PI + tw); g.use('paint', rgb(0x8f7a5c)); g.box(wd * 0.86, hh * 0.86, (dep - back) * 0.6, x, yy + hh * 0.43, z1 - dir * (dep - back) * 0.36, {}, dir > 0 ? 'bs' : 'bn'); }
      else if (kind === 'box') { const hh = 0.12 + (k % 2) * 0.05; g.sign(`box${id}`, 0.135, hh, x, yy + hh / 2, zf, 0, 0, dir > 0 ? 0 : Math.PI); g.use('paint', rgb(0x8a6a4a)); g.box(0.133, hh, dep * 0.7, x, yy + hh / 2, zf - dir * dep * 0.352, {}, dir > 0 ? 'bs' : 'bn'); }
      else if (kind === 'cup') { g.signCyl(`cup${id}`, 0.041, 0.053, 0.105, x, yy, zf - dir * 0.02, 9, r() * 0.7 + 1.2); g.use('paint', WHITE); g.cyl(0.056, 0.054, 0.008, x, yy + 0.105, zf - dir * 0.02, 9); }
      else { const hh = 0.13 + (id % 3) * 0.045; g.signCyl(`can${id}`, 0.031, 0.031, hh, x, yy, zf, 8, r() * 6); g.use('paint', id % 2 ? WHITE : rgb(0x3a6a8a)); if (id % 3) g.cyl(0.026, 0.012, 0.05, x, yy + hh, zf, 8); else g.cyl(0.031, 0.028, 0.01, x, yy + hh, zf, 8); }
    }
  });
}

function inside(g: Geo, W: number, D: number, r: () => number) {
  const w = W * 2, d = D * 2;
  g.use('tile', rgb(0xb8b4aa)); g.box(w - 0.3, 0.02, d - 0.2, 0, F - 0.01, 0, { seg: 0.5 }, 'b'); // 줄눈은 재질에서 긋는다
  g.glow(GLOW.store, 1.9, WARM, () => { for (const z of [-2.1, 0, 2.1]) for (let i = 0; i < 5; i++) g.box(1.32, 0.03, 0.22, -2.96 + i * 1.48, 2.955, z); });
  g.use('metal', rgb(0xb8b8b4)); for (let x = -4; x < 4.3; x += 0.6) g.box(0.012, 0.012, d - 0.3, x, 2.965, 0); for (const x of [-1.9, 2.4]) { g.box(0.75, 0.03, 0.75, x, 2.955, 1.05); g.use('metal', DARK); for (let i = 0; i < 5; i++) g.box(0.5, 0.012, 0.012, x, 2.935, 0.85 + i * 0.1); g.use('metal', rgb(0xb8b8b4)); }
  // 뒷벽 왼쪽: 음료 냉장고 다섯 칸
  const z0 = -D + 0.18; g.use('metal', DARK); g.box(4.15, 0.36, 0.72, -2.1, 2.42, z0 + 0.36); g.box(4.15, 0.16, 0.72, -2.1, F + 0.08, z0 + 0.36); g.sign('headDrink', 3.6, 0.27, -2.1, 2.42, z0 + 0.73, 1.0);
  g.use('paint', rgb(0xe8eef0)); g.box(4.1, 2.0, 0.03, -2.1, 1.3, z0 + 0.03, { seg: 0.5 });
  for (let i = 0; i <= 5; i++) { const x = -4.15 + i * 0.82; g.use('metal', DARK); g.box(0.05, 2.0, 0.06, x, 1.3, z0 + 0.72); g.glow(GLOW.store, 1.7, rgb(0xeaf4ff), () => g.box(0.02, 1.8, 0.02, x + (i < 5 ? 0.035 : -0.035), 1.3, z0 + 0.66)); if (i < 5) { g.use('inox', GALV); g.box(0.025, 0.7, 0.03, x + 0.09, 1.3, z0 + 0.78); } }
  shelf(g, r, -4.1, -0.1, z0 + 0.22, 1, [0.2, 0.55, 0.9, 1.25, 1.6], 0.42, 'can'); shelf(g, r, -4.1, -0.1, z0 + 0.08, 1, [0.2, 0.55, 0.9, 1.25, 1.6], 0.42, 'can');
  g.use('glass', [1, 1, 1]); g.quad(v3(-4.15, F + 0.16, z0 + 0.74), v3(-0.05, F + 0.16, z0 + 0.74), v3(-0.05, 2.24, z0 + 0.74), v3(-4.15, 2.24, z0 + 0.74));
  // 뒷벽 오른쪽: 컵라면 벽
  g.use('paint', rgb(0xd9cdb8)); g.box(3.1, 2.3, 0.05, 1.75, 1.33, z0 + 0.03, { seg: 0.5 }); for (const x of [0.18, 3.32]) g.box(0.05, 2.35, 0.36, x, 1.35, z0 + 0.18);
  shelf(g, r, 0.2, 3.3, z0 + 0.05, 1, [0.25, 0.52, 0.79, 1.06, 1.33, 1.6, 1.87], 0.28, 'cup'); g.sign('headRamen', 2.0, 0.28, 1.75, 2.62, z0 + 0.1, 0.8);
  // 가운데 진열대 두 줄, 양쪽 면
  for (const [z, k] of [[-1.35, 'box'], [0.35, 'pack']] as const) { g.use('paint', WHITE); g.box(4.4, 1.42, 0.05, -1.35, F + 0.71, z, { seg: 0.4 }); g.box(4.4, 0.14, 0.72, -1.35, F + 0.07, z); for (const x of [-3.56, 0.86]) g.box(0.03, 1.42, 0.7, x, F + 0.71, z, { seg: 0.4 }); shelf(g, r, -3.54, 0.84, z + 0.03, 1, [0.16, 0.5, 0.82, 1.12], 0.32, k); shelf(g, r, -3.54, 0.84, z - 0.03, -1, [0.16, 0.5, 0.82, 1.12], 0.32, 'box'); g.sign('headSnack', 1.5, 0.22, -1.35, F + 1.55, z, 0.25); }
  // 강 쪽 벽 선반
  g.at(-W + 0.18, 0, -0.4, Math.PI / 2, () => { shelf(g, r, -1.6, 1.6, 0, 1, [0.2, 0.55, 0.9, 1.25, 1.6], 0.3, 'pack'); g.use('paint', WHITE); g.box(3.3, 2.0, 0.03, 0, F + 1.0, 0, { seg: 0.5 }); });
  // 계산대와 뒤쪽 선반
  g.use('wood', rgb(0x9a7a58)); g.box(0.62, 0.95, 2.5, 2.55, F + 0.475, 0.75, { seg: 0.4 }); g.use('paint', rgb(0x2f3438)); g.box(0.7, 0.04, 2.6, 2.55, F + 0.97, 0.75, { seg: 0.4 });
  g.use('paint', DARK); g.box(0.05, 0.3, 0.42, 2.62, F + 1.32, 0.5); g.box(0.2, 0.03, 0.24, 2.6, F + 1.0, 0.5); g.cyl(0.03, 0.03, 0.18, 2.63, F + 1.0, 0.5, 8); g.glow(GLOW.store, 0.6, rgb(0xa8d0ff), () => g.box(0.01, 0.25, 0.37, 2.65, F + 1.32, 0.5)); g.box(0.12, 0.16, 0.1, 2.45, F + 1.07, 0.9);
  g.use('glass', [1, 1, 1]); g.box(0.4, 0.38, 0.55, 2.5, F + 1.18, 1.55); g.use('metal', GALV); g.box(0.42, 0.03, 0.57, 2.5, F + 1.38, 1.55); g.glow(GLOW.store, 1.3, rgb(0xffb35a), () => g.box(0.34, 0.015, 0.45, 2.5, F + 1.36, 1.55)); g.use('paint', rgb(0xb87a3a)); for (let i = 0; i < 7; i++) g.cyl(0.05, 0.03, 0.09, 2.38 + (i % 2) * 0.2, F + 1.0, 1.35 + i * 0.06, 8); // 온장고
  g.at(W - 0.18, 0, 0.7, -Math.PI / 2, () => { shelf(g, r, -1.6, 1.6, 0, 1, [0.9, 1.2, 1.5, 1.8], 0.2, 'box'); g.use('wood', rgb(0x9a7a58)); g.box(3.3, 2.1, 0.03, 0, F + 1.05, 0, { seg: 0.5 }); });
  // 강 쪽 벽 앞쪽: 전자레인지와 온수기, 벽 안내, 시계
  g.at(-W + 0.18, 0, 1.95, Math.PI / 2, () => { g.use('wood', rgb(0x9a7a58)); g.box(1.35, 0.9, 0.5, 0, F + 0.45, 0.25, { seg: 0.3 }); g.use('paint', rgb(0xe4e2da)); g.box(1.4, 0.035, 0.54, 0, F + 0.92, 0.26, { seg: 0.3 }); for (const x of [-0.38, 0.14]) { g.use('paint', rgb(0x2a2c30)); g.box(0.46, 0.28, 0.36, x, F + 1.08, 0.22, { seg: 0.2 }); g.use('metal', rgb(0x0c0d10)); g.box(0.3, 0.2, 0.006, x - 0.05, F + 1.08, 0.403); g.glow(GLOW.store, 0.7, rgb(0x70ffb0), () => g.box(0.06, 0.02, 0.004, x + 0.16, F + 1.16, 0.403)); } g.use('inox', GALV); g.cyl(0.11, 0.11, 0.36, 0.54, F + 0.94, 0.24, 16); g.sign('p3', 0.36, 0.5, -0.36, F + 1.75, 0.012); g.sign('notice', 0.42, 0.29, 0.2, F + 1.75, 0.012); g.use('paint', rgb(0x202226)); g.at(0.62, F + 2.1, 0.02, 0, () => { g.cyl(0.14, 0.14, 0.03, 0, 0, 0, 24); g.use('paint', rgb(0xf0efe8)); g.cyl(0.125, 0.125, 0.004, 0, 0.03, 0, 24); g.use('paint', rgb(0x101010)); g.box(0.012, 0.004, 0.08, 0, 0.036, -0.035); g.box(0.09, 0.004, 0.008, 0.035, 0.036, 0); }, Math.PI / 2); });
  g.at(3.25, F, 1.0, -Math.PI / 2 + 0.12, () => clerk(g)); // 계산대 뒤, 모니터와 온장고 사이
  // 창가 바 테이블과 의자
  g.use('wood', rgb(0xa88860)); g.box(3.4, 0.05, 0.42, -2.35, F + 1.0, D - 0.5, { seg: 0.4 }); for (let i = 0; i < 4; i++) { const x = -3.7 + i * 0.9; g.use('metal', DARK); g.cyl(0.19, 0.19, 0.02, x, F, D - 1.0, 14); g.cyl(0.022, 0.022, 0.7, x, F, D - 1.0, 8, {}, false); g.use('paint', rgb(0xb8482e)); g.cyl(0.17, 0.18, 0.06, x, F + 0.7, D - 1.0, 14); }
  g.signCyl('cup2', 0.041, 0.053, 0.105, -3.1, F + 1.025, D - 0.5, 10, 1.4); g.signCyl('can4', 0.031, 0.031, 0.17, -2.2, F + 1.025, D - 0.45, 9);
}

function front(g: Geo, W: number, D: number) {
  const w = W * 2, z = D - 0.15, xs = [-W + 0.2, -2.5, -0.75, 0.9, 2.55, W - 0.2];
  g.use('metal', DARK); for (const x of xs) g.box(0.07, 2.75, 0.12, x, 1.55, z, { seg: 0.7 }, 'bt'); g.box(w, 0.1, 0.14, 0, 2.95, z, { seg: 0.9 }); g.box(w - 0.3, 0.12, 0.14, 0, F + 0.05, z, { seg: 0.9 });
  g.use('glass', [1, 1, 1]); for (let i = 0; i < 5; i++) g.quad(v3(xs[i] + 0.03, F + 0.1, z), v3(xs[i + 1] - 0.03, F + 0.1, z), v3(xs[i + 1] - 0.03, 2.9, z), v3(xs[i] + 0.03, 2.9, z));
  // 가운데 칸은 미닫이 자동문
  g.use('metal', GALV); g.box(1.7, 0.16, 0.2, 0.08, 2.38, z); g.box(0.05, 2.1, 0.06, 0.08, F + 1.15, z + 0.03); for (const s of [-1, 1]) g.box(0.03, 0.6, 0.05, 0.08 + s * 0.1, F + 1.05, z + 0.06); g.sign('door', 0.36, 0.17, -0.33, F + 1.42, z + 0.015); g.use('metal', DARK); g.box(0.16, 0.07, 0.1, 0.08, 2.52, z + 0.08); g.use('floor', rgb(0x3a3c3e)); g.box(1.5, 0.015, 0.8, 0.08, 0.168, D + 0.02, { seg: 0.5 }, 'b');
  // 유리에 붙인 포스터
  g.sign('p0', 0.44, 0.62, -3.95, F + 1.75, z + 0.012); g.sign('p1', 0.4, 0.56, 1.28, F + 1.75, z + 0.012, 0, 0, 0.0); g.sign('p2', 0.4, 0.56, 3.95, F + 1.72, z + 0.012); g.sign('p3', 0.4, 0.56, 3.5, F + 1.78, z + 0.012);
  // 차양과 간판
  g.use('paint', rgb(0x35393d)); g.box(w + 0.3, 0.09, 1.5, 0, 3.115, D + 0.72, { seg: 0.5 }); g.use('paint', rgb(0x0f6f78)); g.box(w + 0.32, 0.2, 0.04, 0, 3.1, D + 1.48, { seg: 0.8 });
  for (const x of [-4.2, 4.2]) { g.use('metal', DARK); g.strut(v3(x, 4.0, D + 0.02), v3(x, 3.17, D + 1.25), 0.03, 0.03); }
  g.use('metal', rgb(0x5d6266)); g.box(6.1, 0.8, 0.16, -0.75, 3.76, D + 0.1, { seg: 0.7 }); g.sign('store', 6.0, 0.71, -0.75, 3.76, D + 0.185, 0.85); g.use('metal', rgb(0x5d6266)); g.box(2.35, 0.66, 0.12, 3.15, 5.86, D + 0.08); g.sign('chicken', 2.28, 0.6, 3.15, 5.86, D + 0.145, 0.5);
  g.sign('poster2f', 1.55, 1.62, -3.3, 5.1, D + 0.03); g.use('metal', rgb(0x55595d)); g.box(1.62, 1.69, 0.02, -3.3, 5.1, D + 0.014); g.box(0.03, 0.05, 0.3, -3.7, 6.02, D + 0.17); g.box(0.03, 0.05, 0.3, -2.9, 6.02, D + 0.17);
}

function outside(g: Geo, W: number, D: number, h: number) {
  // 외부 계단: 광장 반대편 옆벽을 따라 2층 문으로
  const n = 16, rise = 3.25 / n, run = 0.28, x0 = W + 0.12, x1 = W + 1.12, zAt = (i: number) => D - 0.5 - i * run;
  g.use('floor', rgb(0x6c7074)); for (let i = 0; i < n; i++) g.box(1.0, 0.04, 0.29, W + 0.62, (i + 1) * rise, zAt(i), { seg: 0.5 });
  g.use('metal', GALV); for (const x of [x0, x1]) { g.strut(v3(x, 0.02, zAt(-0.6)), v3(x, n * rise, zAt(n - 0.4)), 0.05, 0.22, 0.05, 0.22, v3(1, 0, 0), { seg: 0.7 }); }
  const L = D - 0.5 - n * run; g.use('floor', rgb(0x6c7074)); g.box(1.1, 0.06, 1.5, W + 0.6, 3.25, L - 0.65, { seg: 0.5 }); g.use('metal', GALV); for (const z of [L - 1.3]) g.box(0.1, 3.2, 0.1, x1, 1.6, z, { seg: 0.7 }); g.box(0.1, 3.2, 0.1, x1, 1.6, L, { seg: 0.7 });
  for (let i = 0; i <= n; i += 2) g.cyl(0.016, 0.016, 0.95, x1, i * rise + 0.05, zAt(i - 0.5), 6, {}, false); for (const q of [0.5, 0.98]) g.tube([v3(x1, q + 0.05, zAt(-0.5)), v3(x1, n * rise + q, zAt(n - 0.5)), v3(x1, n * rise + q, L - 1.38), v3(x0, n * rise + q, L - 1.38)], 0.02, 6); for (let z = L - 1.38; z < L; z += 0.35) g.cyl(0.013, 0.013, 0.95, x1, 3.28, z, 6, {}, false);
  g.use('paint', rgb(0x4a5a60)); g.box(0.04, 1.95, 0.85, W + 0.02, 4.26, L - 0.7); g.use('metal', GALV); g.box(0.05, 0.03, 0.12, W + 0.06, 4.2, L - 0.4); g.glow(GLOW.store, 2.2, WARM, () => g.box(0.1, 0.12, 0.2, W + 0.06, 5.45, L - 0.7));
  // 실외기: 강 쪽 벽과 바닥
  const unit = (x: number, y: number, z: number, ry: number) => g.at(x, y, z, ry, () => { g.use('paint', rgb(0xc4c6c2)); g.box(0.84, 0.62, 0.32, 0, 0.34, 0, { seg: 0.35 }); g.use('metal', DARK); g.cyl(0.26, 0.26, 0.012, -0.12, 0, 0, 20); g.at(-0.12, 0.34, 0.163, 0, () => { g.cyl(0.25, 0.25, 0.01, 0, 0, 0, 22); g.use('metal', rgb(0xb0b2b0)); for (const q of [0.08, 0.14, 0.2, 0.255]) g.tube(Array.from({ length: 21 }, (_, i) => v3(Math.cos((i / 20) * 6.283) * q, 0.014, Math.sin((i / 20) * 6.283) * q)), 0.004, 4); g.box(0.52, 0.006, 0.012, 0, 0.014, 0); g.box(0.012, 0.006, 0.52, 0, 0.014, 0); }, Math.PI / 2); g.use('metal', GALV); for (const s of [-0.3, 0.3]) g.box(0.05, 0.04, 0.36, s, 0.015, 0); });
  unit(-W - 0.42, 0.1, 0.6, -Math.PI / 2); unit(-W - 0.42, 0.1, -0.5, -Math.PI / 2); unit(-W - 0.35, 3.6, 0.2, -Math.PI / 2); g.use('metal', GALV); for (const z of [-0.1, 0.5]) { g.box(0.55, 0.04, 0.04, -W - 0.28, 3.58, z); g.strut(v3(-W, 3.25, z), v3(-W - 0.5, 3.56, z), 0.03, 0.03); } g.use('conc', rgb(0x8d8983)); g.box(0.5, 0.1, 2.2, -W - 0.42, 0.05, 0.05, { seg: 0.5 }, 'b');
  g.use('paint', rgb(0xd2cfc4)); for (const [z, y] of [[0.75, 0.6], [-0.35, 0.6], [0.35, 4.0]]) g.tube([v3(-W - 0.3, y, z), v3(-W - 0.06, y + 0.1, z), v3(-W - 0.05, y + 0.5, z), v3(-W - 0.05, 4.9, z + 0.12)], 0.028, 7);
  // 홈통, 가스관, 전기함, 케이블
  g.use('paint', rgb(0x8f9396)); for (const [x, z] of [[-W - 0.07, D - 0.18], [W + 0.07, -D + 0.3]]) { g.cyl(0.05, 0.05, h - 0.3, x, 0.2, z, 10, { seg: 0.9 }, false); g.use('metal', DARK); for (const y of [1, 2.6, 4.2, 5.6]) g.box(0.13, 0.03, 0.13, x, y, z); g.use('paint', rgb(0x8f9396)); }
  g.use('paint', rgb(0xc9a63a)); g.tube([v3(-W - 0.05, 0.3, -1.9), v3(-W - 0.05, 2.9, -1.9), v3(-W - 0.05, 2.9, -3.2)], 0.02, 6); g.use('paint', rgb(0xa9aca8)); g.box(0.2, 0.7, 0.5, -W - 0.1, 1.5, -2.6); g.box(0.16, 0.34, 0.26, -W - 0.08, 1.5, 1.7); g.use('metal', DARK); g.tube([v3(-W - 0.04, 1.85, -2.6), v3(-W - 0.04, 5.8, -2.55), v3(-W - 0.02, 5.85, 1.2), v3(-W + 0.4, 6.1, 2.0)], 0.014, 5);
  // 지붕: 배기통, 안테나, 물탱크
  g.use('metal', GALV); g.cyl(0.14, 0.14, 0.8, -2.6, h - 0.1, -1.2, 12); g.cyl(0.21, 0.21, 0.16, -2.6, h + 0.7, -1.2, 12); g.at(1.8, h + 0.55, 0.6, 0.9, () => g.cyl(0.02, 0.36, 0.13, 0, 0, 0, 18, {}, false), 1.0); g.cyl(0.025, 0.025, 0.6, 1.8, h - 0.1, 0.55, 6); g.use('paint', rgb(0x7f9aa8)); g.cyl(0.55, 0.55, 0.9, -0.6, h - 0.1, -2.0, 18); g.cyl(0.55, 0.1, 0.18, -0.6, h + 0.8, -2.0, 18);
}

/** 벽을 비추는 갓등 자리: 정면은 로컬 x, 옆벽은 로컬 z */
const FRONT_LAMPS = [-3.7, -2.9, -1.75, -0.45, 1.0], SIDE_LAMPS = [1.3, 2.7], LAMP_Y = 6.02, SIDE_Y = 5.62, PENDANTS = [0.85, 2.2, 3.55];
type Push = (x: number, y: number, z: number, dir: [number, number, number], power: number, n: number, range: number) => void;
function upstairsLights(W: number, D: number, push: Push) {
  for (const x of FRONT_LAMPS) { const wall = x > 0; push(x, LAMP_Y - 0.12, D + 0.42, [0, -1, wall ? -0.15 : -0.4], wall ? 0.4 : 1.5, wall ? 0.6 : 1.1, 14); } // 창 위는 밝은 벽이라 약하게
  for (const z of SIDE_LAMPS) push(W + 0.42, SIDE_Y - 0.12, z, [-0.4, -1, 0], 1.1, 1.1, 14);
  for (const x of [2.6, 3.7]) push(x, 5.5, D + 0.2, [0, -1, -0.35], 0.5, 0.8, 10); // 간판 아래에 숨긴 등
  for (const x of PENDANTS) push(x, 5.0, D - 1.3, [0, -1, 0], 1.6, 0.4, 8), push(x, 5.3, D - 1.3, [0, 1, 0], 0.7, 0.4, 8);
}
/** 2층: 창 안의 식당, 나무 외장, 갓등, 화분, 계단 쪽 벽의 창과 간판 */
function upstairs(g: Geo, W: number, D: number, r: () => number) {
  // 창 안: 아래에서 올려다보므로 천장과 벽 윗부분이 보인다
  const x0 = 0.2, x1 = W - 0.16, zb = D - 3.0, cx = (x0 + x1) / 2, L = x1 - x0;
  g.use('paint', rgb(0xc9b592)); g.box(L, 2.75, 0.04, cx, 4.45, zb, { seg: 0.45 }); g.box(0.04, 2.75, 2.85, x0, 4.45, D - 1.57, { seg: 0.45 }); g.box(0.04, 2.75, 2.85, x1, 4.45, D - 1.57, { seg: 0.45 });
  g.use('paint', rgb(0xd8d0c0)); g.box(L, 0.04, 2.85, cx, 5.8, D - 1.57, { seg: 0.45 }); g.use('wood', rgb(0x8a6a4c)); g.box(L, 0.04, 2.85, cx, 3.12, D - 1.57, { seg: 0.7 }); for (let i = 0; i < 4; i++) g.box(0.1, 0.12, 2.8, x0 + 0.5 + i * 1.02, 5.72, D - 1.57, { seg: 0.5 });
  g.sign('headRamen', 1.7, 0.255, 1.3, 5.42, zb + 0.03, 0.12); g.sign('p3', 0.4, 0.56, 2.75, 5.25, zb + 0.03); g.sign('p1', 0.4, 0.56, 3.35, 5.25, zb + 0.03);
  for (const x of PENDANTS) { g.use('metal', DARK); g.cyl(0.006, 0.006, 0.52, x, 5.27, D - 1.3, 6, {}, false); g.use('paint', rgb(0xb0472c)); g.cyl(0.17, 0.04, 0.15, x, 5.12, D - 1.3, 20); g.glow(GLOW.store, 1.9, rgb(0xffd9a0), () => g.cyl(0.055, 0.07, 0.07, x, 5.06, D - 1.3, 12)); }
  // 나무 외장: 폭이 조금씩 다른 세로 널
  g.use('metal', DARK); g.box(2.86, 1.86, 0.02, -1.02, 5.13, D + 0.012, { seg: 0.5 });
  for (let x = -2.42; x < 0.34; ) { const w = Math.min(0.4 - x, 0.085 + r() * 0.05); g.use('wood', rgb([0xa07852, 0x94694a, 0xab845c, 0x8a6245][Math.floor(r() * 4)])); g.box(w - 0.014, 1.8, 0.03, x + w / 2, 5.13, D + 0.036, { seg: 0.3 }, 'n'); x += w; }
  g.use('metal', rgb(0x55595d)); for (const y of [4.21, 6.05]) g.box(2.9, 0.035, 0.07, -1.02, y, D + 0.035);
  // 갓등
  const barn = (x: number, y: number) => { g.use('metal', DARK); g.cyl(0.05, 0.05, 0.02, x, y - 0.01, 0.01, 10); g.tube([v3(x, y, 0), v3(x, y + 0.1, 0.1), v3(x, y + 0.13, 0.26), v3(x, y + 0.08, 0.39), v3(x, y + 0.02, 0.42)], 0.012, 7); g.cyl(0.125, 0.035, 0.12, x, y - 0.09, 0.42, 18); g.glow(GLOW.store, 2.4, WARM, () => g.cyl(0.095, 0.095, 0.006, x, y - 0.1, 0.42, 16)); };
  g.at(0, 0, D, 0, () => { for (const x of FRONT_LAMPS) barn(x, LAMP_Y); });
  // 창 아래 화분
  g.use('wood', rgb(0x7a5a40)); g.box(3.5, 0.17, 0.2, 2.2, 4.29, D + 0.14, { seg: 0.35 }); g.use('metal', DARK); for (const x of [0.7, 1.7, 2.7, 3.7]) g.box(0.03, 0.2, 0.22, x, 4.28, D + 0.14);
  for (let i = 0; i < 260; i++) { const x = 0.5 + r() * 3.4, z = D + 0.08 + r() * 0.13, a = r() * 6.28, up = 0.09 + r() * 0.13, hang = r() < 0.3 ? 1 : 0, w = 0.012 + r() * 0.012, dx = Math.cos(a) * (0.03 + r() * 0.05), dz = hang ? 0.1 + r() * 0.05 : Math.sin(a) * 0.04, ty = hang ? -0.08 - r() * 0.12 : up;
    const dry = r(), c = dry > 0.86 ? rgb(0xb8543a) : dry > 0.5 ? rgb(0x5d7a35) : rgb(0x44642e), sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    g.grid(1, 3, (u, v) => { const k = Math.sin(Math.PI * (0.12 + v * 0.86)), s = (u - 0.5) * 2 * k; return [v3(x + dx * v + sx * s, 4.37 + (hang ? 0.05 * Math.sin(v * 3.1) + ty * v * v : ty * v), z + dz * v + sz * s), v3(dx, 0.08, 0.1), 0.015 * v, v]; }, { mat: 'leaf', col: c }); }
  // 계단 쪽 벽: 간판, 불 켜진 창, 환기구
  g.at(W, 0, 0, Math.PI / 2, () => {
    g.use('metal', rgb(0x5d6266)); g.box(2.35, 0.66, 0.1, -2.0, 4.95, 0.06); g.sign('chicken', 2.28, 0.6, -2.0, 4.95, 0.115, 0.3); for (const z of SIDE_LAMPS) barn(-z, SIDE_Y);
    const c = 0.45, w = 1.0, a = 4.4, b = 5.35; g.use('metal', DARK); for (const e of [c - w / 2, c, c + w / 2]) g.box(0.05, b - a + 0.05, 0.09, e, (a + b) / 2, 0.045); for (const e of [a, b]) g.box(w, 0.05, 0.09, c, e, 0.045); g.box(w + 0.16, 0.03, 0.16, c, a - 0.035, 0.08);
    g.glow(GLOW.store, 0.42, rgb(0xffc98a), () => g.box(w, b - a, 0.01, c, (a + b) / 2, 0.012)); g.use('cloth', rgb(0xcdb993)); g.box(w - 0.06, 0.4, 0.008, c, b - 0.2, 0.03, { seg: 0.3 }); g.use('glass', [1, 1, 1]); g.quad(v3(c - w / 2, a, 0.06), v3(c + w / 2, a, 0.06), v3(c + w / 2, b, 0.06), v3(c - w / 2, b, 0.06));
    g.use('inox', GALV); g.box(0.4, 0.4, 0.2, -0.45, 5.55, 0.1, { seg: 0.3 }); g.use('metal', DARK); for (let i = 0; i < 5; i++) g.box(0.34, 0.012, 0.03, -0.45, 5.42 + i * 0.065, 0.21);
  });
}
