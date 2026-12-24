// 사용: node tools/capture.mjs <저장 폴더> "view=1&time=15" "view=2&time=15" ...   (환경변수 W,H,JOBS,SCALE)
// 창 하나를 열어 두고 이어서 찍는다. 파일 이름은 매개변수 그대로다.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'captures', ...qs] = process.argv.slice(2);
const W = +(process.env.W ?? 1600),
  H = +(process.env.H ?? 900),
  JOBS = +(process.env.JOBS ?? 2),
  SCALE = +(process.env.SCALE ?? 1);
mkdirSync(out, { recursive: true });
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
await server.listen();
const base = server.resolvedUrls.local[0],
  browser = await chromium.launch(),
  queue = [...(qs.length ? qs : ['view=1&time=15'])];
let failed = false;
await Promise.all(
  Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
    let q = '',
      open = false;
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) console.log(`[${q}]`, m.text().slice(0, 600));
    });
    page.on('pageerror', (e) => {
      failed = true;
      console.log(`[${q}] ERROR`, e.message);
    });
    while ((q = queue.shift())) {
      const t = Date.now();
      try {
        if (!open) {
          await page.goto(`${base}?${q}&still=1`);
          await page.waitForFunction('window.__ready===true', null, { timeout: 90000 });
          open = true;
        } else
          await page.evaluate(
            (s) =>
              new Promise((ok) => {
                window.__show(s);
                requestAnimationFrame(() => requestAnimationFrame(ok));
              }),
            `?${q}&still=1`,
          );
        const f = `${out}/${q.replace(/=/g, '').replace(/&/g, '_').replace(/,/g, '~')}.png`;
        await page.screenshot({ path: f });
        console.log(f, `${((Date.now() - t) / 1000).toFixed(1)}s`);
      } catch (e) {
        failed = true;
        console.log(`[${q}] FAIL`, e.message.slice(0, 300));
      }
    }
    await page.close();
  }),
);
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
