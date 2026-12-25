/** 청담대교. 원점은 다리 중심선 위, +Z는 강 쪽. */
import { BRIDGE as B, WATER_Y } from './layout';
import { trackAt } from './track';
import { GLOW, Geo, rgb, v3, type Chunk, type Light } from './geo';

const STEEL = rgb(0x7d8288),
  STEEL_D = rgb(0x5c6167),
  GALV = rgb(0x8d9196),
  CONC = rgb(0xa39d95),
  ROAD = rgb(0x3c3c40),
  RUSTY = rgb(0x5a4a40);
const lampCol = rgb(0xffe6bd);
const BAY = 3; // 가로보 간격

/** 위층과 철도층의 상부 구조. z0..z1 구간. */
function deck(g: Geo, z0: number, z1: number, lights: Light[], rich: boolean) {
  const L = z1 - z0,
    zc = (z0 + z1) / 2,
    under = B.roadY - B.slabT,
    gb = B.girderBottomY,
    W = B.upperWidth / 2;
  // 위층 바닥판
  g.use('steel', STEEL_D);
  g.box(B.upperWidth, B.slabT, L, 0, B.roadY - B.slabT / 2, zc, { seg: 2.2 }, 'tns');
  g.use('floor', ROAD);
  g.box(B.upperWidth - 1, 0.02, L, 0, B.roadY + 0.01, zc, { seg: 15 }, 'bnswe');
  for (const s of [-1, 1]) {
    // 방호벽, 난간, 바깥 덧판
    g.use('conc', CONC);
    g.box(0.34, 0.62, L, s * (W - 0.25), B.roadY + 0.31, zc, { seg: 6 }, 'bns');
    g.use('steel', STEEL);
    g.box(0.06, 0.95, L, s * (W + 0.02), B.roadY - 0.42, zc, { seg: 3 }, 'ns');
    g.use('metal', GALV);
    g.box(0.07, 0.07, L, s * (W - 0.25), B.roadY + 0.92, zc, {}, 'ns');
    g.box(0.05, 0.05, L, s * (W - 0.25), B.roadY + 0.76, zc, {}, 'ns');
    if (rich) for (let z = z0 + 1; z < z1; z += 2) g.box(0.06, 0.32, 0.09, s * (W - 0.25), B.roadY + 0.76, z, {}, 'bt');
    // 주거더: 상자 단면, 아래 플랜지, 이음판
    g.use('steel', STEEL);
    g.box(1.7, under - gb, L, s * B.girderX, (under + gb) / 2, zc, { seg: 1.5 }, 'tns');
    g.box(1.95, 0.05, L, s * B.girderX, gb - 0.02, zc, { seg: 1.5 }, 'ns');
    // 세로 리브
    g.use('steel', STEEL_D);
    for (const x of [9.6, 11.2, 12.7]) g.box(0.12, 0.3, L, s * x, under - 0.15, zc, { seg: 3 }, 'tns');
    for (const x of [1.3, 3.0, 4.7]) g.box(0.14, 0.34, L, s * x, under - 0.17, zc, { seg: 3 }, 'tns');
    // 배수관
    g.use('metal', GALV);
    if (rich) g.box(0.16, 0.16, L, s * 6.5, gb + 0.35, zc, { seg: 6 }, 'ns');
  }
  for (let z = z0 + BAY / 2; z < z1; z += BAY) {
    g.use('steel', STEEL_D);
    g.box(2 * B.girderX - 1.7, 0.85, 0.03, 0, under - 0.42, z, { seg: 2.2 }, 'twe');
    g.box(2 * B.girderX - 1.7, 0.03, 0.32, 0, under - 0.85, z, { seg: 2.2 }, 'we');
    for (const s of [-1, 1]) {
      // 바깥으로 뻗은 브래킷: 끝으로 갈수록 얇아지는 웨브와 플랜지
      const xa = s * (B.girderX + 0.85),
        xb = s * W,
        ya = gb + 0.55,
        yb = under - 0.42,
        t = 0.02,
        lo = Math.min(xa, xb),
        hi = Math.max(xa, xb),
        yl = s > 0 ? ya : yb,
        yh = s > 0 ? yb : ya;
      g.use('steel', STEEL);
      g.hexa(
        [
          v3(lo, yl, z - t),
          v3(hi, yh, z - t),
          v3(hi, yh, z + t),
          v3(lo, yl, z + t),
          v3(lo, under, z - t),
          v3(hi, under, z - t),
          v3(hi, under, z + t),
          v3(lo, under, z + t),
        ],
        { seg: 1.6 },
        'btwe',
      );
      g.strut(v3(xa, ya, z), v3(xb, yb, z), 0.3, 0.03, 0.3, 0.03, v3(0, 0, 1), { seg: 1.6 });
    }
  }
  // 철도층: 사다리꼴 상자 거더 + 바닥판 + 브래킷
  const rt = B.railY - 0.62,
    rb = B.railGirderBottomY,
    hw = B.lowerWidth / 2;
  g.use('steel', STEEL);
  for (const s of [-1, 1]) {
    const x0 = s * 2.7,
      x1 = s * 3.35,
      a = v3(x0, rb, z0),
      b = v3(x0, rb, z1),
      c = v3(x1, rt - 0.3, z1),
      d = v3(x1, rt - 0.3, z0);
    if (s > 0) g.quad(b, a, d, c, { seg: 1.6 });
    else g.quad(a, b, c, d, { seg: 1.6 });
    for (let z = z0 + BAY / 2; z < z1; z += BAY)
      g.strut(v3(x1, rt - 1.5, z), v3(s * (hw - 0.1), rt - 0.35, z), 0.16, 0.22, 0.16, 0.16, v3(0, 0, 1), { seg: 2 });
    // 난간: 발판, 기둥, 가로대, 아랫단 판
    g.box(0.04, 0.55, L, s * (hw - 0.02), B.railY - 0.3, zc, { seg: 3 }, 'ns');
    g.use('metal', GALV);
    for (const y of [0.35, 0.68, 1.0]) g.box(0.045, 0.045, L, s * (hw - 0.1), B.railY + y, zc, { seg: 6 }, 'ns');
    for (let z = z0 + 0.75; z < z1; z += 1.5) g.box(0.06, 1.1, 0.06, s * (hw - 0.1), B.railY + 0.48, z, {}, 'bt');
    g.use('steel', STEEL_D);
    g.box(0.5, 0.18, L, s * (hw - 0.55), B.railY - 0.2, zc, { seg: 6 }, 'ns'); // 케이블 덕트
    g.use('steel', STEEL);
  }
  g.box(5.4, 0.04, L, 0, rb, zc, { seg: 1.8 }, 'tns');
  g.use('steel', STEEL_D);
  g.box(B.lowerWidth, 0.3, L, 0, rt - 0.15, zc, { seg: 2 }, 'ns');
  // 점검 통로 (거더 아래 매달린 발판)
  g.use('metal', GALV);
  g.box(0.9, 0.05, L, 0, rb - 0.75, zc, { seg: 3 }, 'ns');
  for (const s of [-1, 1]) {
    g.box(0.04, 0.04, L, s * 0.45, rb - 0.1, zc, {}, 'ns');
    g.box(0.04, 0.04, L, s * 0.45, rb - 0.4, zc, {}, 'ns');
  }
  if (rich) for (let z = z0 + 0.75; z < z1; z += 1.5) for (const s of [-1, 1]) g.box(0.04, 0.75, 0.04, s * 0.45, rb - 0.38, z, {}, 'bt');
  // 궤도
  g.use('floor', RUSTY);
  g.box(7.2, 0.35, L, 0, B.railY - 0.38, zc, { seg: 3 }, 'bns');
  for (const t of [-1, 1]) {
    if (rich) {
      g.use('conc', rgb(0x77716a));
      for (let z = z0 + 0.3; z < z1; z += 0.62) g.box(2.4, 0.12, 0.24, t * B.trackX, B.railY - 0.2, z, {}, 'bns');
    }
    g.use('inox', rgb(0x9a8f86));
    for (const s of [-1, 1]) g.box(0.07, 0.15, L, t * B.trackX + s * 0.7175, B.railY - 0.075, zc, { seg: 15 }, 'bns');
    // 전차선: 조가선은 처지고 접촉선은 수평
    g.use('metal', rgb(0x3b3a3a));
    g.box(0.025, 0.025, L, t * B.trackX, B.railY + 5.0, zc, {}, 'ns');
    const wire = Math.min(45, L);
    for (let z = z0; z < z1 - 1; z += wire)
      for (let i = 0; i < 9; i++) {
        const y = (u: number) => B.railY + 5.35 + 0.7 * (2 * u - 1) ** 2,
          u0 = i / 9,
          u1 = (i + 1) / 9;
        g.strut(v3(t * B.trackX, y(u0), z + wire * u0), v3(t * B.trackX, y(u1), z + wire * u1), 0.022, 0.022);
        if (i) g.box(0.012, y(u0) - B.railY - 5, 0.012, t * B.trackX, (y(u0) + B.railY + 5) / 2, z + wire * u0, {}, 'bt');
      }
  }
  // 전차선 지지대: 양쪽 기둥과 격자 빔
  for (let z = z0; z < z1 - 1; z += Math.min(45, L)) {
    g.use('metal', GALV);
    for (const s of [-1, 1]) {
      const x = s * (hw - 0.45);
      g.box(0.22, 6.4, 0.22, x, B.railY + 2.9, z, { seg: 2 }, 'bt');
      g.strut(v3(x, B.railY + 5.5, z), v3(s * B.trackX, B.railY + 6.0, z), 0.06, 0.06);
      g.strut(v3(x, B.railY + 4.9, z), v3(s * B.trackX, B.railY + 5.05, z), 0.05, 0.05);
      g.use('conc', rgb(0x6b4a3a));
      g.cyl(0.07, 0.07, 0.32, x - s * 0.5, B.railY + 5.42, z, 8);
      g.use('metal', GALV);
    }
    for (const y of [6.1, 5.75]) g.box(2 * hw - 0.9, 0.07, 0.07, 0, B.railY + y, z, { seg: 2 }, 'we');
    for (let i = 0; i < 12; i++) {
      const x = -hw + 0.5 + i * ((2 * hw - 1) / 12);
      g.strut(
        v3(x, B.railY + (i % 2 ? 6.1 : 5.75), z),
        v3(x + (2 * hw - 1) / 12, B.railY + (i % 2 ? 5.75 : 6.1), z),
        0.035,
        0.035,
        0.035,
        0.035,
        v3(0, 0, 1),
      );
    }
  }
  // 위층 가로등
  for (let z = z0 + 7.5; z < z1; z += 30)
    for (const s of [-1, 1]) {
      const zz = s > 0 ? z : z + 15,
        x = s * (W - 0.3);
      if (zz > z1) continue;
      g.use('metal', GALV);
      g.cyl(0.11, 0.07, 8.6, x, B.roadY + 0.6, zz, 8, {}, false);
      g.tube(
        [
          v3(x, B.roadY + 9.1, zz),
          v3(x - s * 0.12, B.roadY + 9.55, zz),
          v3(x - s * 0.6, B.roadY + 9.85, zz),
          v3(x - s * 1.9, B.roadY + 10.0, zz),
        ],
        0.05,
        6,
      );
      g.box(0.85, 0.12, 0.3, x - s * 2.2, B.roadY + 10.02, zz);
      g.glow(GLOW.road, 9, lampCol, () => g.box(0.6, 0.05, 0.24, x - s * 2.2, B.roadY + 9.94, zz, {}, 't'));
      lights.push({ basis: 'road', pos: v3(x - s * 2.2, B.roadY + 9.85, zz), dir: v3(0, -1, 0), power: 55, n: 1.2, range: 45 });
    }
}

/** 벽식 교각의 외곽선. 양 끝이 둥근 필라스터이고 가운데 면은 조금 들어가 있다. */
function pierOutline(half: number, t: number, inset: number, n = 9): [number, number, number, number][] {
  const p: [number, number, number, number][] = [],
    r = t / 2,
    cx = half - r;
  // +X 끝: z가 +에서 -로 (바깥을 보는 순서)
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 - (Math.PI * i) / n;
    p.push([cx + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  const flat = (s: number) => {
    const z = -s * r,
      zi = -s * (r - inset),
      m = 6;
    p.push([s * (cx - 0.9), z, 0, -s], [s * (cx - 0.9), z, -s * 0.9, -s * 0.3], [s * (cx - 1.05), zi, -s * 0.9, -s * 0.3]);
    for (let i = 0; i <= m; i++) p.push([s * (cx - 1.05) * (1 - (2 * i) / m), zi, 0, -s]);
    p.push([-s * (cx - 1.05), zi, s * 0.9, -s * 0.3], [-s * (cx - 0.9), z, s * 0.9, -s * 0.3], [-s * (cx - 0.9), z, 0, -s]);
  };
  flat(1);
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 - (Math.PI * i) / n;
    p.push([-cx + r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a)]);
  }
  flat(-1);
  p.push([...p[0]]);
  return p;
}

function vPier(g: Geo, lights: Light[], rich: boolean) {
  const top = B.pierTopY,
    h = top - WATER_Y + 1,
    half = B.pierW / 2;
  const taper = (v: number): [number, number] => {
    const k = 0.87 + 0.13 * v ** 1.6;
    return [k, 0.9 + 0.1 * v];
  };
  g.use('conc', CONC);
  g.wall(pierOutline(half, B.pierT, 0.35), h, WATER_Y - 1, 16, taper);
  g.box(B.pierW - B.pierT, 0.1, B.pierT - 0.1, 0, top - 0.05, 0, { seg: 2 }, 'b');
  for (const s of [-1, 1]) g.cyl(B.pierT / 2 - 0.03, B.pierT / 2 - 0.03, 0.1, s * (half - B.pierT / 2), top - 0.1, 0, 18);
  g.box(6.6, 1.0, 3.6, 0, top + 0.45, 0, { seg: 1.5 }, 'b'); // 철도 거더 받침
  const ped = (k: number) => pierOutline(half * 0.87 + k, B.pierT * 0.9 + 2 * k, 0).map((p) => p);
  g.use('conc', rgb(0x7d776f));
  g.wall(ped(1.5), 1.6, WATER_Y - 1, 2, () => [1, 1]);
  g.box(2 * (half * 0.87 + 1.5) - B.pierT, 0.05, B.pierT * 0.9 + 3, 0, WATER_Y + 0.58, 0, { seg: 1.5 }, 'b');
  for (const s of [-1, 1])
    g.cyl(B.pierT * 0.45 + 1.5, B.pierT * 0.45 + 1.5, 0.05, s * (half * 0.87 - B.pierT * 0.45), WATER_Y + 0.555, 0, 22);
  // 점검 발코니와 난간
  for (const s of [-1, 1]) {
    const cx = s * (half - B.pierT / 2),
      R = B.pierT / 2 + 0.75,
      a0 = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    const ring = (r: number, y: number) =>
      Array.from({ length: 15 }, (_, i) => {
        const a = a0 + (Math.PI * i) / 14;
        return v3(cx + r * Math.cos(a), y, r * Math.sin(a));
      });
    g.use('steel', STEEL);
    const o = ring(R, top - 0.75),
      n = ring(B.pierT / 2 - 0.05, top - 0.75);
    for (let i = 0; i < 14; i++) {
      const u = v3(0, 0.12, 0),
        k = (p: { clone(): ReturnType<typeof v3> }) => p.clone().add(u);
      g.quad(n[i], o[i], o[i + 1], n[i + 1]);
      g.quad(k(n[i + 1]), k(o[i + 1]), k(o[i]), k(n[i]));
      g.quad(o[i + 1], o[i], k(o[i]), k(o[i + 1]));
    }
    g.use('metal', GALV);
    for (const y of [0.05, 0.45]) g.tube(ring(R - 0.05, top - 0.2 + y), 0.028, 6);
    for (let i = 0; i < 15; i++) {
      const p = ring(R - 0.05, top - 0.75)[i];
      g.box(0.05, 1.05, 0.05, p.x, p.y + 0.52, p.z, {}, 'bt');
    }
    // V자 부재: 아래가 좁고 위로 벌어지는 상자 단면과 테두리
    for (const d of [-1, 1]) {
      const a = v3(s * (B.girderX - 0.55), top + 0.1, d * 0.75),
        b = v3(s * B.girderX, B.girderBottomY + 0.45, d * B.legReach);
      g.use('steel', STEEL);
      g.strut(a, b, 1.45, 1.55, 1.6, 2.7, v3(1, 0, 0), { seg: 1.3 });
      if (rich) {
        const ax = b.clone().sub(a),
          len = ax.length();
        ax.normalize();
        g.use('steel', STEEL_D);
        for (let k = 4; k < len - 3; k += 4.6) {
          const c = a.clone().addScaledVector(ax, k),
            t = k / len;
          g.strut(c, c.clone().addScaledVector(ax, 0.35), 1.49 + 0.15 * t, 1.6 + 1.15 * t);
        }
      }
    }
    g.use('steel', STEEL_D);
    g.box(1.9, 1.3, 3.0, s * (B.girderX - 0.6), top + 0.55, 0, { seg: 1 }, 'b');
    // 조명 기구
    for (const [dz, dx] of [
      [-1.7, 0.5],
      [0, 1.0],
      [1.7, 0.5],
    ] as const) {
      const x = s * (half + dx - 0.55),
        y = top + 0.32,
        z = dz * 1.2;
      g.use('metal', rgb(0x2e3032));
      g.box(0.4, 0.35, 0.4, x, y, z);
      g.glow(GLOW.orange, 3, rgb(0xffb26e), () => g.box(0.3, 0.04, 0.3, x, y - 0.2, z, {}, 't'));
      lights.push({
        basis: 'orange',
        pos: v3(x + s * 0.45, y - 0.45, z * 1.25),
        dir: v3(-s * 0.16, -1, -0.04 * dz).normalize(),
        power: 46,
        n: 3,
        range: 40,
      });
      lights.push({
        basis: 'orange',
        pos: v3(x + s * 1.5, y + 0.2, z * 1.1),
        dir: v3(-s * 0.16, 0.46, dz === 0 ? 0 : Math.sign(dz)).normalize(),
        power: dz === 0 ? 0 : 150,
        n: 9,
        range: 27,
      });
    }
    for (const d of [-1, 1])
      lights.push({
        basis: 'orange',
        pos: v3(s * (half - 1.2), top - 0.9, d * (B.pierT / 2 + 1.7)),
        dir: v3(-s * 0.42, -1, -d * 0.16).normalize(),
        power: 130,
        n: 2.2,
        range: 40,
      }); // 넓은 면을 쓸어내리는 빛
    for (const d of [-1, 1]) {
      const x = s * 5.4,
        z = d * 2.15;
      g.use('metal', rgb(0x2e3032));
      g.box(0.45, 0.4, 0.4, x, top + 0.3, z);
      g.glow(GLOW.green, 2.5, rgb(0x9fe8b4), () => g.box(0.34, 0.3, 0.05, x, top + 0.42, z + d * 0.22));
      lights.push({
        basis: 'green',
        pos: v3(x + s * 0.5, top + 0.8, z + d * 0.5),
        dir: v3(s * 0.08, 0.72, d).normalize(),
        power: 230,
        n: 5,
        range: 60,
      });
      lights.push({
        basis: 'green',
        pos: v3(x, top + 0.3, z + d * 0.6),
        dir: v3(-s * 0.25, 0.12, d).normalize(),
        power: 50,
        n: 6,
        range: 45,
      });
    }
  }
  if (rich) {
    // 교각 사다리와 낙수관
    g.use('metal', rgb(0x4a4744));
    for (let y = WATER_Y + 1; y < top - 1; y += 0.42) g.box(0.36, 0.025, 0.05, 2.2, y, 2.12 + (y - WATER_Y) * 0.012, {}, 'bt');
    g.use('metal', GALV);
    g.cyl(0.09, 0.09, h - 1.8, -4.2, WATER_Y + 0.6, 2.35, 8, { seg: 2 }, false);
  }
}

function bent(g: Geo, z: number) {
  // 육지 구간의 둥근 기둥
  g.use('conc', CONC);
  for (const s of [-1, 1]) {
    g.cyl(1.45, 1.45, B.girderBottomY - 1.4 - WATER_Y, s * 8.3, WATER_Y, z, 28, { seg: 1.6 }, false);
    g.box(3.2, 1.4, 3.0, s * 8.0, B.girderBottomY - 0.72, z, { seg: 1.6 });
  }
  g.box(15, 1.9, 2.2, 0, B.railGirderBottomY - 1.0, z, { seg: 1.6 });
}

/** 자양역: 위층 상판 아래에 달린 긴 상자. 멀리서 띠창만 보인다. */
function station(g: Geo) {
  for (const s of [-1, 1]) {
    g.use('paint', rgb(0x6f7f84));
    g.box(0.2, 1.7, 220, s * 6.2, B.railY + 0.5, -310, { seg: 4 });
    g.box(0.2, 2.0, 220, s * 6.2, B.railY + 4.7, -310, { seg: 4 });
    g.glow(GLOW.always, 0.55, rgb(0xfff0d0), () => g.box(0.1, 2.4, 220, s * 6.1, B.railY + 2.55, -310));
    g.use('metal', rgb(0x3a3d42));
    for (let z = -420; z <= -200; z += 5) g.box(0.24, 2.4, 0.18, s * 6.22, B.railY + 2.55, z);
  }
}

export function bridgeChunks(): Chunk[] {
  const mk = (name: string, z: number[], bakeAt: number, f: (g: Geo, l: Light[]) => void, coarse = 1): Chunk => {
    const geo = new Geo(),
      lights: Light[] = [];
    geo.coarse = coarse;
    f(geo, lights);
    return { name, geo, z, bakeAt, lights };
  };
  const zs = Array.from({ length: B.vPierCount }, (_, i) => B.firstPierZ + i * B.span),
    endV = zs[zs.length - 1] + 45;
  return [
    mk('vspan', zs.slice(0, 3), 1, (g, l) => {
      deck(g, -45, 45, l, true);
      vPier(g, l, true);
    }),
    mk(
      'vspanFar',
      zs.slice(3),
      0,
      (g, l) => {
        deck(g, -45, 45, l, false);
        vPier(g, l, false);
      },
      2.2,
    ), // 270m 밖
    mk('north', [0], 0, (g, l) => {
      for (let z = -420; z < 0; z += 30) deck(g, z, z + 30, l, false);
      for (let z = -20; z > -420; z -= 40) bent(g, z);
      station(g);
      g.warp((x, z) => trackAt(z, x));
      for (const q of l) {
        const t = trackAt(q.pos.z, q.pos.x);
        q.pos.x = t.x;
        q.pos.z = t.z;
      }
    }),
    mk(
      'south',
      [0],
      0,
      (g, l) => {
        deck(g, endV, B.zSouth, l, false);
        for (let z = endV + 20; z < B.zSouth; z += 40) bent(g, z);
      },
      6,
    ), // 700m 밖
  ];
}
