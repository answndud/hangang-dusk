/** 선로의 모양과 운행. 전동차 위치는 다리를 따라 잰 거리 s 하나로 정해진다. (직선 구간에서는 s = 현장 z) */
import { BRIDGE } from './layout';
import { rng } from '../core/rng';

const CURVE_S = -60,
  R = 520; // 북쪽 강변을 지나며 동쪽으로 휜다 (반지름은 추정)
/** 다리 중심선에서 옆으로 off만큼 떨어진 점. x는 다리 기준 좌표 */
export function trackAt(s: number, off: number): { x: number; z: number; heading: number } {
  if (s >= CURVE_S) return { x: off, z: s, heading: 0 };
  const a = (CURVE_S - s) / R;
  return { x: R - (R - off) * Math.cos(a), z: CURVE_S - (R - off) * Math.sin(a), heading: a };
}
export const STATION_S = -300,
  SOUTH_S = 1120;
const A = 0.55,
  VMAX = 14.4,
  TA = VMAX / A,
  DA = 0.5 * A * TA * TA; // 가속도 m/s², 약 52km/h
const run = (t: number) => (t <= 0 ? 0 : t < TA ? 0.5 * A * t * t : DA + VMAX * (t - TA));
const runInv = (d: number) => (d < DA ? Math.sqrt((2 * d) / A) : TA + (d - DA) / VMAX);
export const HERO_S = 95; // 대표 구도의 한가운데
const T_HERO = runInv(HERO_S - STATION_S);

export interface TrainState {
  dir: 1 | -1;
  s: number;
  off: number;
  id: number;
}
/** 대표 구도 한가운데를 지나는 시각표. 40~70초 간격, 다섯 번에 한 번은 두 편성이 다리 위에서 엇갈린다. */
const passes: { t: number; dir: 1 | -1 }[] = [];
{
  const r = rng(7);
  let t = 0;
  for (let k = 0; k < 800; k++) {
    passes.push({ t, dir: k % 2 ? 1 : -1 });
    t += k % 5 === 2 ? 5 + r() * 9 : 40 + r() * 30;
  }
}
const LOOP = passes[passes.length - 1].t - 200;
export function trainsAt(clock: number): TrainState[] {
  const c = ((clock % LOOP) + LOOP) % LOOP,
    out: TrainState[] = [];
  for (const p of passes) {
    const d = (c - p.t) * p.dir; // 역에서 멀어지는 방향을 +로 본 경과 시간
    const s = STATION_S + run(d + T_HERO);
    if (d + T_HERO > -25 && s < SOUTH_S) out.push({ dir: p.dir, s, off: p.dir > 0 ? -BRIDGE.trackX : BRIDGE.trackX, id: p.t }); // 우측통행. 역 안에서 25초 서 있다가 떠난다
    if (p.t > c + 200) break;
  }
  return out.slice(0, 4);
}
