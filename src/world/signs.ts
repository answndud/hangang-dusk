/** 글자와 그림이 들어가는 판의 자리표. 그림은 render/signArt.ts가 한 장의 큰 종이에 그린다. [x, y, 폭, 높이] 픽셀 */
export const ATLAS = 2048;
const R: Record<string, [number, number, number, number]> = {
  store: [0, 0, 1440, 170], chicken: [1440, 0, 608, 170], poster2f: [0, 170, 480, 640],
  park: [480, 170, 760, 500], menu: [1240, 170, 340, 520], bike: [1580, 170, 300, 520],
  ramen: [480, 670, 620, 130], panel: [1100, 690, 260, 180], life: [1360, 690, 240, 150], cctv: [1600, 690, 240, 170], mat: [1840, 690, 200, 130],
  bin0: [0, 810, 150, 150], bin1: [150, 810, 150, 150], bin2: [300, 810, 150, 150], bin3: [450, 810, 150, 150],
  headDrink: [600, 890, 560, 60], headRamen: [1160, 890, 400, 60], headSnack: [1560, 890, 400, 60],
  ramenGuide: [1340, 1090, 340, 180], hot: [1690, 1090, 120, 120],
  p0: [0, 960, 220, 310], p1: [220, 960, 220, 310], p2: [440, 960, 220, 310], p3: [660, 960, 220, 310],
  wood: [880, 960, 160, 160], notice: [1040, 960, 300, 210], rail: [1340, 960, 420, 120], door: [1760, 960, 260, 120],
};
for (let i = 0; i < 12; i++) R[`pack${i}`] = [i * 100, 1280, 100, 140];
for (let i = 0; i < 12; i++) R[`cup${i}`] = [(i % 6) * 340, 1430 + Math.floor(i / 6) * 100, 340, 100];
for (let i = 0; i < 12; i++) R[`can${i}`] = [i * 160, 1640, 160, 100];
for (let i = 0; i < 12; i++) R[`box${i}`] = [i * 160, 1750, 160, 110];
export const SIGNS = R;
/** 그림판 좌표 → uv (왼쪽 아래, 오른쪽 위) */
export const signUv = (name: string): [number, number, number, number] => { const r = R[name]; if (!r) throw new Error(`없는 그림: ${name}`); const e = 1; return [(r[0] + e) / ATLAS, 1 - (r[1] + r[3] - e) / ATLAS, (r[0] + r[2] - e) / ATLAS, 1 - (r[1] + e) / ATLAS]; };
