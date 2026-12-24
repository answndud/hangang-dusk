/**
 * 실행에 필요한 파일. 주소에는 내용의 해시가 붙어 있어 브라우저가 오래 보관해도 된다.
 * 서로 기다리지 않도록 이 모듈을 불러오는 순간 모두 함께 받기 시작한다.
 */
import { LoadError } from './boot';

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
const WEIGHT: Record<string, number> = { 'bake/light': 40, 'bake/clerk': 9 };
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
/** 한 번만 꺼내 쓴다. 꺼낸 뒤에는 여기서 붙잡고 있지 않아 다 쓴 원본이 메모리에 남지 않는다 */
const baked = new Map(['bake/light', 'bake/clerk'].map((n) => [n, keep(twice(n, () => unzipped(n)))]));
export const takeBaked = (n: 'light' | 'clerk') => {
  const p = baked.get(`bake/${n}`);
  if (!p) throw new Error(`이미 꺼낸 파일: ${n}`);
  baked.delete(`bake/${n}`);
  return p;
};
export const fonts = new Map(names('font').map((n) => [n.slice(5), keep(twice(n, () => bytes(n)))]));
export const pictures = new Map(names('tex').map((n) => [n.slice(4), keep(twice(n, () => picture(n)))]));
