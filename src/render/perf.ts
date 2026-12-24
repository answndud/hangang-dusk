/** ?perf=1: 고정 시점마다 한 장을 그리는 시간과 양을 재서 콘솔에 표로 찍는다. */
import type * as THREE from 'three';
export const PASSES = ['바닥 거울', '강 거울', '본 화면', '후처리'] as const;
export type Marks = (i: number, begin: boolean) => void;
const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN),
  ms = (v: number) => (Number.isFinite(v) ? +v.toFixed(2) : '못 잼');

export async function measure(
  r: THREE.WebGLRenderer,
  views: number[],
  show: (v: number) => void,
  draw: (mark: Marks) => void,
  info: () => { 화면: string; 장면: string; 표본: number; '픽셀(백만)': number },
  frames = 40,
) {
  const gl = r.getContext() as WebGL2RenderingContext,
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null,
    rows: Record<string, unknown>[] = [];
  const next = () => new Promise<void>((ok) => requestAnimationFrame(() => ok())),
    none: Marks = () => {};
  r.info.autoReset = false;
  if (!ext) console.warn('이 브라우저는 GPU 시간 재기를 지원하지 않아 호출과 삼각형만 셉니다.');
  for (const v of views) {
    show(v);
    for (let i = 0; i < 12; i++) {
      await next();
      draw(none);
    }
    r.info.reset();
    draw(none);
    const { calls, triangles } = r.info.render,
      cpu: number[] = [],
      whole: number[] = [],
      part: number[][] = PASSES.map(() => []),
      wait: { q: WebGLQuery; to: number[] }[] = [];
    const read = () => {
      if (!ext) return;
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        for (const w of wait) gl.deleteQuery(w.q);
        wait.length = 0;
        return;
      }
      while (wait.length && gl.getQueryParameter(wait[0].q, gl.QUERY_RESULT_AVAILABLE)) {
        const w = wait.shift()!;
        w.to.push(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(w.q);
      }
    };
    const begin = (to: number[]) => {
        const q = gl.createQuery()!;
        gl.beginQuery(ext!.TIME_ELAPSED_EXT, q);
        wait.push({ q, to });
      },
      end = () => gl.endQuery(ext!.TIME_ELAPSED_EXT);
    for (let i = 0; i < frames; i++) {
      await next();
      read();
      const t = performance.now();
      if (ext) begin(whole);
      draw(none);
      if (ext) end();
      cpu.push(performance.now() - t);
    } // 한 장 전체
    if (ext)
      for (let i = 0; i < frames / 2; i++) {
        await next();
        read();
        draw((k, on) => (on ? begin(part[k]) : end()));
      } // 단계별. 끊어 재면 조금 늘어나므로 비율만 본다
    for (let i = 0; i < 60 && wait.length; i++) {
      await next();
      read();
    }
    rows.push({
      시점: v,
      'GPU(ms)': ms(median(whole)),
      ...Object.fromEntries(PASSES.map((n, i) => [`${n}`, part[i].length ? ms(median(part[i])) : ext ? 0 : '못 잼'])),
      'CPU 명령(ms)': ms(median(cpu)),
      호출: calls,
      삼각형: triangles,
      ...info(),
    });
  }
  r.info.autoReset = true;
  console.table(rows);
  console.log('perf ' + JSON.stringify(rows));
  return rows;
}
