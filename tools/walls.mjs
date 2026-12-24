// 걸을 수 있는 구역을 사방으로 마구 걸어도 물체 속에 들어가지 않는지 숫자로 확인한다.
import { rolldown } from 'rolldown'; import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('node_modules/.bake', { recursive: true });
const b = await rolldown({ input: 'src/world/colliders.ts', platform: 'node' }), { output } = await b.generate({ format: 'esm' }); writeFileSync('node_modules/.bake/col.mjs', output[0].code); const m = await import(process.cwd() + '/node_modules/.bake/col.mjs');
let stuck = 0, inside = 0; for (let k = 0; k < 400; k++) { const p = { x: -106 + Math.random() * 146, z: -34 + Math.random() * 52 }; for (let i = 0; i < 5; i++) m.resolve(p); let a = Math.random() * 6.28, moved = 0; for (let i = 0; i < 3000; i++) { if (i % 150 === 0) a = Math.random() * 6.28; const x = p.x, z = p.z; p.x += Math.cos(a) * 0.05; p.z += Math.sin(a) * 0.05; m.resolve(p); moved += Math.hypot(p.x - x, p.z - z); const q = { x: p.x, z: p.z }; m.resolve(q); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02) inside++; } if (moved < 20) stuck++; }
console.log(`400번 걸음: 갇힘 ${stuck}, 물체 안에 남은 순간 ${inside}`);
