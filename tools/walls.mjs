// 걸을 수 있는 구역을 사방으로 마구 걸어도 물체 속에 들어가지 않는지 숫자로 확인한다.
import { rolldown } from 'rolldown';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('node_modules/.bake', { recursive: true });
writeFileSync('node_modules/.bake/walls-in.ts', "export * from '../../src/world/colliders'; export * from '../../src/world/layout';");
// 자동문은 열어 두고 걸어서, 편의점 안의 통로까지 모두 닿는지도 본다. 닫힌 문은 뚫고 지나갈 수 없어야 한다.
const b = await rolldown({ input: 'node_modules/.bake/walls-in.ts', platform: 'node' }),
  { output } = await b.generate({ format: 'esm' });
writeFileSync('node_modules/.bake/col.mjs', output[0].code);
const m = await import(process.cwd() + '/node_modules/.bake/col.mjs');
// 대표 구도에서 걸어서 닿는 자리를 먼저 채우고, 그 안에서만 출발한다
const { SHOP, fromStore, toStore, inShop, floorAt } = m,
  free = (x, z) => {
    if (x < -106 || x > 40 || z < -34 || z > 18) return false;
    const p = { x, z };
    m.resolve(p);
    return Math.hypot(p.x - x, p.z - z) < 0.02;
  };
const fill = (S) => {
  const seen = new Set(['0,0']),
    open = [[0, 0]];
  while (open.length) {
    const [i, j] = open.pop();
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = `${i + a},${j + b}`;
      if (!seen.has(k) && free((i + a) * S, (j + b) * S)) {
        seen.add(k);
        open.push([i + a, j + b]);
      }
    }
  }
  return [...seen].map((k) => k.split(',').map((v) => v * S));
};
let bad = 0;
const ok = (n, v, extra = '') => {
  if (!v) bad++;
  console.log(v ? '통과' : '실패', n, extra);
};
m.setDoor(0);
ok('문이 닫혀 있으면 매장에 들어가지 못한다', !fill(0.15).some(([x, z]) => inShop(x, z)));
m.setDoor(SHOP.door.slide);
const from = fill(0.1),
  where = {},
  shop = from.filter(([x, z]) => inShop(x, z)).map(([x, z]) => toStore(x, z)),
  has = (x, z, d = 0.12) => shop.some(([a, b]) => Math.hypot(a - x, b - z) < d);
for (const [n, x, z] of [
  ['문 안쪽', 0.08, 2.4],
  ['앞 통로', -1.6, 1.6],
  ['두 진열대 사이', -0.7, -0.3],
  ['냉장고 앞', -2.2, -2.04],
  ['컵라면 앞', 1.8, -2.4],
  ['계산대 앞', 1.6, 0.8],
  ['전자레인지 앞', 3.3, -1.6],
  ['강 쪽 통로', -2.77, 0.5],
  ['낮은 선반 앞', -3.3, -1.3],
  ['창가(시점 12)', -3.0, 2.1],
  ['계산대 옆(시점 13)', 1.6, 1.95],
])
  ok(`${n}에 설 수 있다`, has(x, z));
ok('계산대 뒤에는 들어갈 수 없다', !shop.some(([x, z]) => x > SHOP.counter.x0 && z > SHOP.counter.z0));
{
  let step = 0;
  for (let z = 5.4; z > 2.4; z -= 0.02) {
    const [a, b] = fromStore(0.08, z),
      [c, d] = fromStore(0.08, z - 0.02);
    step = Math.max(step, Math.abs(floorAt(a, b) - floorAt(c, d)));
  }
  ok(
    '문 앞 바닥이 턱 없이 이어진다',
    step < 0.02 && Math.abs(floorAt(...fromStore(0.08, 2)) - 0.18) < 1e-6,
    `가장 큰 높이차 ${(step * 100).toFixed(1)}cm`,
  );
}
/** 마구 걷는다. 방향을 자주 바꾸면 좁은 곳에 더 자주 끼어 본다 */
const roam = (name, starts, times) => {
  let stuck = 0,
    inside = 0;
  for (let k = 0; k < times; k++) {
    const [x0, z0] = starts[Math.floor(Math.random() * starts.length)],
      p = { x: x0, z: z0 };
    for (let i = 0; i < 5; i++) m.resolve(p);
    let a = Math.random() * 6.28,
      moved = 0;
    for (let i = 0; i < 3000; i++) {
      if (i % 150 === 0) a = Math.random() * 6.28;
      const x = p.x,
        z = p.z;
      p.x += Math.cos(a) * 0.05;
      p.z += Math.sin(a) * 0.05;
      m.resolve(p);
      moved += Math.hypot(p.x - x, p.z - z);
      const q = { x: p.x, z: p.z };
      m.resolve(q);
      if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02) {
        inside++;
        const w = `${p.x.toFixed(0)},${p.z.toFixed(0)}`;
        where[w] = (where[w] ?? 0) + 1;
      }
    }
    if (moved < 20) stuck++;
  }
  ok(`${name} ${times}번 걸음`, !stuck && !inside, `갇힘 ${stuck}, 물체 안에 남은 순간 ${inside} ${inside ? JSON.stringify(where) : ''}`);
};
roam('전체', from, 400);
roam(
  '매장 안',
  from.filter(([x, z]) => inShop(x, z)),
  100,
);
process.exit(bad ? 1 : 0);
