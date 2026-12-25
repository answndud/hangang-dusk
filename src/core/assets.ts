/**
 * 실행에 필요한 파일. 주소에는 내용의 해시가 붙어 있어 브라우저가 오래 보관해도 된다.
 * 서로 기다리지 않도록 이 모듈을 불러오는 순간 모두 함께 받기 시작한다.
 */
import { LoadError } from './boot';
import { params } from './params';

const urls = import.meta.glob<string>('../../assets/{bake,font,sound,tex}/*.{bin,woff2,wav,webp,jpg}', {
  eager: true,
  query: '?url',
  import: 'default',
});
/** 확장자를 뺀 이름(tex/wall_d) → 주소 */
const URLS = new Map(Object.entries(urls).map(([k, v]) => [k.replace(/^.*\/assets\//, '').replace(/\.\w+$/, ''), v]));
export const urlOf = (name: string) => {
  const u = URLS.get(name);
  if (!u) throw new Error(`없는 파일: ${name}`);
  return u;
};

/** 받은 정도(0~1)를 셀 때의 무게: 대략의 크기(100KB) */
const WEIGHT: Record<string, number> = { 'bake/light': 46, 'bake/preview': 13, 'bake/clerk': 9 };
let total = 0,
  got = 0,
  report: (v: number) => void = () => {};
export const onDownload = (fn: (v: number) => void) => {
  report = fn;
  if (total) fn(got / total);
};

/** 한 번 실패하면 잠깐 뒤에 다시 받아 본다 */
async function twice<T>(name: string, run: () => Promise<T>): Promise<T> {
  const w = WEIGHT[name] ?? 2;
  total += w;
  try {
    const v = await run().catch(async () => {
      await new Promise((ok) => setTimeout(ok, 800));
      return run();
    });
    got += w;
    report(got / total);
    return v;
  } catch (e) {
    throw new LoadError(`${name}: ${String(e)}`);
  }
}
async function bytes(name: string): Promise<ArrayBuffer> {
  const r = await fetch(urlOf(name));
  if (!r.ok) throw new Error(String(r.status));
  return r.arrayBuffer();
}
async function unzipped(name: string): Promise<ArrayBuffer> {
  return new Response(new Blob([await bytes(name)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function picture(name: string): Promise<HTMLImageElement> {
  const i = new Image();
  i.src = urlOf(name);
  await i.decode();
  return i;
}

const keep = <T>(p: Promise<T>) => {
  p.catch(() => {});
  return p;
}; // 기다리는 쪽이 나중에 실패를 본다
const names = (dir: string) => [...URLS.keys()].filter((k) => k.startsWith(dir + '/'));
/**
 * 느린 회선에서는 빛의 미리보기로 먼저 열고, 본 빛과 재질 그림은 연 뒤에 바꾼다.
 * 여는 데 꼭 필요한 것(첫 묶음)이 끝난 뒤에야 나머지를 받기 시작해 회선을 나눠 쓰지 않는다.
 * 한 장만 그리거나 재는 때에는 언제나 다 받고 연다.
 */
const early = !params.still && !params.perf;
export const fonts = new Map(names('font').map((n) => [n.slice(5), keep(twice(n, () => bytes(n)))]));
/** 한 번만 꺼내 쓴다. 꺼낸 뒤에는 여기서 붙잡고 있지 않아 다 쓴 원본이 메모리에 남지 않는다 */
const baked = new Map((early ? ['bake/preview', 'bake/clerk'] : ['bake/clerk']).map((n) => [n, keep(twice(n, () => unzipped(n)))])),
  first = early ? Promise.allSettled([...baked.values(), ...fonts.values()]).then(() => {}) : Promise.resolve(); // 결과까지 붙잡지 않는다
export const pictures = new Map(names('tex').map((n) => [n.slice(4), keep(first.then(() => twice(n, () => picture(n))))]));
baked.set('bake/light', keep(first.then(() => twice('bake/light', () => unzipped('bake/light')))));

/** 나머지를 이만큼(ms)까지는 기다린다. 빠른 회선에서는 바뀌는 순간이 보이지 않게 된다 */
const PATIENCE = 2500,
  /** 나머지의 크기(바이트)는 빛 4.6MB와 그림 2.8MB쯤이다 */
  REST = 7.4e6;
/** 첫 묶음을 받은 빠르기로 어림한 나머지의 시간(ms). 보관해 둔 파일이면 0에 가깝다 */
function restTime(): number {
  const mine = new Set(['bake/preview', 'bake/clerk'].map((n) => new URL(urlOf(n), document.baseURI).href)),
    list = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => mine.has(e.name)),
    size = list.reduce((a, e) => a + e.transferSize, 0),
    time = Math.max(...list.map((e) => e.responseEnd)) - Math.min(...list.map((e) => e.startTime));
  return size > 0 && time > 0 ? (REST / size) * time : 0;
}
/** 본 빛과 재질 그림이 다 왔는지, 아니면 미리보기로 먼저 열지 정한다 */
export async function complete(): Promise<boolean> {
  if (!early) return true;
  await first;
  if (restTime() > PATIENCE) return false;
  const rest = Promise.allSettled([baked.get('bake/light'), ...pictures.values()]).then(() => true),
    all = await Promise.race([rest, new Promise<boolean>((ok) => setTimeout(ok, PATIENCE * 1.5, false))]);
  if (all) baked.delete('bake/preview'); // 쓰지 않을 미리보기를 붙잡지 않는다
  return all;
}
/** 연 뒤에 받는 파일은 실패해도 장면을 닫지 않고, 될 때까지 뜸하게 다시 받는다 */
export async function patiently<T>(got: Promise<T>, again: () => Promise<T>): Promise<T> {
  for (let wait = 4000; ; wait = Math.min(60000, wait * 2)) {
    try {
      return await got;
    } catch {
      await new Promise((ok) => setTimeout(ok, wait));
      got = again();
    }
  }
}
export const lightLater = () => patiently(takeBaked('light'), () => unzipped('bake/light'));
export const pictureLater = (n: string) => patiently(pictures.get(n)!, () => picture(`tex/${n}`));
export const takeBaked = (n: 'light' | 'clerk' | 'preview') => {
  const p = baked.get(`bake/${n}`);
  if (!p) throw new Error(`이미 꺼낸 파일: ${n}`);
  baked.delete(`bake/${n}`);
  return p;
};
