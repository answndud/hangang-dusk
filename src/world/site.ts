/** 걸어 다니는 구역의 모든 고정물. 편의점과 앞마당, 산책로 시설, 식물. (바닥면 자체는 render/ground.ts) */
import { Geo, type Chunk, type Light } from './geo';
import { east } from './east';
import { food } from './food';
import { plants } from './plants';
import { props } from './props';
import { rear } from './rear';
import { farGoods, type Ranges } from './goods';
import { STORE } from './layout';
import { detail, staff } from './shop';
import { atStore, store } from './store';
import { under } from './under';
import { yard } from './yard';

/** 상품마다 먼 모양의 정점 자리. 가까운 모양이 여기서 빛을 빌린다 */
export let FAR_RANGES: Ranges = [];
export function siteChunks(): Chunk[] {
  const mk = (name: string, f: (g: Geo, l: Light[]) => void): Chunk => {
    const geo = new Geo(),
      lights: Light[] = [];
    f(geo, lights);
    return { name, geo, z: [0], bakeAt: 0, lights };
  };
  return [
    mk('store', store),
    {
      ...mk('goods', (g) =>
        atStore(g, () => {
          FAR_RANGES = farGoods(g);
          staff(g, false);
        }),
      ),
      show: 'far',
    },
    {
      ...mk('shop', (g) =>
        atStore(g, () => {
          detail(g, STORE.w / 2, STORE.d / 2);
          staff(g, true);
        }),
      ),
      show: 'near',
    },
    mk('yard', yard),
    mk('props', props),
    mk('plants', plants),
    mk('food', food),
    mk('under', under),
    mk('rear', rear),
    mk('east', east),
  ];
}
