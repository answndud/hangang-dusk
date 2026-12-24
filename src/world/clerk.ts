/** 편의점 점원. 유리 너머 4m쯤에서 보는 사람이라 얼굴과 옷의 큰 모양까지만 만든다. 발이 0, 앞이 +Z */
import { rgb, v3, type Geo } from './geo';

/** 가로로 자른 타원: 높이, 앞뒤로 밀린 정도, 가로 반지름, 앞뒤 반지름 */
type Ring = [number, number, number, number];
const spline = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const along = <T extends number[]>(r: T[], v: number): T => { const q = Math.min(Math.max(v, 0), 1) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(q)), at = (k: number) => r[Math.min(r.length - 1, Math.max(0, k))]; return r[0].map((_, c) => spline(at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c], q - i)) as T; };

/** 타원들을 매끈하게 잇는다. a0~a1은 두르는 각도(앞이 0) */
function loft(g: Geo, r: Ring[], n: number, m: number, a0 = -Math.PI, a1 = Math.PI, grow = 0) {
  const at = (u: number, v: number) => { const [y, z, rx, rz] = along(r, v), a = a0 + (a1 - a0) * u; return v3(Math.sin(a) * (Math.max(rx, 0.001) + grow), y, z + Math.cos(a) * (Math.max(rz, 0.001) + grow)); };
  g.grid(n, m, (u, v) => { const e = 0.004, w = Math.min(Math.max(v, e), 1 - e), nn = at(u + e, w).sub(at(u - e, w)).cross(at(u, w + e).sub(at(u, w - e))); return [at(u, v), nn, (u * 6.28 * r[0][2]), at(u, v).y]; });
}
/** 굵기가 변하는 팔다리: 점마다 [x, y, z, 반지름] */
function limb(g: Geo, p: [number, number, number, number][], n = 12, m = 12) {
  g.grid(n, m, (u, v) => { const [x, y, z, r] = along(p, v), q = along(p, v + 0.02), o = along(p, v - 0.02), t = v3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), s = (Math.abs(t.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)).cross(t).normalize(), k = t.clone().cross(s), a = u * Math.PI * 2, nn = s.multiplyScalar(Math.cos(a)).addScaledVector(k, Math.sin(a)); return [v3(x, y, z).addScaledVector(nn, r), nn.clone(), u * 6.28 * r, v * 0.5]; });
}
const blob = (g: Geo, x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 10) => g.at(x, y, z, 0, () => loft(g, Array.from({ length: 7 }, (_, i): Ring => { const a = (i / 6 - 0.5) * Math.PI; return [Math.sin(a) * ry, 0, Math.cos(a) * rx, Math.cos(a) * rz]; }), n, 8));

const TORSO: Ring[] = [[0.8, 0, 0.168, 0.118], [0.92, 0, 0.166, 0.118], [1.05, 0.004, 0.15, 0.108], [1.18, 0.006, 0.164, 0.118], [1.3, 0.002, 0.182, 0.116], [1.38, -0.006, 0.17, 0.092], [1.425, -0.012, 0.11, 0.07], [1.45, -0.014, 0.062, 0.055]];
const HEAD: Ring[] = [[1.492, 0.034, 0.012, 0.014], [1.505, 0.03, 0.036, 0.04], [1.53, 0.022, 0.054, 0.064], [1.57, 0.013, 0.067, 0.08], [1.615, 0.007, 0.073, 0.09], [1.66, 0.002, 0.075, 0.094], [1.7, -0.002, 0.069, 0.087], [1.732, -0.004, 0.046, 0.06], [1.745, -0.004, 0.006, 0.008]];
const HAIR: Ring[] = [[1.545, -0.036, 0.05, 0.046], [1.57, -0.032, 0.072, 0.066], [1.61, -0.024, 0.083, 0.078], [1.655, -0.016, 0.086, 0.088], [1.7, -0.005, 0.082, 0.1], [1.738, -0.003, 0.062, 0.079], [1.762, -0.004, 0.03, 0.038], [1.768, -0.004, 0.004, 0.005]];
/** 얼굴 겉면의 앞쪽 깊이 */
const face = (x: number, y: number) => { let v = 0; while (v < 1 && along(HEAD, v)[0] < y) v += 0.01; const [, z, rx, rz] = along(HEAD, v); return z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); };

export function clerk(g: Geo) {
  const VEST = rgb(0x1f7078), TRIM = rgb(0xe9b23c), SHIRT = rgb(0xd9d6cc), SKIN = rgb(0xdcb297), LIP = rgb(0xa8665a), INK = rgb(0x1c1719), PANTS = rgb(0x2a2c34);
  g.use('cloth', PANTS); for (const s of [-1, 1]) limb(g, [[s * 0.085, 0.86, 0, 0.088], [s * 0.09, 0.5, 0.008, 0.066], [s * 0.095, 0.08, -0.01, 0.05]], 10, 6);
  g.use('paint', INK); for (const s of [-1, 1]) blob(g, s * 0.097, 0.04, 0.04, 0.045, 0.045, 0.12);
  g.use('cloth', VEST); loft(g, TORSO, 28, 22);
  // 여밈, 밑단, 이름표, 주머니
  g.use('cloth', TRIM); loft(g, TORSO.slice(1, 6), 2, 16, -0.035, 0.035, 0.004); loft(g, [[0.8, 0, 0.17, 0.12], [0.822, 0, 0.17, 0.12]], 28, 1, -Math.PI, Math.PI, 0.003);
  g.use('paint', rgb(0xf0eee6)); g.at(0.078, 1.27, 0.112, 0.42, () => g.box(0.062, 0.024, 0.005, 0, 0, 0)); g.use('cloth', rgb(0x185a61)); for (const s of [-1, 1]) g.at(s * 0.09, 0.95, 0.103, s * 0.5, () => g.box(0.085, 0.09, 0.008, 0, 0, 0));
  // 소매와 깃, 손은 계산대 위에
  g.use('cloth', SHIRT); for (const s of [-1, 1]) limb(g, [[s * 0.145, 1.375, -0.008, 0.05], [s * 0.2, 1.3, -0.004, 0.056], [s * 0.232, 1.17, 0.012, 0.047], [s * 0.222, 1.075, 0.075, 0.043], [s * 0.178, 1.045, 0.2, 0.036], [s * 0.15, 1.035, 0.262, 0.034]], 14, 18);
  loft(g, [[1.415, -0.012, 0.075, 0.066], [1.445, -0.01, 0.06, 0.058], [1.468, -0.006, 0.056, 0.056]], 18, 4, -Math.PI, Math.PI, 0.004);
  g.use('cloth', SKIN); for (const s of [-1, 1]) { limb(g, [[s * 0.152, 1.034, 0.25, 0.024], [s * 0.142, 1.026, 0.3, 0.023]], 10, 3); blob(g, s * 0.135, 1.016, 0.335, 0.034, 0.018, 0.046); for (let i = 0; i < 4; i++) limb(g, [[s * 0.135 + (i - 1.5) * 0.017, 1.018, 0.36, 0.0095], [s * 0.132 + (i - 1.5) * 0.018, 1.012, 0.392, 0.0085], [s * 0.13 + (i - 1.5) * 0.018, 1.004, 0.418 - Math.abs(i - 1.4) * 0.006, 0.007]], 6, 4); }
  limb(g, [[0, 1.42, -0.012, 0.05], [0, 1.47, -0.004, 0.046], [0, 1.54, 0, 0.046]], 14, 4);
  // 머리는 창밖을 보며 조금 돌린다
  g.at(0, 0, 0, 0.5, () => {
    g.use('cloth', SKIN); loft(g, HEAD, 26, 26); for (const s of [-1, 1]) blob(g, s * 0.076, 1.612, -0.004, 0.009, 0.026, 0.016);
    limb(g, [[0, 1.632, face(0, 1.632) - 0.006, 0.007], [0, 1.606, face(0, 1.606) + 0.001, 0.009], [0, 1.588, face(0, 1.588) + 0.005, 0.0115]], 10, 5); blob(g, 0, 1.586, face(0, 1.586) + 0.005, 0.015, 0.008, 0.01);
    for (const s of [-1, 1]) { const x = s * 0.031, z = face(x, 1.63); g.use('cloth', rgb(0xe8e2da)); blob(g, x, 1.63, z - 0.003, 0.0125, 0.0058, 0.005); g.use('paint', INK); blob(g, x + 0.001, 1.63, z + 0.0005, 0.0056, 0.0056, 0.0025, 8); g.use('cloth', INK); limb(g, [[x - 0.014, 1.6345, z - 0.001 - (s < 0 ? 0.004 : 0), 0.0012], [x, 1.638, z + 0.001, 0.0018], [x + 0.014, 1.6345, z - 0.001 - (s > 0 ? 0.004 : 0), 0.0012]], 5, 5); limb(g, [[s * 0.016, 1.65, face(0.016, 1.65), 0.0022], [s * 0.032, 1.654, face(0.032, 1.654), 0.0028], [s * 0.048, 1.65, face(0.048, 1.65), 0.0015]], 5, 5); }
    g.use('cloth', LIP); limb(g, [[-0.021, 1.5585, face(0.021, 1.558), 0.0015], [0, 1.556, face(0, 1.556) + 0.001, 0.0042], [0.021, 1.5585, face(0.021, 1.558), 0.0015]], 6, 6);
    // 앞머리는 이마 위에서 옆으로 넘긴다
    g.use('cloth', rgb(0x241c1c)); loft(g, HAIR, 26, 18); for (let i = 0; i < 9; i++) { const x = -0.062 + i * 0.0155, y = 1.672 + Math.abs(i - 2.4) * 0.0022; limb(g, [[x * 0.72 + 0.012, 1.722, 0.066 - Math.abs(x) * 0.3, 0.013], [x * 0.95, 1.7, face(Math.min(0.06, Math.abs(x)), 1.7) + 0.003, 0.011], [x - 0.006, y, face(Math.min(0.062, Math.abs(x)), y) + 0.001, 0.004]], 7, 5); }
    for (const s of [-1, 1]) limb(g, [[s * 0.073, 1.69, 0.024, 0.014], [s * 0.078, 1.65, 0.016, 0.009], [s * 0.077, 1.617, 0.014, 0.003]], 7, 5);
  });
}
