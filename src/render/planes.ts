/** 빛 8갈래를 정점마다 번갈아 놓은 값과, 갈래별로 모아 놓은 값을 서로 바꾼다. 모아 놓아야 파일이 잘 줄어든다. */
const CH = 8;
export function plane(a: Uint8Array): Uint8Array {
  const n = a.length / CH,
    out = new Uint8Array(a.length);
  for (let c = 0; c < CH; c++) for (let i = 0; i < n; i++) out[c * n + i] = a[i * CH + c];
  return out;
}
export function unplane(a: Uint8Array): Uint8Array {
  const n = a.length / CH,
    out = new Uint8Array(a.length);
  for (let c = 0; c < CH; c++) for (let i = 0; i < n; i++) out[i * CH + c] = a[c * n + i];
  return out;
}
/** 갈래별로 모은 값에서 앞 네 갈래와 뒤 네 갈래를 RGBA 두 벌로 꺼낸다 */
export function split(a: Uint8Array): [Uint8Array, Uint8Array] {
  const n = a.length / CH;
  return [0, 4].map((o) => {
    const out = new Uint8Array(n * 4);
    for (let c = 0; c < 4; c++) for (let i = 0; i < n; i++) out[i * 4 + c] = a[(o + c) * n + i];
    return out;
  }) as [Uint8Array, Uint8Array];
}
