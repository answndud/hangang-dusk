/**
 * 장면 전체의 치수. 단위는 m, Y가 위, 북쪽 -Z, 동쪽 +X, 원점은 대표 구도 카메라 바로 아래 지면.
 *
 * 다리와 강변은 '현장 좌표'로 배치한다. 세계 좌표를 Y축으로 -20도 돌린 것으로,
 * 현장 +Z는 다리가 뻗는 방향(방위각 200도, 강 쪽), 현장 -X는 강변을 따라 서쪽(방위각 290도)이다.
 *
 * [공개 자료] 총길이 1211, 위층 폭 27, 아래층 폭 10.8, 주경간 90, 전동차 1량 20 x 3.1
 * [사진 비례로 추정] 그 밖의 다리 치수. 옆모습 사진에서 교각 간격 90m를 자로 삼아 구했다.
 */
export const SITE_ROT = (-20 * Math.PI) / 180;

export const EYE = 1.65;
export const WATER_Y = -2.0;

export const BRIDGE = {
  x: -98, // 현장 좌표에서 다리 중심선
  zNorth: -330,
  zSouth: 1010,
  span: 90,
  firstPierZ: 45, // 강 쪽 첫 V자 교각
  vPierCount: 8,
  upperWidth: 27,
  roadY: 30.4,
  girderBottomY: 28.0, // 위층 주거더 밑면
  girderX: 7.6, // 중심선에서 주거더와 V자 부재까지
  slabT: 0.5,
  lowerWidth: 10.8,
  railY: 21.2, // 레일 윗면
  railGirderBottomY: 17.0,
  pierTopY: 16.0,
  pierW: 15.6, // 다리 폭 방향
  pierT: 5.0, // 다리 길이 방향
  legReach: 27, // 교각 중심에서 V자 윗끝까지의 수평 거리
  trackX: 2.1, // 중심선에서 각 선로 중심까지
} as const;

export const TRAIN = { cars: 8, carLen: 20, gap: 0.5, width: 3.12, height: 3.75, floor: 1.1 } as const;
export const TRAIN_LEN = TRAIN.cars * TRAIN.carLen;

/** ?train=0..1 → 편성 중앙의 현장 z. 0.5가 대표 구도에서 가장 보기 좋은 자리다. */
export const trainParamToZ = (t: number) => (t < 0.5 ? -260 + (95 + 260) * (t / 0.5) : 95 + (450 - 95) * ((t - 0.5) / 0.5));

export const SHORE = {
  edgeZ: 20, // 호안 윗선
  railZ: 18.8,
  bikeZ0: 13.6,
  bikeZ1: 17.8,
  toeZ: 25, // 호안이 물에 닿는 곳
  farZ: 950, // 강 건너
} as const;

export const STORE = { x: -45, z: 8.2, w: 8.8, d: 7.0, h: 6.2, rot: Math.PI / 2 - 0.22 } as const; // 실제 위치와 다르다. 구도를 위해 옮겼다.

/**
 * 매장 안 배치. 편의점 로컬 좌표(+Z 정면, -X 강 쪽). 형태(shop.ts), 충돌(colliders.ts), 자동문(door.ts), 창 밖 가려내기(portal.ts)가 함께 쓴다.
 * floor는 매장 바닥 높이, in*은 벽 안쪽 면.
 */
export const SHOP = {
  floor: 0.18,
  x0: -4.24,
  x1: 4.24,
  z0: -3.34,
  z1: 3.35,
  ceil: 2.97,
  river: { z0: -1.95, z1: 3.05, y0: 0.86, y1: 2.8 }, // 강 쪽 벽의 넓은 창
  door: { x0: -0.75, x1: 0.9, z: 3.35, leafZ: 3.265, slide: 0.76, top: 2.3 },
  rows: { z: [-1.2, 0.6], x0: -2.35, x1: 0.86, d: 0.72, h: 1.42 },
  fridge: { x0: -4.15, x1: -0.05, z: -2.52 },
  ramen: { x0: 0.18, x1: 3.32, z: -2.96 },
  counter: { x0: 2.2, x1: 2.9, z0: -0.55, z1: 2.05 },
  gateZ: 2.0,
  clerk: [3.25, 1.0],
  micro: { x: 3.7, z0: -2.3, z1: -0.9 },
  low: { x: -3.92, z0: -1.9, z1: -0.6 },
  bar: { z0: 2.79, x0: -4.05, x1: -1.0 },
  riverBar: { x: -3.8, z0: -0.35, z1: 2.35 },
  stools: [
    [-2.95, 2.5],
    [-2.15, 2.5],
    [-1.4, 2.5],
    [-3.4, 0.1],
    [-3.4, 0.95],
    [-3.4, 1.8],
  ] as [number, number][],
  ramp: { z0: 4.05, z1: 4.75 }, // 문 앞 경사판
} as const;
/** 현장 좌표 → 편의점 로컬 */
export const toStore = (x: number, z: number): [number, number] => {
  const c = Math.cos(STORE.rot),
    s = Math.sin(STORE.rot),
    a = x - STORE.x,
    b = z - STORE.z;
  return [a * c - b * s, a * s + b * c];
};
export const fromStore = (x: number, z: number): [number, number] => {
  const c = Math.cos(STORE.rot),
    s = Math.sin(STORE.rot);
  return [STORE.x + x * c + z * s, STORE.z - x * s + z * c];
};
/** 벽 안쪽에 있는지. m만큼 넓혀서 볼 수 있다 */
export const inShop = (x: number, z: number, m = 0) => {
  const [a, b] = toStore(x, z);
  return a > SHOP.x0 - m && a < SHOP.x1 + m && b > SHOP.z0 - m && b < SHOP.z1 + m;
};

/** 고정 시점. 위치와 시선은 현장 좌표. fov는 세로 화각(16:9 기준 약 25mm). */
export interface View {
  name: string;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}
const mainDir = (40 * Math.PI) / 180; // 방위각 250도
export const VIEWS: Record<number, View> = {
  1: { name: '대표 구도', pos: [0, EYE, 0], look: [-100 * Math.cos(mainDir), EYE + 10.6, 100 * Math.sin(mainDir)], fov: 43.5 },
  2: { name: '물웅덩이 반사', pos: [-3.5, 0.5, 2.6], look: [-100 * Math.cos(mainDir), 1.2, 100 * Math.sin(mainDir)], fov: 43.5 },
  3: { name: '교각 올려다보기', pos: [-74, EYE, 17.4], look: [-101, 19.5, 58], fov: 60 },
  4: { name: '편의점 정면', pos: [-32.4, EYE, 8.9], look: [-45, 2.3, 8.1], fov: 43.5 },
  5: { name: '라면 조리기와 테이블', pos: [-35.4, 1.5, 8.6], look: [-42.6, 1.95, 13.0], fov: 43.5 },
  6: { name: '난간에서 본 강', pos: [-18, EYE, 18.0], look: [-60, 3.2, 160], fov: 43.5 },
  7: { name: '먹거리 자리', pos: [-32.4, EYE, -2.0], look: [-42.8, 1.85, -8.0], fov: 43.5 },
  8: { name: '다리 아래 쉼터', pos: [-105.2, EYE, 2.2], look: [-88.4, 2.5, -11], fov: 43.5 },
  9: { name: '나들목 가는 길', pos: [-15.2, EYE, -10.6], look: [-25.4, 2.4, -44], fov: 43.5 },
  10: { name: '달 마당', pos: [11.2, EYE, -1.6], look: [25, 2.1, -11.4], fov: 43.5 },
  11: { name: '밤 산책로', pos: [36, EYE, 14.6], look: [-60, 3.6, 13.2], fov: 43.5 },
  12: { name: '매장 안에서 본 강', ...inView([-3.0, 2.1], [-5.0, 1.66, 0.45]), fov: 58 },
  13: { name: '매장 통로', ...inView([1.6, 1.95], [-0.7, 1.5, -2.5]), fov: 56 },
};
/** 편의점 로컬로 적은 시점 */
function inView(at: [number, number], look: [number, number, number]): Pick<View, 'pos' | 'look'> {
  const [x, z] = fromStore(at[0], at[1]),
    [a, b] = fromStore(look[0], look[2]);
  return { pos: [x, EYE + SHOP.floor, z], look: [a, look[1], b] };
}
