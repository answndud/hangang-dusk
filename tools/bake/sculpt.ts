/**
 * 편의점 점원을 빚는다. 왼손으로 계산대를 짚고, 고개를 숙여 오른손 앞의 영수증을 본다.
 * 몸 전체를 거리 함수(sdf.ts)로 빚어 촘촘한 그물 하나를 만들고, clerk.ts가 가까운 것과 먼 것 두 벌로 줄여 저장한다.
 * 발이 0, 앞이 +Z, 점원의 왼쪽이 +X. 계산대 윗면은 0.99m, 점원 쪽 모서리는 z 0.35쯤이다.
 */
import * as THREE from 'three';
import { rgb, v3, type Geo, type RGB } from '../../src/world/geo';
import {
  type Field,
  type P3,
  type Skin,
  ball,
  bell,
  bone,
  carve,
  clamp,
  dim,
  drop,
  egg,
  join,
  mix,
  noise,
  ribbon,
  settle,
  shade,
  shell,
  slope,
  step,
} from './sdf';

const VEST = rgb(0x1f7078),
  VEST_DARK = rgb(0x174f56),
  TRIM = rgb(0xd9a53a),
  SHIRT = rgb(0xcfccc2),
  PANTS = rgb(0x2b2d34),
  SHOE = rgb(0x1a191b),
  ZIP = rgb(0x24282a);
const TONE = rgb(0xd3a68a),
  RED = rgb(0xb9705c),
  LIPS = rgb(0xa9685a),
  DARK = rgb(0x2a1a16);
const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const ridge = (t: number) => (0.5 + 0.5 * Math.sin(t * 6.28319)) ** 1.5;
const V = (p: P3) => v3(p[0], p[1], p[2]);

// ── 뼈대 ─────────────────────────────────────────────
type Arm = { s: number; S: P3; E: P3; W: P3; in: THREE.Vector3; L1: number; L2: number };
/** 어깨와 손목을 정하면 팔꿈치는 pole 쪽으로 굽는다 */
function arm(s: number, S: P3, W: P3, pole: P3, L1 = 0.282, L2 = 0.252): Arm {
  const a = V(S),
    b = V(W),
    d = b.clone().sub(a),
    l = Math.min(d.length(), L1 + L2 - 0.004),
    u = d.normalize(),
    x = (l * l + L1 * L1 - L2 * L2) / (2 * l),
    h = Math.sqrt(Math.max(0, L1 * L1 - x * x)),
    n = V(pole).addScaledVector(u, -V(pole).dot(u)).normalize(),
    e = a.clone().addScaledVector(u, x).addScaledVector(n, h);
  return { s, S, E: [e.x, e.y, e.z], W, in: n.negate(), L1, L2 };
}
const RIGHT = arm(-1, [-0.168, 1.35, 0.052], [-0.098, 1.058, 0.428], [-0.75, -0.35, -0.35]),
  LEFT = arm(1, [0.17, 1.372, 0.03], [0.212, 1.046, 0.372], [0.8, -0.1, -0.6]);

// ── 몸통: 높이마다의 단면. 오른발에 무게를 실어 골반이 오른쪽으로 빠지고 어깨는 오른쪽이 조금 낮다 ──
const RINGS = [
  // y, cx, cz, 가로, 앞뒤
  [0.78, -0.03, -0.012, 0.187, 0.137],
  [0.86, -0.032, -0.014, 0.186, 0.137],
  [0.95, -0.03, -0.012, 0.177, 0.13],
  [1.05, -0.024, 0.0, 0.163, 0.119],
  [1.15, -0.014, 0.014, 0.164, 0.119],
  [1.24, -0.006, 0.026, 0.172, 0.122],
  [1.32, 0.0, 0.033, 0.168, 0.113],
  [1.39, 0.002, 0.034, 0.145, 0.094],
  [1.46, 0.003, 0.036, 0.11, 0.07],
];
const TABLE = Array.from({ length: 137 }, (_, i) => {
  const y = 0.78 + i * 0.005;
  let k = 0;
  while (k < RINGS.length - 2 && RINGS[k + 1][0] < y) k++;
  const q = (n: number) => RINGS[clamp(n, 0, RINGS.length - 1)],
    t = clamp((y - RINGS[k][0]) / (RINGS[k + 1][0] - RINGS[k][0]));
  return [1, 2, 3, 4].map((c) => {
    const [a, b, d, e] = [q(k - 1)[c], q(k)[c], q(k + 1)[c], q(k + 2)[c]];
    return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  });
});
const ring = (y: number) => {
  const f = clamp((y - 0.78) / 0.005, 0, 135.99),
    i = Math.floor(f),
    t = f - i,
    a = TABLE[i],
    b = TABLE[i + 1];
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)] as const;
};
const lean = (x: number, y: number) => y - x * mix(-0.05, 0.062, step(0.9, 1.35, y));
/** 가슴과 배, 어깨까지 이은 몸통 */
const trunk: Field = (x, y0, z) => {
  const y = lean(x, y0),
    [cx, cz, a, b] = ring(y),
    u = Math.abs(x - cx) / a,
    v = Math.abs(z - cz) / b,
    L = Math.sqrt(Math.sqrt(u ** 4 + v ** 4 + 1.5 * u * u * v * v)),
    k = Math.max(L, 0.05),
    gu = (u ** 3 + 0.75 * u * v * v) / k ** 3 / a,
    gv = (v ** 3 + 0.75 * v * u * u) / k ** 3 / b;
  let d = (L - 1) / Math.max(Math.hypot(gu, gv), 4);
  d = carve(d, 1.408 - y, 0.05);
  for (const s of [-1, 1]) d = join(d, bone(x, y, z, [s * 0.028, 1.425, 0.012], [s * 0.148, 1.354, 0.03], 0.042, 0.049), 0.05);
  return d;
};

// ── 소매 ─────────────────────────────────────────────
/** 관절에서 접히고 소맷부리 위에 모이는 주름 */
function sleeve(a: Arm, x: number, y: number, z: number): number {
  const { S, E, W, L1, L2, s } = a,
    d1 = bone(x, y, z, S, E, 0.0535, 0.0465),
    far = d1 > 0.12,
    d2 = bone(x, y, z, E, W, 0.046, 0.0365);
  if (far && d2 > 0.12) return Math.min(d1, d2);
  const t1 = ((x - S[0]) * (E[0] - S[0]) + (y - S[1]) * (E[1] - S[1]) + (z - S[2]) * (E[2] - S[2])) / L1,
    t2 = ((x - E[0]) * (W[0] - E[0]) + (y - E[1]) * (W[1] - E[1]) + (z - E[2]) * (W[2] - E[2])) / L2;
  let d = join(d1, d2, 0.03);
  if (d > 0.03) return d;
  const w = step(-0.022, 0.022, d1 - d2),
    along = mix(Math.min(0.01, t1 - L1), Math.max(-0.01, t2), w),
    k1 = t1 / L1,
    k2 = t2 / L2,
    off = (i: 0 | 1 | 2, p: number) => p - mix(S[i] + (E[i] - S[i]) * k1, E[i] + (W[i] - E[i]) * k2, w),
    rx = off(0, x),
    ry = off(1, y),
    rz = off(2, z),
    r = Math.hypot(rx, ry, rz) + 1e-6,
    inner = (rx * a.in.x + ry * a.in.y + rz * a.in.z) / r,
    side = (rx * 0.7 * s + rz * 0.7) / r;
  const n1 = noise(x * 17 + s * 9, y * 17, z * 17),
    n2 = noise(x * 38, y * 38 + s * 5, z * 38);
  // 팔꿈치: 안쪽은 깊게 접히고 바깥쪽은 당겨진다
  d -=
    0.0068 * bell(along - 0.002, 0.05) * (0.12 + 0.88 * step(-0.25, 0.75, inner)) * (ridge(along / 0.031 + side * 0.55 + n1 * 0.5) - 0.45);
  // 위팔: 어깨에서 팔꿈치로 비스듬히 도는 긴 주름, 늘어진 아래쪽
  d -= (1 - w) * 0.006 * step(0.02, 0.1, t1) * step(0.0, 0.07, L1 - t1) * (ridge(t1 / 0.085 + side * 0.9 + n1 * 0.7 + s * 0.2) - 0.4);
  // 아래팔: 소맷부리 위에 천이 남아 모인다
  if (w > 0) {
    const q = L2 - 0.03 - t2;
    d -=
      0.0062 * step(0.105, 0.015, q) * step(-0.006, 0.008, q) +
      0.0048 * bell(q - 0.022, 0.042) * step(-0.004, 0.006, q) * (ridge(q / 0.023 + side * 0.4 + n1 * 0.6) - 0.45);
    d += 0.0038 * bell(q + 0.001, 0.0035);
  }
  return d - 0.0016 * n1 - 0.0007 * n2;
}
const cuffEnd = (a: Arm, x: number, y: number, z: number) =>
  ((x - a.W[0]) * (a.W[0] - a.E[0]) + (y - a.W[1]) * (a.W[1] - a.E[1]) + (z - a.W[2]) * (a.W[2] - a.E[2])) / a.L2;
/** 소매 끝은 잘리고, 안이 파여 손목과 사이가 뜬다 */
const cloth1 =
  (a: Arm): Field =>
  (x, y, z) => {
    const q = cuffEnd(a, x, y, z),
      d = sleeve(a, x, y, z);
    return q < -0.05 ? d : carve(carve(d, -(q - 0.003), 0.004), Math.max(bone(x, y, z, a.E, a.W, 0.0292), -0.016 - q), 0.003);
  };
const sleeveR = cloth1(RIGHT),
  sleeveL = cloth1(LEFT);
const shirt: Field = (x, y, z) => {
  const t = trunk(x, y, z) + 0.004,
    a = x < 0.03 ? sleeveR(x, y, z) : 1,
    b = x > -0.03 ? sleeveL(x, y, z) : 1;
  let d = join(join(t, a, 0.022), b, 0.022);
  if (y > 1.39 && d < 0.06) d = carve(d, bone(x, y, z, [0.002, 1.449, 0.032], [0.002, 1.6, 0.078], 0.066), 0.006);
  return d;
};

// ── 조끼 ─────────────────────────────────────────────
const zipX = (y: number) => ring(y)[0] + 0.002;
/** 목 둘레와 앞의 V자 트임 */
const neckHole: Field = (x, y0, z) => {
  const y = lean(x, y0),
    r = Math.hypot(x - 0.002, z - 0.03) - 0.073 - Math.max(0, y - 1.44) * 0.5,
    v = Math.max((Math.abs(x - 0.002) - (y - 1.318) * 0.47) * 0.905, 0.05 - z);
  return join(Math.max(r, 1.36 - y), v, 0.012);
};
const holes = [RIGHT, LEFT].map((a) => {
  const d = V(a.E).sub(V(a.S)).normalize(),
    from: P3 = [a.S[0] + a.s * 0.027, a.S[1] + 0.004, a.S[2]],
    to: P3 = [from[0] + a.s * 0.1 + d.x * 0.03, from[1] - 0.012 + d.y * 0.02, from[2] + 0.004];
  return { from, to, a };
});
/** 소매가 나오는 진동 둘레. 겨드랑이 쪽으로 더 깊다 */
const armHole: Field = (x, y, z) => {
  const h = holes[x < 0 ? 0 : 1],
    q = h.a.s * (x - h.from[0]);
  return join(
    bone(x, y, z, h.from, h.to, 0.0645),
    Math.max(egg(x, y, z, [h.from[0] + h.a.s * 0.02, h.from[1] - 0.052, h.from[2] + 0.004], [0.056, 0.06, 0.056]), -q - 0.05),
    0.02,
  );
};
const vestBody: Field = (x, y, z) => {
  let d = trunk(x, y, z);
  {
    const q = x < 0 ? RIGHT.S : LEFT.S;
    d = join(d, ball(x, y, z, q, 0.0555), 0.04) - 0.0095;
  }
  if (d > 0.04 || d < -0.05) return d;
  const cx = ring(y)[0],
    a = Math.atan2(x - cx, z),
    n1 = noise(x * 11 + 3, y * 9, z * 11),
    n2 = noise(x * 27, y * 27 + 7, z * 27),
    sx = x < 0 ? -1 : 1,
    front = step(0.0, 0.07, z);
  // 옷자락: 아래로 갈수록 넓게 물결친다. 앞으로 숙여 배 앞에 천이 남는다
  d -= 0.0085 * step(1.12, 0.83, y) * (ridge(a * 1.15 + n1 * 0.45 + 0.1) - 0.35) + 0.004 * step(1.14, 0.98, y) * front;
  // 오른쪽 허리는 눌려 접히고, 왼쪽은 어깨에서 허리로 당겨진다
  d -= 0.0078 * bell(y - 1.075 - 0.05 * z, 0.075) * step(0.02, -0.11, x) * (ridge((y + z * 0.35 + x * 0.25) / 0.047 + n1 * 0.55) - 0.42);
  d -= 0.0042 * bell(y - 1.1, 0.09) * step(-0.02, 0.1, x) * (ridge((y - x * 0.75 + z * 0.3) / 0.068 + n1 * 0.6) - 0.42);
  // 겨드랑이에서 가슴과 등으로 퍼지는 당김 주름
  {
    const px = Math.abs(x) - 0.142,
      py = y - 1.285 - sx * 0.008,
      r = Math.hypot(px, py, (z - 0.06) * 0.6),
      th = Math.atan2(py, -px + 0.02);
    d -= 0.0062 * bell(r - 0.045, 0.06) * (ridge(th * 0.95 + n1 * 0.35 + sx * 0.15) - 0.42);
  }
  // 지퍼가 천을 당겨 양옆이 우글거린다
  {
    const q = x - zipX(y);
    if (front > 0)
      d -=
        front *
        step(1.34, 1.3, y) *
        (0.0028 * bell(Math.abs(q) - 0.02, 0.013) * (0.6 + 0.6 * ridge(y / 0.041 + sx * 0.23 + n2 * 0.3)) - 0.0026 * bell(q, 0.0055));
  }
  // 옆선
  d += 0.0014 * bell(z - 0.012, 0.003) * step(0.09, 0.12, Math.abs(x - cx));
  return d - 0.0026 * n1 - 0.0008 * n2;
};
const hemY = (x: number, z: number) => 0.822 + 0.006 * noise(x * 9, 0, z * 9) + 0.01 * step(0.05, -0.1, z);
const vest: Field = (x, y, z) => {
  let d = vestBody(x, y, z);
  if (d > 0.05) return d;
  d = carve(d, neckHole(x, y, z), 0.005);
  d = carve(d, armHole(x, y, z), 0.006);
  return carve(d, y - hemY(x, z), 0.006);
};

// ── 머리 (머리 좌표: 귓구멍 높이가 0, 앞이 +Z) ───────────────────
const NECK: P3 = [0.004, 1.541, 0.08],
  HEAD_M = new THREE.Matrix4()
    .compose(v3(...NECK), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -0.1, 0.04, 'YXZ')), v3(1, 1, 1))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0.034, 0.014)),
  HI = HEAD_M.clone().invert().elements;
const inHead =
  (f: Field): Field =>
  (x, y, z) =>
    f(HI[0] * x + HI[4] * y + HI[8] * z + HI[12], HI[1] * x + HI[5] * y + HI[9] * z + HI[13], HI[2] * x + HI[6] * y + HI[10] * z + HI[14]);
const headPt = (x: number, y: number, z: number) => v3(x, y, z).applyMatrix4(HEAD_M);
/** 살로 된 얼굴 */
const face: Field = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = egg(x, y, z, [0, 0.042, -0.002], [0.0745, 0.083, 0.0945]);
  if (d > 0.09) return d;
  d = join(d, egg(x, y, z, [0, -0.018, 0.03], [0.0635, 0.082, 0.0585]), 0.035);
  d = join(d, bone(x, y, z, [0.0505, -0.05, 0.004], [0.017, -0.0915, 0.066], 0.0165, 0.0155), 0.034); // 턱선
  d = join(d, ball(x, y, z, [0, -0.0935, 0.0735], 0.0155), 0.022);
  d = join(d, egg(x, y, z, [0.044, -0.017, 0.0525], [0.02, 0.0165, 0.02]), 0.042); // 광대
  d = join(d, bone(x, y, z, [0.008, 0.0285, 0.0835], [0.044, 0.0275, 0.066], 0.0085, 0.0075), 0.026); // 눈썹뼈
  if (z > 0.02) {
    d = carve(d, egg(x, y, z, [0.0315, 0.0085, 0.097], [0.0185, 0.0125, 0.0155]), 0.026); // 눈구멍
    d = join(d, ball(x, y, z, [0.0315, 0.0055, 0.0683], 0.0143), 0.01); // 내리뜬 눈꺼풀이 덮은 눈알
    // 코: 콧대, 코끝, 콧방울, 콧구멍
    d = join(d, bone(x, y, z, [0, 0.021, 0.0845], [0, -0.027, 0.1015], 0.0052, 0.0072), 0.016);
    d = join(d, egg(x, y, z, [0, -0.0305, 0.1005], [0.0092, 0.0078, 0.0088]), 0.008);
    d = join(d, egg(x, y, z, [0.0118, -0.0335, 0.0915], [0.0046, 0.0058, 0.008]), 0.008);
    d = carve(d, egg(x, y, z, [0.0062, -0.0395, 0.0965], [0.0034, 0.0032, 0.0052]), 0.003);
    d += 0.0007 * bell(Math.hypot(x - 0.0175, y + 0.0305), 0.0035);
    // 입: 이 위로 완만히 솟고, 입술은 살짝만 도톰하다. 입꼬리는 편안하게 올라간다
    d = join(d, egg(x, y, z, [0, -0.0625, 0.0725], [0.027, 0.0225, 0.0152]), 0.022);
    const my = -0.0638 + 0.0021 * step(0.008, 0.025, x) - 0.0007 * bell(x, 0.004),
      wide = step(0.026, 0.014, x);
    d -=
      wide *
      (0.0015 * bell(y - my - 0.0044, 0.0034) * (1 - 0.25 * bell(x, 0.003)) +
        0.0023 * bell(y - my + 0.0052, 0.0042) * step(0.024, 0.01, x));
    d +=
      0.0009 * bell(y - my, 0.0013) * step(0.0235, 0.016, x) +
      0.0008 * bell(Math.hypot(x - 0.0235, y - my), 0.0032) +
      0.0011 * bell(x, 0.0032) * step(-0.06, -0.054, y) * step(-0.042, -0.048, y) +
      0.0011 * bell(y + 0.0785, 0.006) * step(0.022, 0.008, x);
    // 눈꺼풀: 쌍꺼풀 선, 속눈썹 자리의 틈, 눈 밑
    const ex = x - 0.0315,
      lash = 0.0018 - 0.0032 * (1 - (ex / 0.0145) ** 2) + 0.0008 * (ex / 0.0145);
    if (Math.abs(ex) < 0.017)
      d +=
        0.0013 * bell(y - lash, 0.0011) * step(0.0155, 0.0115, Math.abs(ex)) +
        0.0005 * bell(y - lash - 0.0092, 0.0014) * step(0.016, 0.01, Math.abs(ex)) -
        0.0003 * bell(y - lash + 0.006, 0.0032);
    d += 0.0006 * bell((x - 0.021) * 0.72 - (y + 0.047) * -0.69, 0.004) * bell(Math.hypot(x - 0.024, y + 0.048), 0.016); // 입가로 흐르는 옅은 골
  }
  // 귀
  if (x > 0.05 && z > -0.05 && z < 0.03) {
    const a = (z + 0.01) * 0.97 + (y - 0.002) * 0.2,
      b = (y - 0.002) * 0.98 - (z + 0.01) * 0.2,
      out = x - 0.0715 - Math.max(0, -a) * 0.42;
    let e = egg(out, b, a, [0.0045, 0.002, 0], [0.0052, 0.0305, 0.0178]);
    e = carve(e, egg(out, b, a, [0.0105, 0.003, 0.002], [0.0058, 0.0205, 0.0098]), 0.005);
    e = join(e, egg(out, b, a, [0.0052, -0.0235, 0.0035], [0.0042, 0.0078, 0.0072]), 0.005);
    d = join(d, e, 0.006);
  }
  return d;
};
/** 머리카락이 난 정도 0~1. 이마선, 구레나룻, 뒷목으로 옅어진다 */
const hairy = (x0: number, y: number, z: number) => {
  const x = Math.abs(x0),
    n = 0.0035 * noise(x0 * 90, y * 60, z * 90),
    side = 0.036 - 0.02 * step(0.03, -0.01, z);
  const temple = z - (0.033 - 0.45 * Math.max(0, 0.02 - y) - 0.25 * Math.max(0, y - 0.03)),
    burn = -0.02 - y,
    ear = Math.hypot((z + 0.011) * 1.0, (y - 0.002) * 0.62) - 0.0255;
  void side;
  const back = z < -0.022 ? -0.066 - y + 0.12 * Math.max(0, -0.03 - z) : -1,
    frontal = z > 0.03 ? 0.058 - y : -1;
  let q = Math.max(temple, burn - 0.0, back, -ear * step(-0.05, -0.02, y) - (x > 0.045 ? 0 : 1), z > -0.022 ? -0.03 - y : -1);
  if (z > 0.035) q = Math.max(Math.min(q, 0.03), frontal);
  return step(0.013, -0.011, q + n);
};
const headSkin: Field = (x, y, z) => {
  const d = face(x, y, z);
  return d > 0.02 || d < -0.03 ? d : d - 0.005 * hairy(x, y, z) * (0.85 + 0.3 * noise(x * 70, y * 25, z * 70));
};
const headW = inHead(headSkin);
/** 목: 앞으로 기운 기둥에 목빗근이 비스듬히 지난다 */
const neck: Field = (x, y, z) => {
  let d = bone(x, y, z, [0.002, 1.385, 0.014], [0.004, 1.56, 0.074], 0.052, 0.0435);
  const p = headPt(0, -0.045, 0.012);
  d = join(d, bone(x, y, z, [0.003, 1.41, 0.03], [p.x, p.y, p.z], 0.043, 0.03), 0.03);
  for (const s of [-1, 1]) {
    const q = headPt(s * 0.058, -0.035, -0.022);
    d = join(d, bone(x, y, z, [q.x, q.y, q.z], [s * 0.014, 1.392, 0.078], 0.0095, 0.0085), 0.018);
  }
  return d;
};
const headNeck: Field = (x, y, z) => {
  const n = neck(x, y, z),
    h = headW(x, y, z);
  return join(h, n, 0.013);
};

// ── 모자 ─────────────────────────────────────────────
const brim = (x: number, z: number) => 0.0475 + z * 0.17 - 0.02 * x * x * 10;
const capDome: Field = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.05, -0.002], [0.0845, 0.0835, 0.1035]);
  if (Math.abs(d) < 0.02) {
    const a = Math.atan2(x, z + 0.004),
      k = Math.abs((((a / 6.28319) * 6 + 6.5) % 1) - 0.5),
      r = Math.hypot(x, z);
    d +=
      0.0011 * bell(k * r * 1.05, 0.0022) * step(0.01, 0.03, r) -
      0.0045 * bell(y - 0.085, 0.03) * step(0.02, 0.09, z) -
      0.0012 * noise(x * 26, y * 26, z * 26) * step(0.12, 0.07, y);
  }
  return d;
};
const cap: Field = (x, y, z) => {
  const d = capDome(x, y, z);
  if (d > 0.05) return d;
  return carve(d, y - brim(x, z), 0.003);
};
const capW = inHead(cap);
/** 모자 안에 들어가 보이지 않는 자리 */
const underCap = inHead((x, y, z) => Math.max(egg(x, y, z, [0, 0.05, -0.002], [0.0825, 0.0815, 0.1015]), brim(x, z) + 0.008 - y));

// ── 손 ──────────────────────────────────────────────
interface Hand {
  a: Arm;
  bones: [P3, P3, number, number][];
  tips: { p: THREE.Vector3; n: THREE.Vector3; d: THREE.Vector3; r: number }[];
  box: [number, number, number, number, number, number];
}
/** yaw: 손끝이 향하는 쪽, 손가락마다 [벌림, 마디 굽힘, 끝 높이]. 손끝은 계산대에 닿는다 */
function hand(a: Arm, yaw: number, spread: number, curl: number[], lift: number[], thumb: [number, number, number]): Hand {
  const f = v3(Math.sin(yaw), 0, Math.cos(yaw)),
    out = v3(Math.cos(yaw) * a.s, 0, -Math.sin(yaw) * a.s),
    w = V(a.W),
    at = (i: number, k: number, y: number) => w.clone().addScaledVector(f, i).addScaledVector(out, k).setY(y),
    A = (p: THREE.Vector3): P3 => [p.x, p.y, p.z];
  const bones: Hand['bones'] = [],
    tips: Hand['tips'] = [],
    TOP = 0.9905,
    wy = a.W[1];
  const back = w.clone().add(V(a.W).sub(V(a.E)).multiplyScalar(-0.2));
  bones.push([A(back), A(at(0.018, 0, wy - 0.008)), 0.0245, 0.0225]);
  for (let i = 0; i < 4; i++) {
    // 검지, 중지, 약지, 소지
    const k = (i - 1.4) * 0.0195,
      L = [0.086, 0.0885, 0.083, 0.074][i],
      r = [0.0094, 0.0097, 0.0092, 0.0081][i],
      F = [
        [0.043, 0.026, 0.021],
        [0.047, 0.029, 0.022],
        [0.043, 0.027, 0.021],
        [0.034, 0.02, 0.018],
      ][i],
      c = curl[i],
      out1 = (i - 1.4) * spread,
      kn = at(L, k, TOP + 0.0235 + c * 0.012 - Math.abs(i - 1.2) * 0.0016);
    bones.push([A(at(0.022, k * 0.55, wy - 0.011)), A(kn), 0.0135, 0.0108]);
    const p1 = at(L + F[0] * (1 - c * 0.22), k + out1 * 0.045, TOP + 0.0165 + c * 0.018 + lift[i]),
      p2 = at(L + F[0] * (1 - c * 0.22) + F[1] * (1 - c * 0.35), k + out1 * 0.075, TOP + r + 0.0025 + c * 0.004 + lift[i]),
      p3 = at(L + F[0] * (1 - c * 0.22) + F[1] * (1 - c * 0.35) + F[2] * (1 - c * 0.45), k + out1 * 0.09, TOP + r * 0.86 + lift[i]);
    bones.push([A(kn), A(p1), r * 1.12, r * 1.02], [A(p1), A(p2), r * 1.03, r * 0.95], [A(p2), A(p3), r * 0.95, r * 0.84]);
    const d = p3.clone().sub(p2).normalize();
    tips.push({ p: p3, n: v3(0, 1, 0).addScaledVector(d, -d.y).normalize(), d, r });
  }
  const t0 = at(0.02, -0.014, wy - 0.014),
    t1 = at(0.05 + thumb[0], -0.034 - thumb[1], TOP + 0.021),
    t2 = at(0.079 + thumb[0] * 1.4, -0.045 - thumb[1] * 1.2, TOP + 0.0145),
    t3 = at(0.101 + thumb[0] * 1.6, -0.046 - thumb[1] * 1.1 + thumb[2], TOP + 0.0095);
  bones.push([A(t0), A(t1), 0.0155, 0.0128], [A(t1), A(t2), 0.0118, 0.0106], [A(t2), A(t3), 0.0104, 0.0088]);
  {
    const d = t3.clone().sub(t2).normalize();
    tips.push({ p: t3, n: v3(0, 0.8, 0).addScaledVector(out, -0.5).normalize(), d, r: 0.0102 });
  }
  const q = at(0.09, 0, 1.0),
    R = 0.125;
  return { a, bones, tips, box: [q.x - R, 0.985, q.z - R - 0.02, q.x + R, 1.105, q.z + R] };
}
const HR = hand(RIGHT, 0.12, 0.15, [0.12, 0.35, 0.55, 0.7], [0, 0, 0, 0], [0.004, 0.006, 0.004]),
  HL = hand(LEFT, -0.22, 0.2, [0.14, 0.05, 0.14, 0.24], [0, 0, 0, 0], [0.004, 0.014, 0]);
const flesh =
  (h: Hand): Field =>
  (x, y, z) => {
    if (x < h.box[0] - 0.06 || x > h.box[3] + 0.06 || z < h.box[2] - 0.08 || z > h.box[5] + 0.06 || y > 1.2) return 0.06;
    let d = bone(x, y, z, h.bones[0][0], h.bones[0][1], h.bones[0][2], h.bones[0][3]);
    for (let i = 1; i < h.bones.length; i++) {
      const b = h.bones[i],
        k = i >= 17 ? (i === 17 ? 0.016 : 0.005) : (i - 1) % 4 === 0 ? 0.014 : (i - 1) % 4 === 1 ? 0.0065 : 0.003;
      d = join(d, bone(x, y, z, b[0], b[1], b[2], b[3]), k);
    }
    for (const t of h.tips) {
      const px = x - t.p.x,
        py = y - t.p.y,
        pz = z - t.p.z,
        up = px * t.n.x + py * t.n.y + pz * t.n.z;
      if (up > 0 && Math.abs(px) + Math.abs(pz) < 0.03) {
        const l = px * t.d.x + py * t.d.y + pz * t.d.z,
          sx = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - l * l - up * up));
        d += 0.0007 * bell(Math.hypot(sx / (t.r * 0.62), (l - 0.0015) / 0.0062) - 1, 0.22);
      }
    }
    return d;
  };
const fleshR = flesh(HR),
  fleshL = flesh(HL);

// ── 다리와 신발 ─────────────────────────────────────────
const LEGS: [P3, P3, P3][] = [
  [
    [-0.108, 0.88, -0.014],
    [-0.112, 0.47, 0.012],
    [-0.106, 0.085, -0.028],
  ],
  [
    [0.062, 0.87, -0.01],
    [0.098, 0.47, 0.05],
    [0.128, 0.085, 0.012],
  ],
];
const legs: Field = (x, y, z) => {
  let d = egg(x, y, z, [-0.026, 0.875, -0.018], [0.165, 0.11, 0.118]);
  for (const [a, b, c] of LEGS) {
    let q = join(bone(x, y, z, a, b, 0.088, 0.064), bone(x, y, z, b, c, 0.063, 0.053), 0.03);
    if (Math.abs(q) < 0.03)
      q -=
        0.006 * bell(y - 0.47, 0.06) * (ridge((y + z * 0.4) / 0.045) - 0.4) +
        0.007 * step(0.24, 0.1, y) * (ridge((y + x * 0.3) / 0.05 + noise(x * 12, y * 12, z * 12)) - 0.4) +
        0.003 * noise(x * 14, y * 9, z * 14);
    d = join(d, q, 0.03);
  }
  return carve(d, y - 0.075, 0.01);
};
const shoes: Field = (x, y, z) => {
  let d = 1;
  LEGS.forEach(([, , c], i) => {
    const t = i ? 0.35 : -0.12,
      u = (x - c[0]) * Math.cos(t) - (z - c[2]) * Math.sin(t),
      w = (x - c[0]) * Math.sin(t) + (z - c[2]) * Math.cos(t);
    d = Math.min(
      d,
      join(egg(u, y, w, [0, 0.036, 0.105], [0.047, 0.044, 0.088]), egg(u, y, w, [0, 0.05, 0.005], [0.041, 0.062, 0.07]), 0.04),
    );
  });
  return carve(d, y - 0.004, 0.004);
};

/** 옷깃: 목을 두르고 바깥으로 접혀 조끼 위에 눕는다. 앞은 조금 벌어진다 */
function collar(g: Geo, all: Field, nu: number, nv: number) {
  const under: Field = (x, y, z) => Math.min(vestBody(x, y, z), shirt(x, y, z)),
    S = (u: number, v: number) => {
      const a = (u * 2 - 1) * 2.78,
        c = Math.cos(a),
        sn = Math.sin(a),
        f = step(1.25, 2.78, Math.abs(a)),
        base = 1.432 + 0.004 * sn - 0.05 * f,
        h = mix(0.031, 0.025, f),
        w = mix(0.04, 0.066, f ** 2);
      const P = (r: number, y: number) => v3(0.002 + sn * (0.0605 + r), y, 0.018 + (y - 1.4) * 0.3 - c * (0.0585 + r)),
        top = base + h;
      if (v < 0.4) return P(0.002 * (v / 0.4), mix(base - 0.012, top, v / 0.4)); // 아래 끝은 셔츠 속에 묻힌다
      if (v < 0.56) {
        const q = ((v - 0.4) / 0.16) * Math.PI;
        return P(0.002 + 0.0032 * (1 - Math.cos(q)), top + 0.0034 * Math.sin(q));
      }
      // 접힌 깃: 바깥 아래로 눕다가 밑의 옷에 닿으면 그 위로 얹힌다
      const t = (v - 0.56) / 0.44,
        p = P(0.0084 + w * 0.55 * t ** 1.15, top - w * 0.84 * t);
      p.x += Math.sign(a) * 0.01 * f ** 4 * t;
      const e = 0.0034 - 0.0014 * step(0.9, 1, t),
        q = v3(sn * 0.45, 0.8, -c * 0.45).normalize();
      let m = 0;
      while (m < 0.05 && under(p.x + q.x * m, p.y + q.y * m, p.z + q.z * m) < e) m += 0.0012;
      if (m > 0) {
        let lo = m - 0.0012,
          hi = m;
        for (let i = 0; i < 6; i++) {
          const k = (lo + hi) / 2;
          if (under(p.x + q.x * k, p.y + q.y * k, p.z + q.z * k) < e) lo = k;
          else hi = k;
        }
        p.addScaledVector(q, hi);
      }
      return p;
    };
  const pos: THREE.Vector3[] = [],
    nor: THREE.Vector3[] = [],
    tri: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(S(i / nu, j / nv));
  const at = (i: number, j: number) => pos[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++)
      nor.push(
        at(i + 1, j)
          .clone()
          .sub(at(i - 1, j))
          .cross(
            at(i, j + 1)
              .clone()
              .sub(at(i, j - 1)),
          )
          .normalize(),
      );
  // 목 쪽을 보는 세움깃의 안쪽이 바깥(목 쪽)을 향하는지로 앞뒤를 맞춘다
  const flip = nor[Math.round(nu / 2)].z < 0;
  if (flip) for (const n of nor) n.negate();
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = b + nu + 1,
        d = a + nu + 1;
      if (flip) tri.push(a, c, b, a, d, c);
      else tri.push(a, b, c, a, c, d);
    }
  g.mesh(
    pos,
    nor,
    pos.map(() => [0, 0]),
    pos.map((p, i) => {
      const e = Math.floor(i / (nu + 1)) / nv,
        k = shade(all, p.clone().addScaledVector(nor[i], 0.002), nor[i]);
      return dim({ col: SHIRT }, k * (e > 0.93 && e < 0.985 ? 0.86 : 1));
    }),
    tri,
    'body',
  );
}

export function sculpt(g: Geo) {
  const all: Field = (x, y, z) => {
    let d = Math.min(vest(x, y, z), shirt(x, y, z));
    if (y > 1.36) d = Math.min(d, headNeck(x, y, z), capW(x, y, z));
    if (y < 1.2 && z > 0.2) d = Math.min(d, fleshR(x, y, z), fleshL(x, y, z), z > 0.352 + 0.12 * x ? y - 0.99 : 1);
    if (y < 1) d = Math.min(d, legs(x, y, z));
    return d;
  };
  const hp = headPt(0, 0, 0),
    q = new THREE.Vector3(),
    local = (p: THREE.Vector3) =>
      q.set(
        HI[0] * p.x + HI[4] * p.y + HI[8] * p.z + HI[12],
        HI[1] * p.x + HI[5] * p.y + HI[9] * p.z + HI[13],
        HI[2] * p.x + HI[6] * p.y + HI[10] * p.z + HI[14],
      );
  /** 살빛: 볼, 코끝, 귀, 입술은 붉고 눈 둘레와 턱 밑은 가라앉는다 */
  const flushed = (p: THREE.Vector3): Skin => {
    const { x: x0, y, z } = local(p),
      x = Math.abs(x0);
    if (y < -0.13) return { col: TONE, skin: 1 };
    const front = step(0.02, 0.05, z);
    let c = blend(
      TONE,
      RED,
      0.05 +
        0.3 * front * bell(Math.hypot(x - 0.043, (y + 0.02) * 1.1), 0.021) +
        0.3 * front * bell(Math.hypot(x, y + 0.032), 0.014) +
        0.3 * step(0.07, 0.078, x) * step(0.02, 0, z) +
        0.1 * noise(x0 * 40, y * 40, z * 40),
    );
    const my = -0.0638 + 0.0021 * step(0.008, 0.025, x),
      wide = 0.0052 * Math.sqrt(Math.max(0, 1 - (x / 0.0235) ** 2)),
      lip =
        front *
        step(0.0018, -0.001, Math.max(y - my - 0.0068 * Math.sqrt(Math.max(0, 1 - (x / 0.0235) ** 2)), my - y - wide * 1.75)) *
        (x < 0.0235 ? 1 : 0);
    c = blend(c, LIPS, 0.72 * lip);
    c = blend(c, DARK, front * step(0.0245, 0.018, x) * 0.55 * bell(y - my, 0.0013));
    const ex = x - 0.0315,
      lash = 0.0018 - 0.0032 * (1 - (ex / 0.0145) ** 2) + 0.0008 * (ex / 0.0145),
      in1 = step(0.0165, 0.0135, Math.abs(ex));
    c = blend(c, RED, front * 0.2 * bell(Math.hypot(ex, y - 0.004), 0.016));
    c = blend(c, DARK, front * in1 * 0.5 * bell(y - lash, 0.0014));
    c = blend(c, DARK, 0.75 * front * bell(Math.hypot(x - 0.0062, y + 0.0405), 0.0032));
    // 눈썹: 가운데는 진하고 끝으로 가늘어진다
    const by = 0.0262 + 0.0042 * step(0.012, 0.034, x) - 0.0045 * step(0.036, 0.052, x),
      brow = front * step(0.0095, 0.0145, x) * step(0.053, 0.043, x) * bell(y - by, mix(0.0036, 0.0022, step(0.015, 0.05, x)));
    c = blend(c, DARK, 0.82 * Math.min(1, brow * 1.15));
    return { col: c, skin: 1, hair: hairy(x0, y, z) * (z > -0.02 && y < -0.034 ? 0 : 1) };
  };
  shell(g, headNeck, {
    box: [hp.x - 0.1, 1.385, hp.z - 0.125, hp.x + 0.1, hp.y + 0.13, hp.z + 0.14],
    cell: 0.0022,
    paint: flushed,
    all,
    hide: (x, y, z) => Math.min(shirt(x, y, z) + 0.012, y > 1.5 ? underCap(x, y, z) : 1),
  });
  // 손. 손등은 옅게, 마디와 손끝은 붉게
  for (const [h, f] of [
    [HR, fleshR],
    [HL, fleshL],
  ] as const)
    shell(g, f, {
      box: h.box,
      cell: 0.0025,
      all,
      hide: (x, y, z) => (cuffEnd(h.a, x, y, z) < -0.022 ? -1 : 1),
      paint: (p) => {
        let t = 0.08 + 0.1 * noise(p.x * 45, p.y * 45, p.z * 45),
          nail = 0;
        for (const e of h.tips) {
          const dx = p.x - e.p.x,
            dy = p.y - e.p.y,
            dz = p.z - e.p.z,
            r = Math.hypot(dx, dy, dz);
          if (r > 0.02) continue;
          const up = dx * e.n.x + dy * e.n.y + dz * e.n.z,
            l = dx * e.d.x + dy * e.d.y + dz * e.d.z,
            s = Math.sqrt(Math.max(0, r * r - up * up - l * l));
          t = Math.max(t, 0.32 * bell(r, 0.014));
          if (up > 0) nail = Math.max(nail, step(1.08, 0.86, Math.hypot(s / (e.r * 0.62), (l - 0.0015) / 0.0062)));
        }
        for (let i = 0; i < 4; i++) {
          const b = h.bones[2 + i * 4],
            c = h.bones[3 + i * 4];
          for (const e of [b[0], c[0]]) t = Math.max(t, 0.26 * bell(Math.hypot(p.x - e[0], p.y - e[1] - 0.008, p.z - e[2]), 0.009));
        }
        return { col: blend(blend(TONE, RED, t), rgb(0xe0b3a0), nail * 0.75), skin: 1 };
      },
    });
  // 옷
  /** 천장등 아래에서 주름의 윗면은 밝고 아랫면은 어둡다. 구운 빛만으로는 약해서 색에 조금 더한다 */
  const folds =
    (c: RGB, f: Field, k: number) =>
    (p: THREE.Vector3, n: THREE.Vector3): Skin => {
      const m = slope(f, p.x, p.y, p.z, 0.03).normalize(),
        e = clamp(1 + k * (n.y - m.y) + k * 0.35 * (n.x - m.x), 0.55, 1.3);
      return { col: [c[0] * e, c[1] * e, c[2] * e] };
    };
  const plain = (c: RGB) => () => ({ col: c }),
    CUFF = -0.036;
  shell(g, shirt, {
    box: [-0.33, 1.0, -0.13, 0.35, 1.475, 0.46],
    cell: 0.0045,
    all,
    paint: folds(SHIRT, shirt, 0.55),
    hide: (x, y, z) => Math.min(vest(x, y, z) + 0.006, z > 0.2 && y < 1.2 ? CUFF + 0.011 - cuffEnd(x < 0.05 ? RIGHT : LEFT, x, y, z) : 1),
  });
  for (const [a, f] of [
    [RIGHT, sleeveR],
    [LEFT, sleeveL],
  ] as const)
    shell(g, f, {
      box: [a.W[0] - 0.062, a.W[1] - 0.055, a.W[2] - 0.075, a.W[0] + 0.062, a.W[1] + 0.07, a.W[2] + 0.05],
      cell: 0.0023,
      all,
      paint: plain(SHIRT),
      hide: (x, y, z) => cuffEnd(a, x, y, z) - CUFF,
    });
  shell(g, vest, {
    box: [-0.24, 0.8, -0.17, 0.23, 1.5, 0.21],
    cell: 0.0029,
    all,
    paint: folds(VEST, vestBody, 1.15),
    hide: (x, y, z) => trunk(x, y, z) + 0.03,
  });
  shell(g, legs, {
    box: [-0.23, 0.06, -0.18, 0.23, 1.0, 0.16],
    cell: 0.013,
    all,
    paint: plain(PANTS),
    hide: (x, y, z) => vestBody(x, Math.max(y, 0.78), z) + (y < 0.83 ? 1 : 0.004),
  });
  shell(g, shoes, { box: [-0.2, 0, -0.13, 0.26, 0.13, 0.22], cell: 0.011, all, paint: plain(SHOE) });
  // 모자
  const H = headPt(0, 0.08, 0);
  shell(g, capW, { box: [H.x - 0.1, H.y - 0.09, H.z - 0.125, H.x + 0.1, H.y + 0.09, H.z + 0.125], cell: 0.0035, all, paint: plain(VEST) });
  visor(g, all);
  trims(g, all);
  collar(g, all, 84, 26);
}
/** 모자챙: 가운데가 솟고 양 끝이 내려오는 얇은 판 */
function visor(g: Geo, all: Field) {
  const nu = 44,
    nv = 14,
    T = 0.0028,
    P = (u: number, v: number, lift: number) => {
      const a = (u * 2 - 1) * 1.18,
        x0 = Math.sin(a) * 0.0845,
        z0 = Math.cos(a) * 0.1032 - 0.002,
        e = 0.071 * Math.max(0, Math.cos(a * 1.31)) ** 0.62 * v,
        x = x0 * (1 + e * 1.1),
        z = z0 + e,
        y = brim(x0, z0) + 0.0015 - e * 0.13 - 11 * x * x * e * 1.6 - 0.6 * x * x * v;
      return headPt(x, y + lift, z);
    };
  const pos: THREE.Vector3[] = [],
    nor: THREE.Vector3[] = [],
    col: RGB[] = [],
    tri: number[] = [];
  for (const s of [1, -1]) {
    const o = pos.length;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          l = ((s * T) / 2) * (1 - 0.0 * v),
          n = P(Math.min(1, u + 0.01), Math.max(v, 0.05), 0)
            .sub(P(Math.max(0, u - 0.01), Math.max(v, 0.05), 0))
            .cross(P(u, Math.min(1, v + 0.05), 0).sub(P(u, Math.max(0, v - 0.05), 0)))
            .normalize();
        if (n.dot(headPt(0, 1, 0).sub(headPt(0, 0, 0))) * s < 0) n.negate();
        const p = P(u, v, l);
        pos.push(p);
        nor.push(n);
        col.push(dim({ col: s > 0 ? VEST : VEST_DARK }, shade(all, p, n)));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = o + j * (nu + 1) + i,
          b = a + 1,
          c = b + nu + 1,
          d = a + nu + 1;
        if (s > 0) tri.push(a, c, b, a, d, c);
        else tri.push(a, b, c, a, c, d);
      }
  }
  const o = pos.length;
  for (let i = 0; i <= nu; i++)
    for (const s of [1, -1]) {
      const u = i / nu,
        p = P(u, 1, (s * T) / 2),
        n = P(u, 1, 0)
          .sub(P(u, 0.8, 0))
          .normalize();
      pos.push(p);
      nor.push(n);
      col.push(TRIM);
    }
  for (let i = 0; i < nu; i++) {
    const a = o + i * 2;
    tri.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  g.mesh(
    pos,
    nor,
    pos.map(() => [0, 0]),
    col,
    tri,
    'body',
  );
}
/** 단, 지퍼, 봉제선, 주머니, 이름표. 모두 옷의 굴곡을 따라 붙는다 */
function trims(g: Geo, all: Field) {
  const FRONT = v3(0, 0, 1),
    c = (r: RGB, k = 1): Skin => ({ col: [r[0] * k, r[1] * k, r[2] * k] });
  const down =
    (x: (y: number) => number, y0: number, y1: number, z = 0.22) =>
    (u: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
      const y = mix(y0, y1, u);
      return [drop(vestBody, v3(x(y), y, z), FRONT, 0, 0.2), v3(1, 0, 0), FRONT];
    };
  // 지퍼: 양옆의 노란 테이프와 가운데의 이
  ribbon(g, vestBody, 64, 4, 0.0165, 0.0021, down(zipX, 1.312, 0.832), (_, v) => c(TRIM, v > 0.4 && v < 0.6 ? 0.7 : 1), all);
  ribbon(g, vestBody, 150, 2, 0.0058, 0.0031, down(zipX, 1.314, 0.832), (u) => c(ZIP, 0.7 + 0.9 * (Math.round(u * 150) % 2)), all);
  const around =
    (y: (a: number) => number, k = 1) =>
    (u: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
      const a = u * 6.28319 * k,
        q = y(a),
        [cx, cz, A, B] = ring(q);
      return [v3(cx + Math.sin(a) * (A + 0.012), q, cz + Math.cos(a) * (B + 0.012)), v3(0, 1, 0), v3(Math.sin(a), 0, Math.cos(a))];
    };
  ribbon(
    g,
    vestBody,
    90,
    3,
    0.018,
    0.0024,
    around(() => 0.838),
    () => c(TRIM),
    all,
  );
  // 진동 둘레와 앞섶의 두툼한 단
  const edge = (p: THREE.Vector3, hole: Field) => {
    for (let i = 0; i < 10; i++) {
      settle(hole, p, 1, 0.002, 0.0034);
      settle(vestBody, p, 1, 0.002, -0.001);
    }
    return p;
  };
  for (const h of holes) {
    const o = V(h.from),
      ax = V(h.to).sub(V(h.from)).normalize(),
      e1 = v3(0, 0, 1).addScaledVector(ax, -ax.z).normalize(),
      e2 = ax.clone().cross(e1);
    o.addScaledVector(ax, -0.03);
    const m = 56;
    cord(
      g,
      Array.from({ length: m }, (_, i) => {
        const a = (i / m) * 6.28319;
        return edge(
          o
            .clone()
            .addScaledVector(e1, Math.cos(a) * 0.058)
            .addScaledVector(e2, Math.sin(a) * 0.058),
          armHole,
        );
      }),
      0.0026,
      true,
      VEST,
      all,
      6,
    );
  }
  cord(
    g,
    Array.from({ length: 41 }, (_, i, q = 40) => {
      const t = (i / q) * 2 - 1,
        y = 1.317 + 0.1 * Math.abs(t); // 끝은 깃 밑에 숨는다
      return drop(vestBody, v3(0.002 + Math.sign(t) * Math.max(0, y - 1.318) * 0.47, y, 0.22), FRONT, 0, 0.22);
    }),
    0.0028,
    false,
    VEST,
    all,
    6,
  );
  ribbon(
    g,
    vestBody,
    90,
    1,
    0.0016,
    0.0012,
    around(() => 0.8515),
    () => c(VEST, 0.5),
    all,
  );
  // 비스듬한 주머니: 덧댄 입구와 그 둘레의 박음질
  for (const s of [-1, 1]) {
    const P = (u: number, off = 0): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
      const y = mix(1.045, 0.925, u),
        x = ring(y)[0] + s * (mix(0.083, 0.122, u) + off);
      return [drop(vestBody, v3(x, y, 0.22), FRONT, 0, 0.2), v3(s * 0.95, 0.3, 0), FRONT];
    };
    ribbon(
      g,
      vestBody,
      24,
      4,
      0.017,
      0.0036,
      (u) => P(u),
      (u, v) => c(VEST_DARK, v < 0.3 ? 0.55 : u < 0.05 || u > 0.95 ? 0.7 : 1),
      all,
      s < 0,
    );
    ribbon(
      g,
      vestBody,
      24,
      1,
      0.0014,
      0.0012,
      (u) => P(u, 0.0125),
      () => c(VEST, 0.5),
      all,
      s < 0,
    );
  }
  // 목둘레와 앞섶을 따라가는 박음질
  for (const s of [-1, 1])
    ribbon(
      g,
      vestBody,
      24,
      1,
      0.0014,
      0.0012,
      (u) => {
        const y = mix(1.3, 1.408, u);
        return [drop(vestBody, v3(0.002 + s * (0.013 + Math.max(0, y - 1.312) * 0.5), y, 0.22), FRONT, 0, 0.2), v3(1, -0.4 * s, 0), FRONT];
      },
      () => c(VEST, 0.5),
      all,
      true,
    );
  // 셔츠 앞단추
  {
    const p = settle(shirt, v3(0.003, 1.372, 0.2), 6, 0.002),
      m = slope(shirt, p.x, p.y, p.z, 0.004).normalize();
    g.at(
      p.x,
      p.y,
      p.z,
      Math.atan2(m.x, m.z),
      () => {
        g.use('paint', rgb(0xe8e4da));
        g.at(0, 0, 0, 0, () => g.cyl(0.0052, 0.0046, 0.0022, 0, 0, 0, 14), Math.PI / 2);
      },
      -Math.asin(clamp(m.y, -1, 1)),
    );
  }
  // 속눈썹과 다문 입술 사이의 가는 선
  const FACE = headPt(0, 0, 1).sub(headPt(0, 0, 0)),
    UP = headPt(0, 1, 0).sub(headPt(0, 0, 0)),
    line = (w: number, col: RGB, m: number, y: (x: number) => number, x0: number, x1: number, z: number, taper: number) => {
      for (const s of [-1, 1]) {
        const at = (u: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
          const x = mix(x0, x1, u);
          return [headPt(s * x, y(x), z), UP.clone().multiplyScalar(mix(1, taper, Math.abs(u * 2 - 1) ** 2)), FACE];
        };
        ribbon(
          g,
          headW,
          m,
          2,
          w,
          0.0009,
          at,
          () => ({ col }),
          () => 1,
          s < 0,
        );
      }
    };
  // 내리뜬 눈: 눈꺼풀 아래로 눈동자가 조금 보인다
  for (const s of [-1, 1])
    ribbon(
      g,
      headW,
      24,
      2,
      0.0034,
      0.0006,
      (u) => {
        const x = mix(0.019, 0.0445, u),
          e = (x - 0.0315) / 0.0145;
        return [
          headPt(s * x, 0.0016 - 0.0032 * (1 - e * e) + 0.0008 * e - 0.0017 * (1 - e * e), 0.12),
          UP.clone().multiplyScalar(Math.max(0.1, 1 - (u * 2 - 1) ** 2)),
          FACE,
        ];
      },
      (u) => ({ col: blend(rgb(0x2b1d18), rgb(0xb7a79b), step(0.17, 0.24, Math.abs(u - 0.5 + s * 0.04))) }),
      () => 1,
      s < 0,
    );
  line(
    0.0019,
    DARK,
    20,
    (x) => {
      const e = (x - 0.0315) / 0.0145;
      return 0.0016 - 0.0032 * (1 - e * e) + 0.0008 * e;
    },
    0.0175,
    0.0462,
    0.12,
    0.35,
  );
  line(0.0009, rgb(0x5a332a), 14, (x) => -0.0638 + 0.0021 * step(0.008, 0.025, x) - 0.0007 * bell(x, 0.004), 0, 0.0222, 0.13, 0.5);
  // 이름표 판. 그림은 화면에서 같은 자리(tagSpot)에 붙인다
  {
    const [x, y, z, ry, rx, rz] = tagSpot();
    g.at(
      x,
      y,
      z,
      ry,
      () => {
        g.use('paint', rgb(0xf0eee6));
        g.box(0.062, 0.022, 0.0032, 0, 0, 0);
      },
      rx,
      rz,
    );
  }
  // 모자의 띠와 물결 표식, 꼭지
  ribbon(
    g,
    capW,
    72,
    2,
    0.0066,
    0.001,
    (u) => {
      const a = u * 6.28319,
        x = Math.sin(a) * 0.086,
        z = Math.cos(a) * 0.104 - 0.002,
        y = brim(x, z) + 0.0072;
      return [headPt(x, y, z), headPt(0, 1, 0).sub(headPt(0, 0, 0))];
    },
    () => c(TRIM),
    all,
  );
  for (const e of [-0.006, 0.006])
    ribbon(
      g,
      capW,
      24,
      1,
      0.0034,
      0.0012,
      (u) => {
        const x = (u - 0.5) * 0.046;
        return [settle(capW, headPt(x, 0.0845 + e + Math.sin(u * 18.85) * 0.0026, 0.103), 4), headPt(0, 1, 0).sub(headPt(0, 0, 0))];
      },
      () => c(TRIM),
      all,
    );
  {
    const top = headPt(0, 0.1335, -0.002);
    g.use('body', VEST_DARK);
    shell(g, (x, y, z) => egg(x, y, z, [top.x, top.y, top.z], [0.0078, 0.0046, 0.0078]), {
      box: [top.x - 0.012, top.y - 0.008, top.z - 0.012, top.x + 0.012, top.y + 0.008, top.z + 0.012],
      cell: 0.003,
      all: () => 1,
      paint: () => c(VEST_DARK),
    });
  }
}
/** 점들을 잇는 가는 끈 */
function cord(g: Geo, pts: THREE.Vector3[], r: number, closed: boolean, col: RGB, all: Field, sides: number) {
  const n = pts.length,
    pos: THREE.Vector3[] = [],
    nor: THREE.Vector3[] = [],
    cs: RGB[] = [],
    tri: number[] = [],
    at = (i: number) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  pts.forEach((p, i) => {
    const t = at(i + 1)
        .clone()
        .sub(at(i - 1))
        .normalize(),
      m = slope(vestBody, p.x, p.y, p.z, 0.004),
      a = m.addScaledVector(t, -m.dot(t)).normalize(),
      b = t.clone().cross(a);
    for (let k = 0; k < sides; k++) {
      const w = (k / sides) * 6.28319,
        d = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)),
        q = p.clone().addScaledVector(d, r);
      pos.push(q);
      nor.push(d);
      cs.push(dim({ col }, Math.max(0.3, shade(all, q.clone().addScaledVector(d, 0.001), d))));
    }
  });
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k,
        b = i * sides + ((k + 1) % sides),
        c = ((i + 1) % n) * sides + ((k + 1) % sides),
        d = ((i + 1) % n) * sides + k;
      tri.push(a, b, c, a, c, d);
    }
  g.mesh(
    pos,
    nor,
    pos.map(() => [0, 0]),
    cs,
    tri,
    'body',
  );
}
/** 왼쪽 가슴, 옷의 기울기를 따라 붙는 자리: 위치와 세 회전각 */
export function tagSpot(lift = 0.0036): [number, number, number, number, number, number] {
  const p = drop(vestBody, v3(0.083, 1.262, 0.22), v3(0, 0, 1), 0, 0.2),
    m = slope(vestBody, p.x, p.y, p.z, 0.02).normalize();
  p.addScaledVector(m, lift);
  return [p.x, p.y, p.z, Math.atan2(m.x, m.z), -Math.asin(clamp(m.y, -1, 1)), -0.045];
}
