// 걸을 수 있는 구역을 사방으로 마구 걸어도 물체 속에 들어가지 않는지 숫자로 확인한다.
import { rolldown } from 'rolldown'; import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('node_modules/.bake', { recursive: true });
const b = await rolldown({ input: 'src/world/colliders.ts', platform: 'node' }), { output } = await b.generate({ format: 'esm' }); writeFileSync('node_modules/.bake/col.mjs', output[0].code); const m = await import(process.cwd() + '/node_modules/.bake/col.mjs');
// 대표 구도에서 걸어서 닿는 자리를 먼저 채우고, 그 안에서만 출발한다
const S = 0.15, seen = new Set(['0,0']), open = [[0, 0]], free = (x, z) => { if (x < -106 || x > 40 || z < -34 || z > 18) return false; const p = { x, z }; m.resolve(p); return Math.hypot(p.x - x, p.z - z) < 0.02; };
while (open.length) { const [i, j] = open.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${i + a},${j + b}`; if (!seen.has(k) && free((i + a) * S, (j + b) * S)) { seen.add(k); open.push([i + a, j + b]); } } }
const from = [...seen].map((k) => k.split(',').map((v) => v * S)), where = {};
let stuck = 0, inside = 0; for (let k = 0; k < 400; k++) { const [x0, z0] = from[Math.floor(Math.random() * from.length)], p = { x: x0, z: z0 }; for (let i = 0; i < 5; i++) m.resolve(p); let a = Math.random() * 6.28, moved = 0; for (let i = 0; i < 3000; i++) { if (i % 150 === 0) a = Math.random() * 6.28; const x = p.x, z = p.z; p.x += Math.cos(a) * 0.05; p.z += Math.sin(a) * 0.05; m.resolve(p); moved += Math.hypot(p.x - x, p.z - z); const q = { x: p.x, z: p.z }; m.resolve(q); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02) { inside++; const w = `${p.x.toFixed(0)},${p.z.toFixed(0)}`; where[w] = (where[w] ?? 0) + 1; } } if (moved < 20) stuck++; }
console.log(`400번 걸음: 갇힘 ${stuck}, 물체 안에 남은 순간 ${inside}`, inside ? where : '');
