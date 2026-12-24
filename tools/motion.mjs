/** 전동차 위치가 시간에 따라 고르게 이어지는지 숫자로 확인한다. (Node 22+ : node --experimental-strip-types 없이 vite-node 대신 esbuild로 묶어 쓴다) */
import { rolldown } from 'rolldown';
const b = await rolldown({ input: 'src/world/track.ts' }),
  { output } = await b.generate({ format: 'esm' });
const m = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
let worst = 0,
  maxV = 0,
  cross = 0,
  pop = [],
  prev = new Map(),
  gaps = [],
  last = null;
const dt = 0.1,
  T = 3600;
for (let i = 0; i <= T / dt; i++) {
  const t = i * dt,
    list = m.trainsAt(t),
    now = new Map();
  for (const q of list) {
    // 같은 방향에서 가장 가까운 앞 시각의 열차와 잇는다
    const c = [...prev.values()].filter((p) => p.dir === q.dir).sort((a, b) => Math.abs(a.s - q.s) - Math.abs(b.s - q.s))[0];
    if (c && Math.abs(c.s - q.s) < 5) {
      const v = Math.abs(q.s - c.s) / dt;
      maxV = Math.max(maxV, v);
      if (c.v !== undefined) worst = Math.max(worst, Math.abs(v - c.v) / dt);
      q.v = v;
      if ((c.s - 95) * (q.s - 95) <= 0 && c.s !== q.s) {
        if (last !== null) gaps.push(t - last);
        last = t;
      }
    } else if (i > 0) pop.push([t.toFixed(1), q.dir, q.s.toFixed(0)]);
    now.set(q.dir + ':' + q.s, q);
  }
  if (list.filter((q) => q.s > 0 && q.s < 900).length > 1) cross++;
  prev = now;
}
console.log(`최고 속도 ${(maxV * 3.6).toFixed(1)} km/h, 가장 큰 가속도 ${worst.toFixed(2)} m/s²`);
console.log(`한 시간 동안 새로 나타난 자리(다리 거리):`, [...new Set(pop.map((p) => p[2]))].join(', '));
console.log(
  `대표 구도를 지나는 간격: 최소 ${Math.min(...gaps).toFixed(0)}초, 최대 ${Math.max(...gaps).toFixed(0)}초, 40초 이상 ${gaps.filter((g) => g >= 39.9).length}/${gaps.length}`,
);
console.log(`두 편성이 함께 다리 위에 있는 시간: ${(((cross * dt) / T) * 100).toFixed(0)}%`);
