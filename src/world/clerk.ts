/** 편의점 점원. 계산대를 사이에 두고 1.3m쯤까지 다가가 볼 수 있어 눈, 코, 입의 굴곡과 모자까지 만든다. 발이 0, 앞이 +Z */
import { rgb, v3, type Geo } from './geo';

/** 가로로 자른 타원: 높이, 앞뒤로 밀린 정도, 가로 반지름, 앞뒤 반지름 */
/** 매장 밖이나 거울에서는 큰 모양만 성기게 만든 점원을 그린다 */
let fine = true; const cut = (n: number, k = 0.42) => (fine ? n : Math.max(4, Math.round(n * k)));
type Ring = [number, number, number, number];
const spline = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const along = <T extends number[]>(r: T[], v: number): T => { const q = Math.min(Math.max(v, 0), 1) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(q)), at = (k: number) => r[Math.min(r.length - 1, Math.max(0, k))]; return r[0].map((_, c) => spline(at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c], q - i)) as T; };

/** 타원들을 매끈하게 잇는다. a0~a1은 두르는 각도(앞이 0) */
function loft(g: Geo, r: Ring[], n: number, m: number, a0 = -Math.PI, a1 = Math.PI, grow = 0) {
  const at = (u: number, v: number) => { const [y, z, rx, rz] = along(r, v), a = a0 + (a1 - a0) * u; return v3(Math.sin(a) * (Math.max(rx, 0.001) + grow), y, z + Math.cos(a) * (Math.max(rz, 0.001) + grow)); };
  g.grid(cut(n), cut(m), (u, v) => { const e = 0.004, w = Math.min(Math.max(v, e), 1 - e), nn = at(u + e, w).sub(at(u - e, w)).cross(at(u, w + e).sub(at(u, w - e))); return [at(u, v), nn, (u * 6.28 * r[0][2]), at(u, v).y]; });
}
/** 굵기가 변하는 팔다리: 점마다 [x, y, z, 반지름] */
function limb(g: Geo, p: [number, number, number, number][], n = 12, m = 12) {
  n = cut(n); m = cut(m);
  // 마디마다 앞 마디의 방향을 이어받아, 굽은 자리에서 겉면이 꼬이거나 찢어지지 않게 한다
  const f = Array.from({ length: m + 1 }, (_, j) => { const v = j / m, q = along(p, v + 0.02), o = along(p, v - 0.02); return { at: along(p, v), t: v3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), s: v3(0, 0, 0) }; });
  f.forEach((k, j) => { k.s = j ? f[j - 1].s.clone() : Math.abs(k.t.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0).cross(k.t); k.s.addScaledVector(k.t, -k.s.dot(k.t)).normalize(); });
  g.grid(n, m, (u, v) => { const { at: [x, y, z, r], t, s } = f[Math.round(v * m)], a = u * Math.PI * 2, nn = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(t.clone().cross(s), Math.sin(a)); return [v3(x, y, z).addScaledVector(nn, r), nn.clone(), u * 6.28 * r, v * 0.5]; });
}
const blob = (g: Geo, x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 10) => g.at(x, y, z, 0, () => loft(g, Array.from({ length: 7 }, (_, i): Ring => { const a = (i / 6 - 0.5) * Math.PI; return [Math.sin(a) * ry, 0, Math.cos(a) * rx, Math.cos(a) * rz]; }), n, 8));

const TORSO: Ring[] = [[0.8, 0, 0.168, 0.118], [0.92, 0, 0.166, 0.118], [1.05, 0.004, 0.15, 0.108], [1.18, 0.006, 0.164, 0.118], [1.3, 0.002, 0.182, 0.116], [1.38, -0.006, 0.17, 0.092], [1.425, -0.012, 0.11, 0.07], [1.45, -0.014, 0.062, 0.055]];
const HEAD: Ring[] = [[1.492, 0.034, 0.012, 0.014], [1.505, 0.03, 0.036, 0.04], [1.53, 0.022, 0.054, 0.064], [1.57, 0.013, 0.067, 0.08], [1.615, 0.007, 0.073, 0.09], [1.66, 0.002, 0.075, 0.094], [1.7, -0.002, 0.069, 0.087], [1.732, -0.004, 0.046, 0.06], [1.745, -0.004, 0.006, 0.008]];
const HAIR: Ring[] = [[1.545, -0.036, 0.05, 0.046], [1.57, -0.032, 0.072, 0.066], [1.61, -0.024, 0.083, 0.078], [1.655, -0.016, 0.086, 0.088], [1.7, -0.005, 0.082, 0.1], [1.738, -0.003, 0.062, 0.079], [1.762, -0.004, 0.03, 0.038], [1.768, -0.004, 0.004, 0.005]];
/** 얼굴 겉면의 앞쪽 깊이 */
const face = (x: number, y: number) => { let v = 0; while (v < 1 && along(HEAD, v)[0] < y) v += 0.01; const [, z, rx, rz] = along(HEAD, v); return z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); };

export function clerk(g: Geo, near = true) {
  fine = near;
  const VEST = rgb(0x1f7078), TRIM = rgb(0xe9b23c), SHIRT = rgb(0xd9d6cc), SKIN = rgb(0xdcb297), LIP = rgb(0xa8665a), INK = rgb(0x1c1719), PANTS = rgb(0x2a2c34);
  g.use('cloth', PANTS); for (const s of [-1, 1]) limb(g, [[s * 0.085, 0.86, 0, 0.088], [s * 0.09, 0.5, 0.008, 0.066], [s * 0.095, 0.08, -0.01, 0.05]], 10, 6);
  g.use('paint', INK); for (const s of [-1, 1]) blob(g, s * 0.097, 0.04, 0.04, 0.045, 0.045, 0.12);
  g.use('cloth', VEST); loft(g, TORSO, 56, 34);
  // 여밈, 밑단, 이름표, 주머니
  g.use('cloth', TRIM); loft(g, TORSO.slice(1, 6), 2, 16, -0.035, 0.035, 0.004); loft(g, [[0.8, 0, 0.17, 0.12], [0.822, 0, 0.17, 0.12]], 28, 1, -Math.PI, Math.PI, 0.003);
  g.use('paint', rgb(0xf0eee6)); g.at(0.078, 1.27, 0.112, 0.42, () => g.box(0.062, 0.024, 0.005, 0, 0, 0)); g.use('cloth', rgb(0x185a61)); for (const s of [-1, 1]) g.at(s * 0.09, 0.95, 0.103, s * 0.5, () => g.box(0.085, 0.09, 0.008, 0, 0, 0));
  // 소매와 깃, 손은 계산대 위에
  g.use('cloth', SHIRT); for (const s of [-1, 1]) limb(g, [[s * 0.09, 1.395, -0.01, 0.022], [s * 0.135, 1.383, -0.009, 0.046], [s * 0.176, 1.335, -0.006, 0.052], [s * 0.2, 1.25, 0, 0.049], [s * 0.213, 1.15, 0.018, 0.045], [s * 0.208, 1.08, 0.07, 0.043], [s * 0.182, 1.05, 0.16, 0.038], [s * 0.1575, 1.038, 0.238, 0.031]], 24, 30);
  for (const s of [-1, 1]) limb(g, [[s * 0.1665, 1.0425, 0.21, 0.0335], [s * 0.1635, 1.041, 0.22, 0.0368], [s * 0.1575, 1.038, 0.238, 0.0372], [s * 0.1515, 1.0353, 0.256, 0.0362], [s * 0.1505, 1.0349, 0.259, 0.0335], [s * 0.1525, 1.0358, 0.253, 0.0275]], 28, 20); // 소맷부리
  loft(g, [[1.415, -0.012, 0.075, 0.066], [1.445, -0.01, 0.06, 0.058], [1.468, -0.006, 0.056, 0.056]], 56, 8, -Math.PI, Math.PI, 0.004);
  for (const s of [-1, 1]) hand(g, s, SKIN); g.use('cloth', SKIN);
  limb(g, [[0, 1.42, -0.012, 0.05], [0, 1.47, -0.004, 0.046], [0, 1.54, 0, 0.046]], 14, 4);
  // 머리는 손님이 드나드는 문 쪽으로 조금 돌린다
  g.at(0, 0, 0, 0.5, () => {
    head(g, SKIN, LIP); for (const s of [-1, 1]) { blob(g, s * 0.0765, 1.61, -0.004, 0.008, 0.026, 0.016, 12); blob(g, s * 0.081, 1.612, 0.0, 0.004, 0.015, 0.008, 8); }
    for (const s of [-1, 1]) {
      const x = s * 0.0305, y = 1.631, z = skin(x, y); g.use('paint', rgb(0xe9e4dc)); blob(g, x, y, z - 0.0035, 0.0135, 0.0066, 0.0075, 14); g.use('paint', rgb(0x3a2418)); blob(g, x + 0.0008, y + 0.0004, z + 0.0008, 0.0062, 0.0062, 0.0037, 14); g.use('paint', rgb(0x0a0708)); blob(g, x + 0.0009, y + 0.0004, z + 0.0026, 0.0032, 0.0034, 0.0023, 10); g.use('paint', rgb(0xffffff)); blob(g, x + 0.0028, y + 0.0026, z + 0.0041, 0.0011, 0.0011, 0.0008, 6);
      const lid = (dy: number, r: number, bow: number, col: number) => { if (!fine) return; g.use('cloth', rgb(col)); limb(g, [-1, -0.5, 0, 0.5, 1].map((k): [number, number, number, number] => { const q = x + k * 0.0148, e = y + dy + bow * (1 - k * k) - 0.0005 * k * s; return [q, e, skin(q, e) + 0.0012 - Math.abs(k) * 0.002, r * (1 - 0.55 * k * k)]; }), 6, 10); };
      lid(0.0012, 0.0031, 0.0062, 0xc99a80); lid(-0.0008, 0.0013, 0.0066, 0x1c1719); lid(-0.0016, 0.0019, -0.0052, 0xcfa088); // 윗눈꺼풀, 속눈썹 선, 아랫눈꺼풀
      g.use('cloth', rgb(0x2a201e)); limb(g, [[s * 0.0155, 1.6505, 0], [s * 0.026, 1.6555, 0], [s * 0.038, 1.6565, 0], [s * 0.05, 1.651, 0]].map(([a, b], i): [number, number, number, number] => [a, b, skin(a, b) + 0.0004, [0.0022, 0.003, 0.0026, 0.001][i]]), 6, 12);
    }
    g.use('cloth', rgb(0x241c1c)); loft(g, HAIR.slice(0, 5), 30, 14); for (let i = 0; i < 9; i++) { const x = -0.062 + i * 0.0155, y = 1.676 + Math.abs(i - 2.4) * 0.002; limb(g, [[x * 0.8 + 0.01, 1.712, 0.07 - Math.abs(x) * 0.3, 0.011], [x * 0.95, 1.695, face(Math.min(0.06, Math.abs(x)), 1.695) + 0.003, 0.009], [x - 0.005, y, face(Math.min(0.062, Math.abs(x)), y) + 0.0015, 0.003]], 7, 5); }
    for (const s of [-1, 1]) limb(g, [[s * 0.074, 1.69, 0.024, 0.013], [s * 0.078, 1.65, 0.016, 0.009], [s * 0.077, 1.617, 0.014, 0.003]], 7, 5);
    // 물결편의점 모자: 둥근 몸통과 챙, 앞의 노란 표식
    g.use('cloth', VEST); loft(g, [[1.698, -0.004, 0.089, 0.104], [1.72, -0.004, 0.0905, 0.1055], [1.755, -0.006, 0.084, 0.098], [1.785, -0.008, 0.06, 0.07], [1.8, -0.009, 0.026, 0.03], [1.803, -0.009, 0.001, 0.001]], 32, 14); g.use('cloth', TRIM); loft(g, [[1.697, -0.004, 0.0895, 0.1045], [1.707, -0.004, 0.091, 0.106]], 32, 1, -Math.PI, Math.PI, 0.0008); blob(g, 0, 1.804, -0.009, 0.008, 0.004, 0.008, 10);
    g.use('cloth', VEST); for (const k of [1, -1]) g.grid(cut(18), cut(5), (u, v) => { const a = (k > 0 ? u : 1 - u) * 2.5 - 1.25, r = v * 0.062 * Math.cos(a * 0.92) ** 0.6; return [v3(Math.sin(a) * (0.0895 + r * 0.35), 1.702 + (k > 0 ? 0.0025 : 0) - v * v * 0.012 * Math.cos(a) - Math.abs(Math.sin(a)) * 0.006, -0.004 + Math.cos(a) * 0.1045 + r), v3(0, k, 0.2 * v), u * 0.2, v * 0.06]; }); g.use('paint', TRIM); g.at(0, 1.738, 0.098, 0, () => { for (const y of [-0.006, 0.006]) g.tube(Array.from({ length: 9 }, (_, i) => v3((i - 4) * 0.0055, y + Math.sin(i * 1.57) * 0.003, -0.0007 * (i - 4) ** 2 * 0.2)), 0.002, 5); }, -0.12);
  });
}
/** 계산대에 가볍게 얹은 손. 엄지는 안쪽, 손끝은 상판(0.99m)에 닿는다 */
function hand(g: Geo, s: number, col: [number, number, number]) {
  const cx = s * 0.138, palm = [[0.25, 1.034, s * 0.013, 0.024, 0.021], [0.285, 1.028, s * 0.008, 0.0255, 0.0185], [0.32, 1.021, s * 0.002, 0.035, 0.0165], [0.35, 1.0165, 0, 0.0395, 0.0142], [0.376, 1.013, 0, 0.0385, 0.0115], [0.39, 1.011, 0, 0.034, 0.0075], [0.396, 1.01, 0, 0.026, 0.0008]];
  const at = (v: number) => { const f = Math.min(palm.length - 1.001, v * (palm.length - 1)), i = Math.floor(f), t = f - i, k = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return palm[i].map((q, c) => q + (palm[i + 1][c] - q) * k); };
  const S = (u: number, v: number) => { const [z, y, x, w, h] = at(v), a = u * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = 0.78, d = Math.sign(c) * Math.abs(c) ** e; return v3(cx + x + d * w, y + Math.sign(q) * Math.abs(q) ** e * h + (q > 0 ? 0.0022 * Math.cos(d * 9.4 * 1.9) * Math.exp(-(((z - 0.372) / 0.012) ** 2)) : 0), z); }; // 손등 쪽 마디가 살짝 솟는다
  g.use('cloth', col); g.grid(cut(28), cut(22), (u, v) => { const c = Math.min(0.99, Math.max(0.01, v)); return [S(u, v), S(u + 0.01, c).sub(S(u - 0.01, c)).cross(S(u, c + 0.008).sub(S(u, c - 0.008))), u * 0.2, v * 0.15]; });
  const tip = (p: [number, number, number, number][], n: number) => { const [x, y, z, r] = p[p.length - 1], [a, b, c] = p[p.length - 2], d = v3(x - a, y - b, z - c).normalize(); limb(g, [...p, ...[[0.55, 0.84], [0.88, 0.48], [1, 0.04]].map(([k, q]): [number, number, number, number] => [x + d.x * r * k, y + d.y * r * k, z + d.z * r * k, r * q])], 12, n); return v3(x, y + r * 0.86, z + r * 0.1); };
  const nail = (p: ReturnType<typeof v3>, w: number, yaw: number) => fine && g.at(p.x, p.y, p.z, yaw, () => { g.use('paint', rgb(0xdba993)); blob(g, 0, 0, 0, w, 0.002, w * 1.25, 14); g.use('cloth', col); }, 0.28);
  for (let i = 0; i < 4; i++) { const k = i - 1.5, x = cx + s * k * 0.0187, L = [0.069, 0.077, 0.071, 0.055][i], r = [0.0089, 0.0092, 0.0088, 0.0077][i], out = s * k * 0.0035, z = 0.372 - Math.abs(k + 0.4) * 0.003; nail(tip([[x, 1.0125, z, r * 1.05], [x + out * 0.4, 1.0135, z + L * 0.32, r], [x + out * 0.7, 1.0095, z + L * 0.62, r * 0.93], [x + out, 1.0, z + L * 0.92, r * 0.8]], 18), r * 0.6, s * k * 0.04); }
  nail(tip([[cx - s * 0.016, 1.019, 0.298, 0.0145], [cx - s * 0.037, 1.012, 0.325, 0.0125], [cx - s * 0.049, 1.0055, 0.352, 0.0102], [cx - s * 0.052, 1.002, 0.374, 0.0088]], 18), 0.006, 0);
}
const G = (x: number, w: number) => Math.exp(-((x / w) ** 2));
/** 얼굴의 굴곡: 눈두덩, 콧대와 코끝, 광대, 입술, 턱. 앞으로 나온 정도(m) */
function relief(x: number, y: number) {
  const a = Math.abs(x), up = Math.min(1, Math.max(0, (1.652 - y) / 0.052)), under = Math.min(1, Math.max(0, (y - 1.581) / 0.009)), nose = y < 1.655 ? 0.0165 * up ** 1.3 * G(x, 0.0068 + 0.0055 * up) * under ** 0.7 + 0.0055 * (G(a - 0.0105, 0.0052) * G(y - 1.5905, 0.0065)) : 0;
  const lip = 0.0042 * G(x, 0.021) * (G(y - 1.5605, 0.0045) + 1.15 * G(y - 1.5515, 0.005)) - 0.0034 * G(y - 1.5562, 0.0014) * G(x, 0.02);
  return nose + lip - 0.0062 * G(a - 0.03, 0.0165) * G(y - 1.632, 0.0105) + 0.0018 * G(a - 0.028, 0.02) * G(y - 1.654, 0.006) + 0.003 * G(a - 0.044, 0.018) * G(y - 1.603, 0.016) + 0.0036 * G(x, 0.02) * G(y - 1.522, 0.012) - 0.0016 * G(x, 0.02) * G(y - 1.5385, 0.005) - 0.001 * G(x, 0.0035) * G(y - 1.571, 0.006);
}
const skin = (x: number, y: number) => face(x, y) + relief(x, y);
function head(g: Geo, col: [number, number, number], lip: [number, number, number]) {
  const p = g.part('cloth'), from = p.pos.length / 3, n = 52, m = 58, pts: [number, number, number][] = [];
  // 앞쪽에 정점을 몰아 둔다
  const S = (u: number, v: number) => { const t = u * 2 - 1, a = Math.sign(t) * Math.PI * Math.abs(t) ** 1.55, [y, z, rx, rz] = along(HEAD, v), x = Math.sin(a) * Math.max(rx, 0.001), c = Math.cos(a); return v3(x, y, z + c * Math.max(rz, 0.001) + (c > 0 ? relief(x, y) * Math.min(1, c * 3) : 0)); };
  g.use('cloth', col); g.grid(cut(n), cut(m), (u, v) => { const e = 0.006, c = Math.min(0.995, Math.max(0.005, v)), u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), q = S(u, v), nn = S(u1, c).sub(S(u0, c)).cross(S(u, c + 0.004).sub(S(u, c - 0.004))); pts.push([q.x, q.y, q.z]); return [q, nn, u * 0.5, q.y]; });
  pts.forEach(([x, y, z], i) => { const f = z > 0.03 ? 1 : 0, l = f * Math.min(1, G(x, 0.0205) ** 0.7 * (G(y - 1.561, 0.0042) + G(y - 1.5513, 0.0048))) ** 1.6, b = f * 0.3 * G(Math.abs(x) - 0.043, 0.017) * G(y - 1.6, 0.015) + f * 0.18 * G(x, 0.012) * G(y - 1.594, 0.008), d = f * (0.55 * G(y - 1.5562, 0.0012) * G(x, 0.019) + 0.5 * G(Math.abs(x) - 0.0062, 0.0026) * G(y - 1.5835, 0.0026) + 0.16 * G(Math.abs(x) - 0.03, 0.018) * G(y - 1.643, 0.006)); const to = [0.62, 0.24, 0.19]; for (let c = 0; c < 3; c++) { let k = col[c] + (lip[c] - col[c]) * l * 0.85; k += (to[c] - k) * b; p.col[(from + i) * 3 + c] = k * (1 - d); } });
}
