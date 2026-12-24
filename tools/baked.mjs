// 형태를 바꾸고 빛을 다시 굽지 않은 채 올리는 일을 막는다. 화면에서는 콘솔 경고로만 보인다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rolldown } from 'rolldown';
mkdirSync('node_modules/.bake', { recursive: true });
writeFileSync(
  'node_modules/.bake/baked-in.ts',
  "export * from '../../src/world/static'; export { setClerk } from '../../src/world/clerk';",
);
const bundle = await rolldown({ input: 'node_modules/.bake/baked-in.ts', platform: 'node' });
const { output } = await bundle.generate({ format: 'esm' });
writeFileSync('node_modules/.bake/baked.mjs', output[0].code);
const m = await import(`${process.cwd()}/node_modules/.bake/baked.mjs`);
const clerk = gunzipSync(readFileSync('assets/bake/clerk.bin'));
m.setClerk(clerk.buffer.slice(clerk.byteOffset, clerk.byteOffset + clerk.length));
const head = JSON.parse(readFileSync('assets/bake/light.json', 'utf8'));
const light = existsSync('assets/bake/light.bin') ? gunzipSync(readFileSync('assets/bake/light.bin')).length : 0;
const same = m.signature(m.staticChunks()) === head.signature;
const whole = light === head.parts.reduce((a, p) => a + p.bytes, 0);
console.log(same ? '통과' : '실패', '구운 빛이 지금 형태와 맞는다', same ? '' : 'npm run bake 를 실행하세요');
console.log(whole ? '통과' : '실패', '구운 빛 파일의 크기가 목록과 맞는다');
process.exit(same && whole ? 0 : 1);
