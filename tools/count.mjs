// 덩어리별 정점 수
import { rolldown } from 'rolldown';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
writeFileSync('node_modules/.bake/in.ts', "export * from '../../src/world/static'; export { setClerk } from '../../src/world/clerk';");
const b = await rolldown({ input: 'node_modules/.bake/in.ts', platform: 'node' }),
  { output } = await b.generate({ format: 'esm' });
writeFileSync('node_modules/.bake/static.mjs', output[0].code);
const m = await import(process.cwd() + '/node_modules/.bake/static.mjs');
{
  const b = gunzipSync(readFileSync('assets/bake/clerk.bin'));
  m.setClerk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
let all = 0,
  tris = 0;
for (const c of m.staticChunks()) {
  const p = [...c.geo.parts].map(([k, q]) => [k, q.pos.length / 3]),
    n = p.reduce((a, q) => a + q[1], 0);
  const t = [...c.geo.parts.values()].reduce((a, q) => a + q.idx.length / 3, 0) * c.z.length;
  all += n;
  tris += t;
  console.log(
    c.name,
    n,
    `삼각형 ${t}`,
    p
      .sort((a, q) => q[1] - a[1])
      .slice(0, 6)
      .map((q) => q.join(':'))
      .join(' '),
  );
}
console.log('합계', all, '삼각형', tris);
