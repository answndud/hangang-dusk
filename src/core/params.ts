const q = new URLSearchParams(location.search);
const num = (k: string) => { const v = q.get(k); if (v === null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
/** 주소 매개변수. 지정하지 않은 값은 null. */
export const params = { view: num('view'), time: num('time'), train: num('train'),
  /** 장면 시계(초)를 이 값에 멈춘다. 움직임을 같은 간격으로 캡처할 때 쓴다. */
  clock: num('clock'),
  /** 개발용 자유 시점: 현장 좌표 x,y,z,시선x,y,z,세로화각 */
  cam: q.get('cam')?.split(',').map(Number) ?? null };
