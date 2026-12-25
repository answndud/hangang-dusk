// 한 장을 그릴 때의 그리기 호출, 삼각형, 그리는 픽셀 수를 WebGL 호출에서 직접 센다. 속도는 재지 않는다.
// 사용: node tools/stats.mjs [화질]   (환경변수 W,H,SCALE,VIEWS,TIME). 화면에는 보통, 1920x1080 창, 배율 2가 기본이다.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const quality = process.argv[2] ?? 'medium',
  W = +(process.env.W ?? 1920),
  H = +(process.env.H ?? 1080),
  SCALE = +(process.env.SCALE ?? 2),
  TIME = process.env.TIME ?? 15,
  VIEWS = (process.env.VIEWS ?? '1,2,3,4,5,6').split(',');
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
await server.listen();
const browser = await chromium.launch(),
  page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype,
    S = (window.__gl = { calls: 0, tris: 0, passes: [], fb: null, vp: [0, 0], samples: new Map(), rb: null }),
    T = (m, n) => (m === 4 ? n / 3 : 0);
  const wrap = (o, k, f) => {
    const q = o[k];
    o[k] = function (...a) {
      f.call(this, ...a);
      return q.apply(this, a);
    };
  };
  const hit = (calls, tris) => {
    S.calls += calls;
    S.tris += tris;
    const id = S.fb,
      l = S.passes[S.passes.length - 1];
    if (l && l.id === id && l.w === S.vp[0]) {
      l.calls += calls;
      l.tris += tris;
    } else S.passes.push({ id, w: S.vp[0], h: S.vp[1], samples: S.samples.get(id) ?? 0, calls, tris });
  };
  wrap(P, 'drawElements', (m, n) => hit(1, T(m, n)));
  wrap(P, 'drawArrays', (m, f, n) => hit(1, T(m, n)));
  wrap(P, 'drawElementsInstanced', (m, n, t, o, i) => hit(1, T(m, n) * i));
  wrap(P, 'drawArraysInstanced', (m, f, n, i) => hit(1, T(m, n) * i));
  wrap(P, 'bindFramebuffer', (t, f) => {
    if (t !== 0x8ca8) S.fb = f;
  });
  wrap(P, 'viewport', (x, y, w, h) => {
    S.vp = [w, h];
  });
  wrap(P, 'renderbufferStorageMultisample', (t, s) => {
    S.samples.set(S.fb, s);
  });
  const ge = P.getExtension;
  P.getExtension = function (n) {
    const e = ge.call(this, n);
    if (n === 'WEBGL_multi_draw' && e && !e.__w) {
      e.__w = 1;
      const q = e.multiDrawElementsWEBGL.bind(e);
      e.multiDrawElementsWEBGL = (m, c, co, t, o, oo, n2) => {
        let s = 0;
        for (let i = 0; i < n2; i++) s += c[co + i];
        hit(1, T(m, s));
        q(m, c, co, t, o, oo, n2);
      };
    }
    return e;
  };
});
let first = true;
const rows = [];
for (const v of VIEWS) {
  const s = `?view=${v}&time=${TIME}&train=0.5&still=1&quality=${quality}`;
  if (first) {
    await page.goto(server.resolvedUrls.local[0] + s);
    await page.waitForFunction('window.__ready===true', null, { timeout: 110000 });
    first = false;
  }
  const r = await page.evaluate((q) => {
    const S = window.__gl;
    S.calls = S.tris = 0;
    S.passes = [];
    window.__show(q);
    return { calls: S.calls, tris: S.tris, passes: S.passes.map(({ w, h, samples, calls, tris }) => ({ w, h, samples, calls, tris })) };
  }, s);
  // still은 두 장을 그리므로 반으로 나눈다
  const p = r.passes.slice(r.passes.length / 2),
    px = p.reduce((a, q) => a + q.w * q.h, 0),
    ms = p.reduce((a, q) => a + q.w * q.h * Math.max(1, q.samples), 0);
  rows.push({
    시점: v,
    호출: r.calls / 2,
    삼각형: Math.round(r.tris / 2),
    '픽셀(백만)': +(px / 1e6).toFixed(2),
    '표본(백만)': +(ms / 1e6).toFixed(2),
    장면: p
      .filter((q) => q.tris > 5000)
      .map((q) => `${q.w}x${q.h}x${q.samples || 1} ${Math.round(q.tris / 1000)}k/${q.calls}`)
      .join(' | '),
  });
}
console.table(rows.map(({ 장면, ...r }) => r));
for (const r of rows) console.log(r.시점, r.장면);
await browser.close();
await server.close();
process.exit(0);
