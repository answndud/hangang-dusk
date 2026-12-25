// 형태를 바꾸고 빛을 다시 굽지 않은 채 올리는 일을 막는다. 화면에서는 콘솔 경고로만 보인다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rolldown } from 'rolldown';
mkdirSync('node_modules/.bake', { recursive: true });
writeFileSync(
  'node_modules/.bake/baked-in.ts',
  "export * from '../../src/world/static'; export { setClerk } from '../../src/world/clerk'; export { shrink } from '../../src/render/preview';",
);
const bundle = await rolldown({ input: 'node_modules/.bake/baked-in.ts', platform: 'node' });
const { output } = await bundle.generate({ format: 'esm' });
writeFileSync('node_modules/.bake/baked.mjs', output[0].code);
const m = await import(`${process.cwd()}/node_modules/.bake/baked.mjs`);
const clerk = gunzipSync(readFileSync('assets/bake/clerk.bin'));
m.setClerk(clerk.buffer.slice(clerk.byteOffset, clerk.byteOffset + clerk.length));
const head = JSON.parse(readFileSync('assets/bake/light.json', 'utf8'));
const read = (n) => (existsSync(`assets/bake/${n}.bin`) ? gunzipSync(readFileSync(`assets/bake/${n}.bin`)) : Buffer.alloc(0)),
  full = read('light'),
  light = full.length;
const same = m.signature(m.staticChunks()) === head.signature;
const whole = light === head.parts.reduce((a, p) => a + p.bytes, 0);
console.log(same ? '통과' : '실패', '구운 빛이 지금 형태와 맞는다', same ? '' : 'npm run bake 를 실행하세요');
console.log(whole ? '통과' : '실패', '구운 빛 파일의 크기가 목록과 맞는다');
const fresh = whole && read('preview').equals(m.shrink(full, head.parts));
console.log(fresh ? '통과' : '실패', '빛의 미리보기가 본 파일에서 나온 것이다', fresh ? '' : 'npm run preview:light 를 실행하세요');
process.exit(same && whole && fresh ? 0 : 1);
