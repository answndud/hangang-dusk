/** 항상 같은 결과를 내는 난수. 굽기(Node)와 화면(브라우저)이 같은 형태를 만들어야 하므로 Math.random을 쓰지 않는다. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 반복되는 격자 위의 부드러운 잡음 (0..1) */
export function tileNoise(size: number, cells: number, seed: number): Float32Array {
  const r = rng(seed),
    g = new Float32Array(cells * cells * 2);
  for (let i = 0; i < cells * cells; i++) {
    const a = r() * Math.PI * 2;
    g[i * 2] = Math.cos(a);
    g[i * 2 + 1] = Math.sin(a);
  }
  const out = new Float32Array(size * size),
    f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const dot = (cx: number, cy: number, dx: number, dy: number) => {
    const i = ((cy % cells) * cells + (cx % cells)) * 2;
    return g[i] * dx + g[i + 1] * dy;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = (x / size) * cells,
        py = (y / size) * cells,
        ix = Math.floor(px),
        iy = Math.floor(py),
        dx = px - ix,
        dy = py - iy,
        u = f(dx),
        v = f(dy);
      const a = dot(ix, iy, dx, dy),
        b = dot(ix + 1, iy, dx - 1, dy),
        c = dot(ix, iy + 1, dx, dy - 1),
        d = dot(ix + 1, iy + 1, dx - 1, dy - 1);
      out[y * size + x] = 0.5 + 0.7 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    }
  return out;
}
export function tileFbm(size: number, cells: number, oct: number, seed: number, gain = 0.5): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1,
    sum = 0;
  for (let o = 0; o < oct; o++) {
    const n = tileNoise(size, cells << o, seed + o * 101);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
