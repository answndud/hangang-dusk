/** 걸어 다니는 구역의 모든 고정물. 편의점과 앞마당, 산책로 시설, 식물. (바닥면 자체는 render/ground.ts) */
import { Geo, type Chunk, type Light } from './geo';
import { plants } from './plants';
import { props } from './props';
import { store } from './store';
import { yard } from './yard';

export function siteChunks(): Chunk[] {
  const mk = (name: string, f: (g: Geo, l: Light[]) => void): Chunk => { const geo = new Geo(), lights: Light[] = []; f(geo, lights); return { name, geo, z: [0], bakeAt: 0, lights }; };
  return [mk('store', store), mk('yard', yard), mk('props', props), mk('plants', plants)];
}
