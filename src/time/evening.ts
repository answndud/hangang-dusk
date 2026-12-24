/**
 * 일몰 후 경과 시간(분) 하나로 정해지는 모든 빛.
 * 하늘색은 '최종 화면에서 보일 색'으로 적고, 톤 매핑과 노출을 거꾸로 풀어 장면의 밝기로 바꾼다.
 */
export const T_MIN = 3,
  T_MAX = 50;
type V3 = [number, number, number];

const s2l = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hex = (h: string): V3 => [0, 2, 4].map((i) => s2l(parseInt(h.slice(i, i + 2), 16) / 255)) as V3;
const toLab = ([r, g, b]: V3): V3 => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromLab = ([L, a, b]: V3): V3 => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

/** 톤 매핑: 어두운 쪽은 그대로, 밝은 쪽만 부드럽게 눌러 준다. post.ts의 셰이더와 같은 식이어야 한다. */
export const SHOULDER = 0.6;
const untone = (y: number) =>
  y <= SHOULDER ? Math.max(y, 0) : SHOULDER - (1 - SHOULDER) * Math.log(1 - Math.min((y - SHOULDER) / (1 - SHOULDER), 0.985));

const T = [3, 9, 15, 22, 30, 40, 50];
/** 고도(도)별 색. 해가 진 쪽 5개 + 해에서 먼 쪽 지평선과 중간 2개. 15분은 사용자가 고른 사진의 값이다. */
const EL = [0, 5, 14, 27, 42];
const SKY: string[][] = [
  ['FFB27A', 'FBC39B', 'EFD3C8', 'C6CFEA', 'A6BEEB', 'D5BFD0', 'B4BDE4'],
  ['FCC09C', 'F5C6B6', 'E6D0DF', 'B9C1F0', '9CB1F0', 'C8BAD8', 'ABB5E8'],
  ['F6CDBF', 'EDC9D3', 'D8CCF5', '9AA8F3', '8499F1', 'BDB6DE', '9FAAEC'],
  ['D9A2B0', 'BF9CC4', '9A97D6', '6E80CC', '5770C0', '7F86C0', '6478C2'],
  ['9A6C94', '6F5F9C', '4E5A9C', '3A5093', '2F4A8C', '44568F', '3A5090'],
  ['544872', '3E4578', '2A3C72', '20346A', '1C2F62', '2B3A68', '22356A'],
  ['353250', '273054', '1A284E', '152245', '121C3D', '222B50', '18254A'],
];
const CLOUD: string[][] = [
  // 그늘, 밝은 가장자리
  ['A996BE', 'FFBCA6'],
  ['9F92C2', 'F0BFC2'],
  ['877DB8', 'D0B0D6'],
  ['686BA8', '9A84B8'],
  ['3D4678', '5E5790'],
  ['27305A', '3C3D68'],
  ['1E2644', '35344F'],
];
/** 눈의 적응. 많이 올리면 하늘은 밤인데 등불이 비춘 땅만 저녁처럼 밝아진다 */
const EXPOSURE = [0.9, 0.95, 1.0, 1.04, 1.08, 1.1, 1.1];

/** 꺾이지 않고 넘치지도 않는 보간 (단조 3차) */
function mono(ys: number[], t: number): number {
  const n = T.length;
  t = Math.min(Math.max(t, T[0]), T[n - 1]);
  let i = 0;
  while (i < n - 2 && t > T[i + 1]) i++;
  const d = (k: number) => (ys[k + 1] - ys[k]) / (T[k + 1] - T[k]);
  const m = (k: number) => {
    if (k === 0) return d(0);
    if (k === n - 1) return d(n - 2);
    const a = d(k - 1),
      b = d(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = T[i + 1] - T[i],
    u = (t - T[i]) / h,
    u2 = u * u,
    u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * h * m(i + 1);
}
const labTable = (rows: string[][]) =>
  rows[0].map((_, c) => {
    const l = rows.map((r) => toLab(hex(r[c])));
    return [0, 1, 2].map((k) => l.map((v) => v[k]));
  });
const SKY_LAB = labTable(SKY),
  CLOUD_LAB = labTable(CLOUD);
const at = (tab: number[][][], c: number, t: number): V3 => [0, 1, 2].map((k) => mono(tab[c][k], t)) as V3;
const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

export const LUT_W = 32,
  LUT_H = 96;
/** LUT 세로축은 고도의 제곱근. 지평선 근처를 촘촘하게 담는다. */
export const elevOfRow = (j: number) => (j / (LUT_H - 1)) ** 2 * 90;

/** 현장 좌표에서 해가 진 방향 (방위각 245도) */
export const SUN_DIR: [number, number] = [-Math.SQRT1_2, Math.SQRT1_2];

/** 인공조명 세기: 편의점, 공원등, 교각 주황, 상판 초록, 위층 가로등 */
export const GAIN = [3.3, 14.0, 2.8, 2.0, 1.2];

export interface Evening {
  minutes: number;
  exposure: number;
  lut: Float32Array; // LUT_W x LUT_H RGBA, 가로축은 해 방향과의 cos (-1..1)
  cloudDark: V3;
  cloudLit: V3;
  bases: V3[]; // 미리 구운 빛 8갈래에 곱할 색
  windowFrac: number; // 건물 창이 켜진 비율
  haze: V3;
}
/** 빛 갈래 번호. tools/bake와 셰이더가 함께 쓴다. */
export type BasisName = 'skySun' | 'skyTop' | 'skyFar' | 'store' | 'park' | 'orange' | 'green' | 'road';
export const BASIS: Record<BasisName, number> = { skySun: 0, skyTop: 1, skyFar: 2, store: 3, park: 4, orange: 5, green: 6, road: 7 };
/** 8비트로 담을 때의 최댓값 */
export const BAKE_RANGE = [1, 1, 1, 6, 4, 8, 8, 4];

/** 하늘을 세 갈래로 나누는 비중 */
export function skyWeights(x: number, y: number, z: number): V3 {
  const l = Math.hypot(x, z) || 1;
  return weightsByCos((x * SUN_DIR[0] + z * SUN_DIR[1]) / l, y);
}
function weightsByCos(c: number, y: number): V3 {
  const low = 1 - smooth(0.08, 0.6, y);
  const s = smooth(-0.35, 0.85, c);
  return [low * s, 1 - low, low * (1 - s)];
}

export function evening(minutes: number, lut: Float32Array = new Float32Array(LUT_W * LUT_H * 4)): Evening {
  const t = Math.min(Math.max(minutes, T_MIN), T_MAX),
    exposure = mono(EXPOSURE, t);
  const st = SKY_LAB.map((_, c) => at(SKY_LAB, c, t));
  const out = (lab: V3): V3 => fromLab(lab).map((v) => untone(v) / exposure) as V3;
  const sum: V3[] = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    w = [0, 0, 0];
  const col = (el: number, s: number): V3 => {
    const f = [mix3(st[5], st[0], s), mix3(mix3(st[5], st[6], 0.35), st[1], s), mix3(st[6], st[2], Math.min(1, s * 1.05)), st[3], st[4]];
    let i = 0;
    while (i < EL.length - 2 && el > EL[i + 1]) i++;
    const u = Math.min(Math.max((el - EL[i]) / (EL[i + 1] - EL[i]), 0), 1);
    const m = (k: number, c: number) => (k <= 0 || k >= EL.length - 1 ? 0 : (f[k + 1][c] - f[k - 1][c]) / (EL[k + 1] - EL[k - 1]));
    const h = EL[i + 1] - EL[i],
      u2 = u * u,
      u3 = u2 * u;
    return [0, 1, 2].map(
      (c) =>
        (2 * u3 - 3 * u2 + 1) * f[i][c] + (u3 - 2 * u2 + u) * h * m(i, c) + (3 * u2 - 2 * u3) * f[i + 1][c] + (u3 - u2) * h * m(i + 1, c),
    ) as V3;
  };
  for (let j = 0; j < LUT_H; j++)
    for (let i = 0; i < LUT_W; i++) {
      const el = elevOfRow(j),
        c = -1 + (2 * i) / (LUT_W - 1),
        y = Math.sin((el * Math.PI) / 180),
        k = (j * LUT_W + i) * 4;
      const v = out(col(el, smooth(-0.35, 0.95, c)));
      lut[k] = v[0];
      lut[k + 1] = v[1];
      lut[k + 2] = v[2];
      lut[k + 3] = 1;
      // 갈래별 평균색. 입체각과 지평선 가중을 함께 준다.
      const dEl = (2 * Math.sqrt(el / 90) * 90) / (LUT_H - 1),
        sa = (Math.cos((el * Math.PI) / 180) * dEl) / Math.max(Math.sqrt(1 - c * c), 0.25);
      const sw = weightsByCos(c, y);
      for (let b = 0; b < 3; b++) {
        const q = sa * sw[b];
        w[b] += q;
        for (let n = 0; n < 3; n++) sum[b][n] += v[n] * q;
      }
    }
  const sky = sum.map((s, b) => s.map((v) => v / w[b]) as V3);
  const on = (a: number, b: number) => smooth(a, b, t),
    scale = (h: string, k: number) => hex(h).map((v) => v * k) as V3;
  return {
    minutes: t,
    exposure,
    lut,
    cloudDark: out(at(CLOUD_LAB, 0, t)),
    cloudLit: out(at(CLOUD_LAB, 1, t)),
    bases: [
      sky[0],
      sky[1],
      sky[2],
      scale('FFE3BC', GAIN[0]),
      scale('FFDCA8', GAIN[1] * on(8, 11.5)),
      scale('FFB070', GAIN[2] * on(10.5, 14)),
      scale('8AD0A0', GAIN[3] * on(11.5, 15)),
      scale('FFE0B0', GAIN[4] * on(8.5, 12.5)),
    ],
    windowFrac: 0.05 + 0.25 * on(3, 18) + 0.1 * on(15, 45),
    haze: out(mix3(mix3(col(1.5, 0.6), col(6, 0.3), 0.6), [0.36, 0, -0.06], 0.42)),
  };
}
