// 걷기, 충돌, 시간 조작, 화질 전환을 실제 키 입력과 마우스로 확인한다.
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false } });
await server.listen();
const browser = await chromium.launch(),
  base = server.resolvedUrls.local[0];
let bad = 0;
const errors = [];
const ok = (n, v, extra = '') => {
  if (!v) bad++;
  console.log(v ? '통과' : '실패', n, extra);
};
const open = async (q, w = 400, h = 225) => {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  p.on('request', (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) errors.push('외부 요청 ' + r.url());
  });
  await p.goto(base + q);
  await p.waitForFunction('window.__ready===true', null, { timeout: 150000 });
  return p;
};
const st = (p) => p.evaluate(() => window.__state());
await Promise.all([
  (async () => {
    // 시작 안내 → 시작 → 시간 흐름과 T
    const p = await open('?quality=low');
    ok('시작 안내가 보인다', await p.locator('#start').isVisible());
    const a = await st(p);
    await p.waitForTimeout(1500);
    const b = await st(p);
    ok('안내가 떠 있는 동안 저녁은 멈추고 전동차 시계는 간다', a.minutes === b.minutes && b.clock > a.clock);
    await p.click('#go');
    await p.waitForTimeout(2500);
    const c = await st(p);
    ok('시작하면 저녁이 흐른다', c.minutes > b.minutes, `${b.minutes}→${c.minutes.toFixed(2)}`);
    await p.keyboard.press('KeyT');
    await p.waitForTimeout(600);
    const d = await st(p);
    await p.waitForTimeout(1500);
    const e = await st(p);
    ok('T로 멈춘다 (전동차 시계는 계속)', d.minutes === e.minutes && !e.playing && e.clock > d.clock);
    await p.keyboard.press('KeyT');
    await p.waitForTimeout(1200);
    ok('T로 다시 잇는다', (await st(p)).minutes > e.minutes);
    await p.evaluate(() => document.exitPointerLock());
    await p.mouse.move(100, 100);
    await p.mouse.move(120, 110);
    await p.waitForTimeout(700);
    ok('막대가 나타난다', await p.evaluate(() => document.getElementById('bar').classList.contains('on')));
    for (const m of [3, 30.5, 50]) {
      await p.evaluate((v) => {
        const r = document.getElementById('time');
        r.value = v;
        r.dispatchEvent(new Event('input', { bubbles: true }));
      }, m);
      await p.waitForTimeout(500);
      ok(`막대로 ${m}분을 고른다`, Math.abs((await st(p)).minutes - m) < 0.7);
    }
    await p.waitForTimeout(800);
    ok('50분에서 멈춘다', (await st(p)).minutes === 50);
    await p.keyboard.press('KeyT');
    let dark = 0;
    for (let i = 0; i < 14; i++) {
      dark = Math.max(dark, +(await p.evaluate(() => document.getElementById('fade').style.opacity)));
      await p.waitForTimeout(200);
    }
    await p.waitForTimeout(2500);
    const f = await st(p);
    ok('처음으로 돌아가며 잠깐 어두워진다', dark > 0.9 && f.minutes < 8 && f.playing, `어둠 ${dark.toFixed(2)}, ${f.minutes.toFixed(1)}분`);
    const gone = await p
      .waitForFunction(() => !document.getElementById('bar').classList.contains('on'), null, { timeout: 25000 })
      .then(
        () => true,
        () => false,
      );
    ok('가만히 두면 막대가 사라진다', gone);
    await p.close();
  })(),
  (async () => {
    // 걷기와 충돌
    const p = await open('?view=1&time=15&quality=low', 320, 180),
      a = await st(p);
    await p.keyboard.down('KeyW');
    await p.waitForTimeout(3000);
    await p.keyboard.up('KeyW');
    const b = await st(p);
    ok('W로 앞으로 걷는다', Math.hypot(b.x - a.x, b.z - a.z) > 0.2, `${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)}m`);
    await p.close();
    const r = await open('?view=6&time=15&quality=low', 320, 180),
      z0 = (await st(r)).z;
    await r.keyboard.down('ShiftLeft');
    await r.keyboard.down('KeyW');
    await r.waitForTimeout(5000);
    const c = await st(r);
    await r.keyboard.up('KeyW');
    ok('난간에 막힌다', c.z > z0 && c.z < 18.5, `z ${z0}→${c.z.toFixed(2)}, 난간 18.8`);
    ok('시각을 지정하면 저녁이 멈춰 있다', c.minutes === 15);
    await r.close();
  })(),
  (async () => {
    // 편의점에 들어갔다 나온다
    const r = Math.PI / 2 - 0.22,
      at = (x, z) => [-45 + x * Math.cos(r) + z * Math.sin(r), 8.2 - x * Math.sin(r) + z * Math.cos(r)],
      [x, z] = at(0.08, 7.2),
      [a, b] = at(0.08, 0),
      p = await open(`?cam=${x},1.65,${z},${a},1.65,${b},50&time=15&quality=low`, 320, 180),
      log = [];
    const go = async (key, done, max = 40) => {
      await p.keyboard.down(key);
      for (let i = 0; i < max; i++) {
        await p.waitForTimeout(250);
        const s = await st(p);
        log.push(s);
        if (done(s)) break;
      }
      await p.keyboard.up(key);
      await p.waitForTimeout(300);
      return st(p);
    };
    const s0 = await st(p);
    ok('멀리 있으면 자동문이 닫혀 있다', s0.door === 0 && !s0.inside);
    await go('KeyW', (s) => s.door > 0.02 || s.inside);
    const s1 = log[log.length - 1];
    ok('다가가면 문이 열리기 시작한다', s1.door > 0 && !s1.inside, `열림 ${s1.door.toFixed(2)}`);
    const s2 = await go('KeyW', (s) => s.inside && Math.abs(s.y - 1.83) < 0.01);
    ok('매장 안으로 들어간다', s2.inside);
    ok('바닥이 높아진 만큼 눈높이도 오른다', Math.abs(s2.y - 1.83) < 0.02, `눈높이 ${s0.y.toFixed(2)}→${s2.y.toFixed(2)}`);
    // 화면이 느리면 문의 시계도 천천히 가므로, 정해진 시간이 아니라 문이 닫힐 때까지 기다린다
    const shut = async () => {
      for (let i = 0; i < 80 && (await st(p)).door > 0; i++) await p.waitForTimeout(250);
      return st(p);
    };
    await go('KeyW', (s) => Math.hypot(s.x - x, s.z - z) > 5.75, 60);
    const s3 = await shut();
    ok('안에서도 문에서 멀어지면 닫힌다', s3.door === 0 && s3.inside, `열림 ${s3.door.toFixed(2)}`);
    const s4 = await go('KeyS', (s) => !s.inside && s.y < 1.66, 80);
    ok('다시 밖으로 나온다', !s4.inside && Math.abs(s4.y - 1.65) < 0.02, `눈높이 ${s4.y.toFixed(2)}`);
    await go('KeyS', (s) => Math.hypot(s.x - x, s.z - z) < 1.2, 40);
    const s5 = await shut();
    ok('나온 뒤에 문이 닫힌다', s5.door === 0 && !s5.inside, `열림 ${s5.door.toFixed(2)}`);
    let jump = 0;
    for (let i = 1; i < log.length; i++) jump = Math.max(jump, Math.abs(log[i].y - log[i - 1].y));
    ok('눈높이가 갑자기 튀지 않는다', jump < 0.17, `0.25초에 가장 크게 ${(jump * 100).toFixed(1)}cm`);
    await p.close();
  })(),
  (async () => {
    // 화질 세 단계가 모두 그려지는지
    const p = await open('?view=5&time=30&quality=low', 320, 180);
    for (const q of ['medium', 'high', 'low']) {
      await p.evaluate((v) => document.querySelector(`#quality [data-q=${v}]`).click(), q);
      await p.waitForTimeout(2500);
      const s = await st(p);
      ok(`화질 ${q}`, s.quality === q);
    }
    await p.close();
  })(),
  (async () => {
    // 주소 값 검사, 막대와 걷기가 방향키를 나눠 쓰는지, 맥의 Cmd
    const p = await open('?view=99&time=200&quality=none', 320, 180),
      a = await st(p);
    ok('범위를 넘는 시각은 끝값으로 맞춘다', a.minutes === 50, `${a.minutes}분`);
    ok('없는 시점과 화질은 기본값을 쓴다', Math.hypot(a.x, a.z) < 0.01 && a.quality === 'medium', a.quality);
    await p.focus('#time');
    await p.keyboard.down('ArrowLeft');
    await p.waitForTimeout(1200);
    await p.keyboard.up('ArrowLeft');
    const b = await st(p);
    ok(
      '막대를 잡고 있을 때 방향키는 시각만 바꾼다',
      b.minutes < 50 && Math.hypot(b.x - a.x, b.z - a.z) < 0.01,
      `${b.minutes.toFixed(2)}분`,
    );
    await p.evaluate(() => document.activeElement.blur());
    await p.keyboard.down('KeyW');
    await p.waitForTimeout(1200);
    await p.keyboard.down('Meta');
    await p.keyboard.up('Meta');
    await p.waitForTimeout(1500);
    const c = await st(p);
    await p.waitForTimeout(1200);
    const d = await st(p);
    ok('Cmd가 끼어들면 누르고 있던 키를 잊는다', Math.hypot(c.x - b.x, c.z - b.z) > 0.05 && Math.hypot(d.x - c.x, d.z - c.z) < 0.02);
    await p.close();
  })(),
]);
ok('콘솔 오류와 외부 요청이 없다', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
process.exit(bad ? 1 : 0);
