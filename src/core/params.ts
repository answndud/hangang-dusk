export interface Params { view: number | null; time: number | null; train: number | null; clock: number | null; still: boolean; fx: boolean; quality: string | null; cam: number[] | null; perf: boolean; msaa: number | null; scale: number | null; door: number | null }
/** 주소 매개변수. 지정하지 않은 값은 null.
 *  view=1..13 고정 시점, time=분(3..50), train=0..1 전동차를 세울 자리, clock=장면 시계(초), still=1 한 장만 그리고 멈춤,
 *  fx=0 후처리 끄기, quality=high|medium|low, cam=x,y,z,시선x,y,z,세로화각 (개발용, 현장 좌표),
 *  door=0..1 편의점 자동문을 그만큼 열어 둔다,
 *  perf=1 시점마다 GPU 시간을 재서 콘솔에 표로 찍는다. msaa=0|2|4 와 scale=배율 은 설정을 바꿔 가며 견줄 때 쓴다 */
export function parseParams(search: string): Params {
  const q = new URLSearchParams(search), num = (k: string) => { const v = q.get(k); if (v === null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
  const cam = q.get('cam')?.split(',').map(Number) ?? null;
  return { view: num('view'), time: num('time'), train: num('train'), clock: num('clock'), still: q.has('still'), fx: q.get('fx') !== '0', quality: q.get('quality'), perf: q.get('perf') === '1', msaa: num('msaa'), scale: num('scale'), door: num('door'), cam: cam?.length === 7 && cam.every(Number.isFinite) ? cam : null };
}
export const params = parseParams(location.search);
