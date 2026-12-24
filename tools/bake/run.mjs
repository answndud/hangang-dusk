// bake.ts를 Node에서 돌 수 있게 묶은 뒤 실행한다.
import { build } from 'vite';
import { spawnSync } from 'node:child_process';
await build({ logLevel: 'error', configFile: false, publicDir: false, build: { ssr: 'tools/bake/bake.ts', outDir: 'node_modules/.bake', emptyOutDir: false, target: 'node22' } });
process.exit(spawnSync(process.execPath, ['node_modules/.bake/bake.js'], { stdio: 'inherit' }).status ?? 1);
