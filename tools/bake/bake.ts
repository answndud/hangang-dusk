/**
 * 간접광 굽기. 정점과 바닥 칸마다 빛 8갈래(하늘 3, 인공 5)가 닿는 비율을 광선 추적으로 구한다.
 * 색은 저장하지 않는다. 화면에서 갈래별 현재 색을 곱하므로 시간이 바뀌어도 다시 구울 필요가 없다.
 *   npm run bake            (환경변수 RAYS=광선 수, ONLY=vspan,site,ground 처럼 적으면 그 덩어리만, shop/body처럼 적으면 그 재질만 다시 굽는다)
 */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { BAKE_RANGE, BASIS, skyWeights } from '../../src/time/evening';
import type { Light, MatKey } from '../../src/world/geo';
import { setClerk } from '../../src/world/clerk';
import { GROUND_MAPS, UNLIT, mapSize, signature, staticChunks } from '../../src/world/static';
import { SHORE, WATER_Y } from '../../src/world/layout';
import { readClerk, readLight, writeLight } from './files';

const ALBEDO: Partial<Record<MatKey, number>> = {
  steel: 0.2,
  conc: 0.32,
  floor: 0.12,
  tile: 0.4,
  paint: 0.4,
  panel: 0.35,
  metal: 0.25,
  inox: 0.35,
  wood: 0.18,
  rock: 0.14,
  bark: 0.1,
  leaf: 0.12,
  cloth: 0.2,
  body: 0.3,
  sign: 0.4,
  turf: 0.08,
};
const RAYS = +(process.env.RAYS ?? 96),
  BOUNCES = 2;
const ONLY = process.env.ONLY?.split(',') ?? null;
setClerk(readClerk());
const chunks = staticChunks();
/** 가까이서 보는 매장 덩어리. 파묻힌 정점을 메우고 잡음을 고른다 */
const CLOSE = new Set(['store', 'goods', 'shop']);
/** 눈에 덜 띄는 곳은 광선을 줄인다: 잎은 조금만, 북쪽·남쪽 구간과 호안 돌은 절반 */
const effort = (chunk: string, k: MatKey) =>
  k === 'leaf'
    ? 0.06
    : chunk === 'north' || chunk === 'south' || k === 'rock'
      ? 0.4
      : k === 'body'
        ? 1
        : CLOSE.has(chunk) && k === 'cloth'
          ? 1.5
          : chunk === 'store' && k !== 'floor' && k !== 'conc' && k !== 'paint'
            ? 0.6
            : 1;
type Job = { kind: 'v'; chunk: number; mat: MatKey; from: number; to: number } | { kind: 'g'; map: number; from: number; to: number };

if (isMainThread) {
  const t0 = Date.now(),
    jobs: Job[] = [];
  const outV = new Map<string, Uint8Array>(),
    hid = new Map<string, Uint8Array>(),
    outG = GROUND_MAPS.map((m) => {
      const [w, h] = mapSize(m);
      return new Uint8Array(w * h * 8);
    });
  let n = 0;
  // 일부만 다시 구울 때는 지난 결과를 이어 쓴다. 크기가 달라진 덩어리는 어쩔 수 없이 다시 굽는다.
  const old = ONLY ? readLight() : new Map<string, Uint8Array>();
  const reuse = (key: string, name: string, to: Uint8Array) => {
    const q = old.get(key);
    if (!ONLY || ONLY.includes(name) || ONLY.includes(key) || q?.length !== to.length) return false;
    to.set(q);
    return true;
  };
  const fresh: boolean[] = [];
  chunks.forEach((c, i) => {
    for (const [k, p] of c.geo.parts) {
      if (UNLIT.has(k)) continue;
      const cnt = p.pos.length / 3;
      const buf = new Uint8Array(cnt * 8);
      outV.set(`${c.name}/${k}`, buf);
      if (reuse(`${c.name}/${k}`, c.name, buf)) continue;
      n += cnt;
      if (CLOSE.has(c.name)) hid.set(`${c.name}/${k}`, new Uint8Array(cnt));
      for (let a = 0; a < cnt; a += 1500) jobs.push({ kind: 'v', chunk: i, mat: k, from: a, to: Math.min(cnt, a + 1500) });
    }
  });
  GROUND_MAPS.forEach((m, i) => {
    const [w, h] = mapSize(m);
    fresh[i] = !reuse(`ground${i}`, 'ground', outG[i]);
    if (!fresh[i]) return;
    n += w * h;
    for (let a = 0; a < w * h; a += 3000) jobs.push({ kind: 'g', map: i, from: a, to: Math.min(w * h, a + 3000) });
  });
  console.log(`점 ${n}개, 일감 ${jobs.length}개, 광선 ${RAYS}`);
  const total = jobs.length;
  let done = 0;
  await Promise.all(
    Array.from(
      { length: Math.min(+(process.env.WORKERS ?? 4), cpus().length) },
      () =>
        new Promise<void>((ok, bad) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: {} });
          const next = () => {
            const j = jobs.pop();
            if (j) w.postMessage(j);
            else {
              void w.terminate();
              ok();
            }
          };
          w.on('message', (m: { ready?: true; job?: Job; data?: Uint8Array; bad?: Uint8Array }) => {
            if (m.job && m.data) {
              (m.job.kind === 'v' ? outV.get(`${chunks[m.job.chunk].name}/${m.job.mat}`)! : outG[m.job.map]).set(m.data, m.job.from * 8);
              if (m.job.kind === 'v') hid.get(`${chunks[m.job.chunk].name}/${m.job.mat}`)?.set(m.bad!, m.job.from);
              if (++done % 100 === 0) console.log(`${done}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
            }
            next();
          });
          w.on('error', bad);
        }),
    ),
  );
  for (const c of chunks)
    for (const [k, p] of c.geo.parts) {
      const b = hid.get(`${c.name}/${k}`);
      if (b) settle(outV.get(`${c.name}/${k}`)!, b, p.pos, p.nor, p.idx, `${c.name}/${k}`);
    }
  // 바닥 빛지도의 잡음을 약하게 고른다
  outG.forEach((g, i) => {
    if (!fresh[i]) return;
    const [w, h] = mapSize(GROUND_MAPS[i]);
    blur(g, w, h);
  });
  outG.forEach((g, i) => outV.set(`ground${i}`, g));
  const size = writeLight(outV, signature(chunks), RAYS);
  console.log(`끝 ${((Date.now() - t0) / 1000).toFixed(0)}s, ${(size / 1e6).toFixed(1)}MB`);
} else worker();

/** 다른 물건 속이나 바로 뒤에 파묻힌 정점은 까맣게 구워져 옆으로 번진다. 드러난 이웃의 빛으로 채우고, 촘촘한 면은 잡음을 고른다 */
function settle(g: Uint8Array, bad: Uint8Array, pos: ArrayLike<number>, nor: ArrayLike<number>, idx: ArrayLike<number>, name: string) {
  const n = pos.length / 3,
    near: Set<number>[] = Array.from({ length: n }, () => new Set<number>()),
    v = Float32Array.from(g),
    left = bad.slice();
  let hidden = 0;
  for (const b of bad) hidden += b;
  for (let i = 0; i < idx.length; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      near[idx[i + a]].add(idx[i + b]);
      near[idx[i + b]].add(idx[i + a]);
    }
  for (let pass = 0; pass < 24; pass++) {
    const fix: [number, number[]][] = [];
    for (let i = 0; i < n; i++)
      if (left[i]) {
        const ok = [...near[i]].filter((j) => !left[j]);
        if (ok.length) fix.push([i, ok]);
      }
    if (!fix.length) break;
    for (const [i, ok] of fix) for (let c = 0; c < 8; c++) v[i * 8 + c] = ok.reduce((a, j) => a + v[j * 8 + c], 0) / ok.length;
    for (const [i] of fix) left[i] = 0;
  }
  for (let pass = 0; pass < (name.endsWith('/body') ? 2 : 5); pass++) {
    const s = v.slice();
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 8; c++) {
        const q = s[i * 8 + c];
        let a = q,
          k = 1;
        for (const j of near[i]) {
          const d2 = (pos[i * 3] - pos[j * 3]) ** 2 + (pos[i * 3 + 1] - pos[j * 3 + 1]) ** 2 + (pos[i * 3 + 2] - pos[j * 3 + 2]) ** 2,
            same = nor[i * 3] * nor[j * 3] + nor[i * 3 + 1] * nor[j * 3 + 1] + nor[i * 3 + 2] * nor[j * 3 + 2],
            w = (Math.max(0, same) ** 6 / (1 + d2 / 0.004)) * Math.exp(-(((s[j * 8 + c] - q) / 30) ** 2));
          a += s[j * 8 + c] * w;
          k += w;
        }
        v[i * 8 + c] = a / k;
      }
  }
  for (let i = 0; i < v.length; i++) g[i] = Math.round(v[i]);
  if (hidden) console.log(`${name}: 파묻힌 정점 ${hidden}/${n}`);
}
function blur(g: Uint8Array, w: number, h: number) {
  const s = g.slice();
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++)
      for (let c = 0; c < 8; c++) {
        const at = (dx: number, dy: number) => s[((y + dy) * w + x + dx) * 8 + c],
          v = at(0, 0);
        let a = v * 2,
          k = 2;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]) {
          const q = at(dx, dy);
          if (Math.abs(q - v) < 26) {
            a += q;
            k++;
          }
        }
        g[(y * w + x) * 8 + c] = Math.round(a / k);
      }
}

function worker() {
  const pos: number[] = [],
    alb: number[] = [],
    lights: Light[] = [];
  const tri = (a: number[], al: number) => {
    for (const v of a) pos.push(v);
    alb.push(al);
  };
  chunks.forEach((c) => {
    for (const z of c.z) {
      for (const [k, p] of c.geo.parts) {
        if (UNLIT.has(k) || k === 'leaf' || (k === 'sign' && c.name === 'store') || (k === 'body' && c.name === 'goods')) continue; // 벽에 붙인 종이가 벽의 정점을 가려 얼룩지는 것과, 멀리서 볼 점원이 같은 자리의 가까운 점원을 가리는 것을 막는다
        const al = ALBEDO[k] ?? 0.2;
        for (let i = 0; i < p.idx.length; i += 3)
          tri(
            [0, 1, 2].flatMap((j) => {
              const q = p.idx[i + j] * 3;
              return [p.pos[q] + c.x, p.pos[q + 1], p.pos[q + 2] + z];
            }),
            al,
          );
      }
      for (const l of c.lights) if (l.power > 0) lights.push({ ...l, pos: l.pos.clone().add(new THREE.Vector3(c.x, 0, z)) });
    }
  });
  const quad = (x0: number, z0: number, x1: number, z1: number, y: number, al: number) => {
    tri([x0, y, z0, x0, y, z1, x1, y, z1], al);
    tri([x0, y, z0, x1, y, z1, x1, y, z0], al);
  };
  quad(-600, -600, 500, SHORE.edgeZ, -0.001, 0.07);
  quad(-900, SHORE.edgeZ, 900, 1200, WATER_Y, 0.05);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
  const bvh = new MeshBVH(geo, { indirect: true }),
    ray = new THREE.Ray();
  // 빛을 10m 격자에 나눠 담아 가까운 것만 본다
  const near = new Map<string, Light[]>();
  const lightsAt = (p: THREE.Vector3) => {
    const k = `${Math.round(p.x / 10)},${Math.round(p.z / 10)}`;
    let l = near.get(k);
    if (!l) {
      const cx = Math.round(p.x / 10) * 10,
        cz = Math.round(p.z / 10) * 10;
      near.set(k, (l = lights.filter((q) => Math.hypot(q.pos.x - cx, q.pos.z - cz) < q.range + 7)));
    }
    return l;
  };
  let seed = 1;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let cdf = new Float64Array(64);
  const L = new THREE.Vector3(),
    q = new THREE.Vector3(),
    T = new THREE.Vector3(),
    Bt = new THREE.Vector3();
  const hitFar = (o: THREE.Vector3, d: THREE.Vector3, far: number) => {
    ray.origin.copy(o);
    ray.direction.copy(d);
    return bvh.raycastFirst(ray, THREE.DoubleSide, 0.002, far);
  };

  /** 점 p(법선 n)에 직접 닿는 인공조명의 E/π를 갈래별로 더한다 */
  const direct = (p: THREE.Vector3, n: THREE.Vector3, w: number, acc: Float64Array, samples: number, pick: boolean) => {
    const ls = lightsAt(p);
    if (!ls.length) return;
    // 튕긴 자리에서는 두 개만 고른다. 밝게 닿을 등일수록 자주 골라야 등이 많아도 얼룩지지 않는다
    let sum = 0;
    if (pick) {
      if (cdf.length < ls.length) cdf = new Float64Array(ls.length * 2);
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i];
        L.copy(l.pos).sub(p);
        const d2 = L.lengthSq(),
          d = Math.sqrt(d2),
          cl = -L.dot(l.dir) / d;
        if (d < l.range + 4 && cl > 0)
          sum +=
            (l.power * cl ** l.n * (l.rect ? l.rect[0].length() * l.rect[1].length() : 1) * Math.max(L.dot(n) / d, l.rect ? 0.15 : 0)) /
            Math.max(d2, 0.6);
        cdf[i] = sum;
      }
      if (sum <= 0) return;
    }
    const cnt = pick ? Math.min(2, ls.length) : ls.length;
    for (let i = 0; i < cnt; i++) {
      let j = i,
        k = 1;
      if (pick) {
        const t = rnd() * sum;
        j = 0;
        while (j < ls.length - 1 && cdf[j] <= t) j++;
        k = sum / (cdf[j] - (j ? cdf[j - 1] : 0)) / cnt;
      }
      const l = ls[j],
        ns = l.rect ? samples : 1;
      for (let s = 0; s < ns; s++) {
        q.copy(l.pos);
        if (l.rect) q.addScaledVector(l.rect[0], (s + rnd()) / ns - 0.5).addScaledVector(l.rect[1], rnd() - 0.5);
        L.copy(q).sub(p);
        const d = L.length();
        if (d > l.range || d < 0.03) continue;
        L.divideScalar(d);
        const cn = L.dot(n),
          cl = -L.dot(l.dir);
        if (cn <= 0 || cl <= 0) continue;
        let I = l.power * cl ** l.n;
        if (l.rect) I *= l.rect[0].length() * l.rect[1].length();
        if (l.fade) I *= (1 - (d / l.range) ** 4) ** 2;
        const e = (I * cn) / Math.max(d * d, pick ? 0.6 : 0.05) / Math.PI;
        if (e < 2e-5) continue;
        if (hitFar(p, L, d - 0.06)) continue;
        acc[BASIS[l.basis]] += (e * w * k) / ns;
      }
    }
  };
  const NB = new THREE.Vector3(),
    N2 = new THREE.Vector3(),
    O = new THREE.Vector3(),
    D = new THREE.Vector3(),
    M = new THREE.Vector3();
  let close = 0.05,
    shut = 0; // 첫 광선 가운데 5cm 안에서 막히거나 물건의 속면에 닿은 비율
  const gather = (p: THREE.Vector3, n: THREE.Vector3, acc: Float64Array, rays: number, thin = false, fine = 10) => {
    acc.fill(0);
    direct(p, n, 1, acc, fine, false);
    if (thin) {
      NB.copy(n).negate();
      direct(p, NB, 0.7, acc, 10, false);
    } // 얇은 잎은 뒤에서 온 빛도 비친다
    const m = Math.round(Math.sqrt(rays));
    shut = 0;
    for (let a = 0; a < m; a++)
      for (let b = 0; b < m; b++) {
        O.copy(p);
        M.copy(n);
        let w = 1 / (m * m);
        for (let k = 0; k <= BOUNCES; k++) {
          const u = k ? rnd() : (a + rnd()) / m,
            v = k ? rnd() : (b + rnd()) / m,
            r = Math.sqrt(u),
            f = v * Math.PI * 2;
          T.set(Math.abs(M.y) > 0.9 ? 1 : 0, Math.abs(M.y) > 0.9 ? 0 : 1, 0)
            .cross(M)
            .normalize();
          Bt.crossVectors(M, T);
          D.copy(T)
            .multiplyScalar(r * Math.cos(f))
            .addScaledVector(Bt, r * Math.sin(f))
            .addScaledVector(M, Math.sqrt(Math.max(0, 1 - u)))
            .normalize();
          const h = hitFar(O, D, 1500);
          if (!h) {
            if (D.y > -0.02) {
              const s = skyWeights(D.x, Math.max(D.y, 0), D.z);
              acc[0] += s[0] * w;
              acc[1] += s[1] * w;
              acc[2] += s[2] * w;
            } else acc[2] += 0.05 * w;
            break;
          }
          if (!k && (h.distance < close || h.face!.normal.dot(D) > 0)) shut += w;
          N2.copy(h.face!.normal);
          if (N2.dot(D) > 0) N2.negate();
          w *= alb[Math.floor(h.face!.a / 3)];
          O.copy(h.point).addScaledVector(N2, 0.004);
          M.copy(N2);
          direct(O, N2, w, acc, 1, true);
          if (k === BOUNCES) break;
        }
      }
  };
  const enc = (acc: Float64Array, out: Uint8Array, o: number) => {
    for (let i = 0; i < 8; i++) out[o + i] = Math.round(255 * Math.sqrt(Math.min(1, acc[i] / BAKE_RANGE[i])));
  };
  const P = new THREE.Vector3(),
    Nn = new THREE.Vector3(),
    acc = new Float64Array(8);
  const inset = new Map<string, Float32Array>();
  /** 정점에서 바로 재면 모서리가 까맣게 새므로, 붙어 있는 면의 안쪽으로 조금 옮겨 잰다 */
  const insetOf = (ci: number, mat: MatKey) => {
    const key = `${ci}/${mat}`;
    let r = inset.get(key);
    if (r) return r;
    const p = chunks[ci].geo.parts.get(mat)!,
      n = p.pos.length / 3,
      cnt = new Float32Array(n);
    r = new Float32Array(n * 3);
    for (let i = 0; i < p.idx.length; i += 3) {
      const t = [p.idx[i], p.idx[i + 1], p.idx[i + 2]];
      for (let c = 0; c < 3; c++) {
        const m = (p.pos[t[0] * 3 + c] + p.pos[t[1] * 3 + c] + p.pos[t[2] * 3 + c]) / 3;
        for (const v of t) r[v * 3 + c] += m;
      }
      for (const v of t) cnt[v]++;
    }
    for (let v = 0; v < n; v++)
      for (let c = 0; c < 3; c++) r[v * 3 + c] = cnt[v] ? p.pos[v * 3 + c] * 0.86 + (r[v * 3 + c] / cnt[v]) * 0.14 : p.pos[v * 3 + c];
    inset.set(key, r);
    return r;
  };
  parentPort!.on('message', (job: Job) => {
    const out = new Uint8Array((job.to - job.from) * 8),
      bad = new Uint8Array(job.to - job.from);
    seed = job.from * 7919 + 13;
    if (job.kind === 'v') {
      const c = chunks[job.chunk],
        p = c.geo.parts.get(job.mat)!,
        q0 = insetOf(job.chunk, job.mat),
        rays = Math.max(4, RAYS * effort(c.name, job.mat));
      for (let i = job.from; i < job.to; i++) {
        Nn.set(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]);
        P.set(q0[i * 3] + c.x, q0[i * 3 + 1], q0[i * 3 + 2] + c.z[c.bakeAt]).addScaledVector(
          Nn,
          job.mat === 'body' ? (c.name === 'goods' ? 0.008 : 0.003) : 0.012,
        );
        close = job.mat === 'body' ? 0.0015 : 0.05;
        gather(
          P,
          Nn,
          acc,
          rays,
          job.mat === 'leaf',
          CLOSE.has(c.name) && (job.mat === 'cloth' || job.mat === 'body' || (c.name === 'store' && job.mat === 'paint')) ? 32 : 10,
        );
        if (shut > 0.8) bad[i - job.from] = 1;
        enc(acc, out, (i - job.from) * 8);
      }
    } else {
      const m = GROUND_MAPS[job.map],
        [w] = mapSize(m);
      Nn.set(0, 1, 0);
      for (let i = job.from; i < job.to; i++) {
        P.set(m.x0 + ((i % w) + 0.5) * m.cell, 0.006, m.z0 + (Math.floor(i / w) + 0.5) * m.cell);
        gather(P, Nn, acc, RAYS);
        enc(acc, out, (i - job.from) * 8);
      }
    }
    parentPort!.postMessage({ job, data: out, bad });
  });
  parentPort!.postMessage({ ready: true });
}
