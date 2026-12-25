/** 움직이지 않는 모든 덩어리와 그 위치. 빛 굽기와 화면이 같은 목록을 쓴다. */
import { bridgeChunks } from './bridge';
import type { Chunk, MatKey } from './geo';
import { BRIDGE, SHORE } from './layout';
import { siteChunks } from './site';

export interface Placed extends Chunk {
  x: number;
}
export const staticChunks = (): Placed[] => [
  ...bridgeChunks().map((c) => ({ ...c, x: BRIDGE.x })),
  ...siteChunks().map((c) => ({ ...c, x: 0 })),
];

/** 빛을 굽지 않는 재질 */
export const UNLIT: ReadonlySet<MatKey> = new Set<MatKey>(['glow', 'glass']);

/** 바닥 빛지도: 넓은 구역과 편의점 앞마당 두 장. 현장 좌표 범위와 칸 크기 */
export const GROUND_MAPS = [
  { x0: -125, x1: 60, z0: -60, z1: SHORE.edgeZ, cell: 0.2 },
  { x0: -46, x1: -22, z0: -4, z1: 18, cell: 0.07 },
] as const;
export const mapSize = (m: (typeof GROUND_MAPS)[number]) =>
  [Math.round((m.x1 - m.x0) / m.cell), Math.round((m.z1 - m.z0) / m.cell)] as const;

/** 형태가 바뀌었는데 빛을 다시 굽지 않은 경우를 찾아내기 위한 요약값 */
export function signature(chunks: Placed[]): string {
  let h = 2166136261;
  for (const c of chunks)
    for (const [k, p] of c.geo.parts)
      if (!UNLIT.has(k)) for (let i = 0; i < p.pos.length; i += 7) h = Math.imul(h ^ Math.round(p.pos[i] * 100), 16777619);
  return (h >>> 0).toString(36);
}
