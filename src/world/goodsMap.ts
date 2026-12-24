/** 상품 그림판의 자리표. 그림은 render/goodsArt.ts가 그린다. [x, y, 폭, 높이] 픽셀 */
export const GOODS_W = 4096,
  GOODS_H = 2560;
const R: Record<string, [number, number, number, number]> = {};
for (let i = 0; i < 12; i++) {
  R[`pack${i}`] = [i * 340, 0, 340, 476];
  R[`box${i}`] = [i * 340, 478, 340, 380];
  R[`cup${i}`] = [(i % 6) * 680, 860 + Math.floor(i / 6) * 218, 680, 216];
  R[`can${i}`] = [(i % 8) * 512, 1298 + (i >> 3) * 442, 512, 440];
  R[`tag${i}`] = [2048 + (i % 6) * 256, 1742 + (i >= 6 ? 142 : 0), 254, 140];
}
for (let i = 0; i < 4; i++) R[`lid${i}`] = [i * 262, 2184, 260, 260];
Object.assign(R, {
  screen: [1050, 2184, 640, 370],
  pos: [1692, 2184, 560, 370],
  pad: [2254, 2184, 220, 330],
  potato: [2476, 2184, 420, 220],
  coffee: [2898, 2184, 360, 340],
  coffeeSay: [3260, 2184, 420, 260],
  gum0: [2048, 2028, 150, 100],
  gum1: [2200, 2028, 150, 100],
  gum2: [2352, 2028, 150, 100],
  gum3: [2504, 2028, 150, 100],
  open: [2656, 2028, 640, 150],
  bell: [3300, 2028, 300, 150],
  bread: [3602, 2028, 300, 150],
  micro: [3682, 2184, 200, 340],
  exit: [3584, 1742, 500, 140],
  news: [3884, 2184, 210, 340],
  name: [3906, 2028, 188, 56],
  staff: [2476, 2408, 420, 120],
} satisfies typeof R);
export const GOODS = R;
export const goodsUv = (name: string): [number, number, number, number] => {
  const r = R[name];
  if (!r) throw new Error(`없는 상품 그림: ${name}`);
  const e = 1.5;
  return [(r[0] + e) / GOODS_W, 1 - (r[1] + r[3] - e) / GOODS_H, (r[0] + r[2] - e) / GOODS_W, 1 - (r[1] + e) / GOODS_H];
};
