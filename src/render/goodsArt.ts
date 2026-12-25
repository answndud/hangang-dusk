/** 지어낸 상품들의 포장. 50cm 앞에서 봐도 글자와 그림이 또렷하도록 크게 그리고, 먼 모양에 쓰는 작은 그림도 여기서 줄여 쓴다. */
import * as THREE from 'three';
import { rng } from '../core/rng';
import { GOODS, GOODS_H, GOODS_W } from '../world/goodsMap';

const KR = "'SignKR','SignLatin',sans-serif",
  FAT = "'SignFat','SignFatLatin','SignKR',sans-serif";
const HUE = [8, 28, 46, 96, 150, 190, 212, 262, 330, 2, 36, 172];
/** 봉지: 이름, 맛, 무엇이 들었는지 */
const PACK: [string, string, string][] = [
  ['바삭칩', '소금 감자', 'chip'],
  ['강바람', '양파 고리', 'ring'],
  ['노을콘', '구운 옥수수', 'cone'],
  ['초록콩', '볶은 완두', 'bean'],
  ['별사탕', '다섯 가지 색', 'star'],
  ['파도링', '매콤 새우', 'ring'],
  ['달빛칩', '검은깨 감자', 'chip'],
  ['보라감', '자색고구마', 'chip'],
  ['딸기맛', '딸기 뻥과자', 'ball'],
  ['매운맛', '고추 막대', 'stick'],
  ['치즈볼', '진한 치즈', 'ball'],
  ['김부각', '찹쌀 김', 'leaf'],
];
const BOX: [string, string, string][] = [
  ['초코과자', '진한 코코아', 'cookie'],
  ['쌀과자', '우리 쌀 그대로', 'rice'],
  ['견과', '하루 한 줌', 'bean'],
  ['비스킷', '버터 듬뿍', 'square'],
];
const CUP: [string, string, number][] = [
  ['얼큰탕면', '맵기 3', 12],
  ['맑은국수', '맵기 0', 44],
  ['해물라면', '맵기 2', 18],
  ['김치라면', '맵기 3', 8],
  ['우동한컵', '맵기 0', 36],
  ['짜장라면', '맵기 1', 24],
];
/** 마실 것의 색: 색상, 채도, 밝기. 이름에 어울리게 둘씩 */
const DRINK: [number, number, number][] = [
  [196, 52, 52],
  [42, 78, 50],
  [26, 52, 38],
  [20, 40, 24],
  [206, 36, 72],
  [286, 38, 36],
  [150, 42, 42],
  [32, 74, 48],
  [16, 56, 42],
  [10, 46, 34],
  [340, 46, 66],
  [262, 42, 42],
];
const CAN: [string, string][] = [
  ['탄산수', '라임 한 방울'],
  ['유자차', '달콤 쌉쌀'],
  ['보리차', '구수한 맛'],
  ['커피', '묵직한 로스팅'],
  ['우유', '부드러운'],
  ['포도', '진한 과즙'],
];

export function goodsCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = GOODS_W;
  cv.height = GOODS_H;
  const c = cv.getContext('2d')!,
    r = rng(654);
  c.fillStyle = '#777';
  c.fillRect(0, 0, GOODS_W, GOODS_H);
  c.textBaseline = 'middle';
  const on = (name: string, bg: string, f: (w: number, h: number) => void) => {
    const [x, y, w, h] = GOODS[name];
    c.save();
    c.beginPath();
    c.rect(x - 1, y - 1, w + 2, h + 2);
    c.clip();
    c.translate(x, y);
    c.fillStyle = bg;
    c.fillRect(-1, -1, w + 2, h + 2);
    f(w, h);
    c.restore();
  };
  const t = (s: string, x: number, y: number, size: number, col: string, font = KR, align: CanvasTextAlign = 'center', max?: number) => {
    c.font = `700 ${size}px ${font}`;
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(s, x, y, max);
  };
  /** 두른 테가 있는 큰 글자 */
  const big = (s: string, x: number, y: number, size: number, col: string, edge: string, max: number) => {
    c.font = `700 ${size}px ${FAT}`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.16;
    c.strokeStyle = edge;
    c.strokeText(s, x, y, max);
    c.fillStyle = col;
    c.fillText(s, x, y, max);
  };
  const oval = (x: number, y: number, a: number, b: number, q = 0, col?: string) => {
    c.beginPath();
    c.ellipse(x, y, a, b, q, 0, 7);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
  };
  const shade = (x: number, y: number, a: number, b: number, q: number, H: number, S: number, L: number) => {
    const g = c.createRadialGradient(x - a * 0.3, y - b * 0.4, a * 0.1, x, y, a * 1.1);
    g.addColorStop(0, `hsl(${H} ${S}% ${L + 16}%)`);
    g.addColorStop(0.7, `hsl(${H} ${S}% ${L}%)`);
    g.addColorStop(1, `hsl(${H - 6} ${S}% ${L - 16}%)`);
    oval(x, y, a, b, q);
    c.fillStyle = g;
    c.fill();
  };
  /** 봉지에 그려 넣는 먹거리 하나 */
  const bite = (kind: string, x: number, y: number, s: number, H: number) => {
    const q = r() * 6.28,
      j = r();
    c.save();
    c.shadowColor = '#0005';
    c.shadowBlur = s * 0.25;
    c.shadowOffsetY = s * 0.12;
    if (kind === 'chip') {
      const v = H > 240 && H < 300;
      shade(x, y, s, s * (0.6 + j * 0.2), q, v ? 288 : 41, v ? 34 : 74, v ? 38 : 60);
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.strokeStyle = v ? '#ffffff22' : '#a8660c55';
      c.lineWidth = s * 0.05;
      for (let k = -2; k <= 2; k++) {
        c.beginPath();
        c.ellipse(x + Math.cos(q) * k * s * 0.3, y + Math.sin(q) * k * s * 0.3, s * 0.05, s * 0.45, q, 0, 7);
        c.stroke();
      }
      for (let k = 0; k < 6; k++) oval(x + (r() - 0.5) * s, y + (r() - 0.5) * s * 0.7, s * 0.03, s * 0.03, 0, '#7a4a1455');
    } else if (kind === 'ring') {
      oval(x, y, s * 0.72, s * 0.62, q);
      c.lineWidth = s * 0.46;
      c.strokeStyle = '#b86a1c';
      c.stroke();
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.lineWidth = s * 0.34;
      c.strokeStyle = '#dc9a40';
      c.stroke();
      c.lineWidth = s * 0.08;
      c.strokeStyle = '#f6d28e';
      c.beginPath();
      c.ellipse(x, y - s * 0.05, s * 0.76, s * 0.66, q, 3.4, 5.6);
      c.stroke();
    } else if (kind === 'cone') {
      c.translate(x, y);
      c.rotate(q);
      const g = c.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
      g.addColorStop(0, '#b8741a');
      g.addColorStop(0.4, '#f0bf58');
      g.addColorStop(1, '#c07a1e');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -s * 1.1);
      c.quadraticCurveTo(s * 0.6, s * 0.4, s * 0.46, s * 0.7);
      c.quadraticCurveTo(0, s, -s * 0.46, s * 0.7);
      c.quadraticCurveTo(-s * 0.6, s * 0.4, 0, -s * 1.1);
      c.fill();
      c.shadowBlur = 0;
      oval(0, s * 0.72, s * 0.34, s * 0.13, 0, '#7a4310');
    } else if (kind === 'bean') shade(x, y, s * 0.62, s * 0.54, q, H > 80 && H < 130 ? 84 : 28 + j * 10, 46, H > 80 && H < 130 ? 46 : 42);
    else if (kind === 'star') {
      c.translate(x, y);
      c.fillStyle = `hsl(${((j * 5) | 0) * 72} 60% 76%)`;
      c.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283,
          z = s * (k % 2 ? 0.36 : 0.58);
        c.lineTo(Math.cos(a) * z, Math.sin(a) * z);
      }
      c.fill();
      c.shadowBlur = 0;
      oval(-s * 0.12, -s * 0.14, s * 0.14, s * 0.1, 0, '#ffffff99');
    } else if (kind === 'ball') {
      const p = H > 300;
      shade(x, y, s * 0.62, s * 0.6, 0, p ? 348 : 38, p ? 62 : 88, p ? 72 : 56);
      c.shadowBlur = 0;
      for (let k = 0; k < 8; k++)
        oval(x + (r() - 0.5) * s * 0.8, y + (r() - 0.5) * s * 0.8, s * 0.05, s * 0.05, 0, p ? '#b8385a44' : '#a85a0044');
    } else if (kind === 'stick') {
      c.translate(x, y);
      c.rotate(-0.9 + j * 0.8);
      const g = c.createLinearGradient(0, -s * 0.2, 0, s * 0.2);
      g.addColorStop(0, '#f08a4a');
      g.addColorStop(1, '#a8321a');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-s * 1.2, -s * 0.18, s * 2.4, s * 0.36, s * 0.16);
      c.fill();
      c.shadowBlur = 0;
      for (let k = 0; k < 9; k++) oval((r() - 0.5) * s * 2.1, (r() - 0.5) * s * 0.24, s * 0.035, s * 0.035, 0, '#5a0c08');
    } else if (kind === 'leaf') {
      c.translate(x, y);
      c.rotate(q);
      c.fillStyle = '#1c3324';
      c.fillRect(-s * 0.8, -s * 0.55, s * 1.6, s * 1.1);
      c.shadowBlur = 0;
      for (let k = 0; k < 40; k++)
        oval((r() - 0.5) * s * 1.5, (r() - 0.5) * s, s * 0.05, s * 0.035, r() * 3, k % 4 ? '#e8dfc0cc' : '#c8963a');
    } else if (kind === 'cookie') {
      shade(x, y, s, s * 0.94, 0, 22, 46, 26);
      c.shadowBlur = 0;
      for (let k = 0; k < 9; k++) {
        const a = r() * 6.3,
          b = Math.sqrt(r()) * s * 0.75;
        oval(x + Math.cos(a) * b, y + Math.sin(a) * b, s * 0.12, s * 0.1, a, '#1c0f0a');
      }
    } else if (kind === 'rice') {
      shade(x, y, s, s * 0.78, 0, 42, 34, 84);
      c.shadowBlur = 0;
      for (let k = 0; k < 26; k++) oval(x + (r() - 0.5) * s * 1.4, y + (r() - 0.5) * s, s * 0.06, s * 0.04, r() * 3, '#ffffffaa');
    } else {
      c.translate(x, y);
      c.rotate((j - 0.5) * 0.7);
      c.fillStyle = '#d29a4e';
      c.beginPath();
      c.roundRect(-s * 0.95, -s * 0.72, s * 1.9, s * 1.44, s * 0.16);
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = '#f0c98a';
      c.lineWidth = s * 0.07;
      c.strokeRect(-s * 0.76, -s * 0.54, s * 1.52, s * 1.08);
      for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) oval(a * s * 0.3, b * s * 0.32, s * 0.045, s * 0.045, 0, '#8a5a20');
    }
    c.restore();
  };
  const bars = (x: number, y: number, w: number, h: number) => {
    c.fillStyle = '#fff';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#111';
    for (let q = x + 5; q < x + w - 5;) {
      const k = 1 + Math.floor(r() * 3);
      c.fillRect(q, y + 4, k, h - 9);
      q += k + 1 + Math.floor(r() * 3);
    }
  };
  const lines = (x: number, y: number, w: number, n: number, col: string, gap = 9) => {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) c.fillRect(x, y + i * gap, w * (i === n - 1 ? 0.55 : 0.85 + r() * 0.15), 3);
  };

  for (let i = 0; i < 12; i++) {
    const H = HUE[i],
      S = 34 + ((i * 7) % 20);
    on(`pack${i}`, [`hsl(${H} ${S}% 36%)`, '#e6dfd0', `hsl(${H} ${S}% 24%)`, `hsl(${H} ${S - 8}% 50%)`][i % 4], (w, h) => {
      const m = i % 4,
        dark = m !== 1,
        ink = dark ? '#fbf3de' : `hsl(${H} 52% 28%)`,
        deep = `hsl(${H} ${S + 6}% ${dark ? 15 : 88}%)`,
        [name, taste, kind] = PACK[i];
      if (m === 0) {
        c.fillStyle = '#eee3c9';
        c.beginPath();
        c.moveTo(0, h * 0.6);
        c.quadraticCurveTo(w / 2, h * 0.45, w, h * 0.63);
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
        c.strokeStyle = '#e8b23c';
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(0, h * 0.6);
        c.quadraticCurveTo(w / 2, h * 0.45, w, h * 0.63);
        c.stroke();
      }
      if (m === 1) {
        c.fillStyle = `hsl(${H} 48% 42%)`;
        c.fillRect(0, 0, w, h * 0.13);
        c.fillRect(0, h * 0.42, w, h * 0.115);
        c.fillStyle = `hsl(${H} 48% 30%)`;
        c.fillRect(0, h * 0.535, w, 5);
      }
      if (m === 2) {
        c.fillStyle = `hsl(${H} ${S}% 34%)`;
        for (let k = 0; k < 9; k++) {
          c.beginPath();
          c.moveTo(w / 2, h * 0.66);
          c.arc(w / 2, h * 0.66, h, k * 0.698, k * 0.698 + 0.349);
          c.fill();
        }
      }
      if (m === 3) {
        c.fillStyle = `hsl(${H} 40% 30%)`;
        c.fillRect(0, 0, w * 0.2, h);
        c.save();
        c.translate(w * 0.1, h * 0.5);
        c.rotate(-Math.PI / 2);
        t(name + '  ' + taste, 0, 0, 27, '#ffffffcc', KR, 'center', h * 0.7);
        c.restore();
      }
      const cx = m === 3 ? w * 0.6 : w / 2;
      big(name, cx, h * (m === 1 ? 0.27 : 0.235), 92, ink, deep, w * (m === 3 ? 0.7 : 0.84));
      t(taste, cx, h * (m === 1 ? 0.48 : 0.37), 30, m === 1 ? '#fff' : ink, KR, 'center', w * 0.66);
      const n = kind === 'bean' || kind === 'star' ? 34 : kind === 'leaf' || kind === 'chip' ? 11 : 17,
        z = kind === 'bean' || kind === 'star' ? 23 : kind === 'chip' ? 44 : kind === 'leaf' ? 40 : 29;
      for (let k = 0; k < n; k++) {
        const a = r() * 6.283,
          b = Math.sqrt(r());
        bite(kind, cx + Math.cos(a) * b * w * 0.3, h * 0.7 + Math.sin(a) * b * h * 0.105, z, H);
      }
      c.save();
      c.translate(w * (m === 3 ? 0.86 : 0.82), h * 0.51);
      c.rotate(-0.2);
      oval(0, 0, 37, 37, 0, i % 3 ? '#d8452c' : '#e8b23c');
      t(i % 3 ? '더' : '새', 0, -11, 22, i % 3 ? '#fff' : '#3a2410');
      t(i % 3 ? '바삭' : '맛', 0, 13, 22, i % 3 ? '#fff' : '#3a2410');
      c.restore();
      t(`${50 + i * 5} g`, m === 3 ? w * 0.27 : 22, h * 0.875, 20, m === 0 ? '#5a4632' : ink, KR, 'left');
      t(`${260 + i * 14} kcal`, w - 18, h * 0.875, 17, m === 0 ? '#5a4632' : ink, KR, 'right');
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#0005');
      g.addColorStop(0.16, '#fff2');
      g.addColorStop(0.5, '#0000');
      g.addColorStop(0.8, '#fff1');
      g.addColorStop(1, '#0005');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const y of [0, h - 25]) {
        c.fillStyle = dark ? '#ffffff2e' : '#00000018';
        c.fillRect(0, y, w, 25);
        c.fillStyle = '#0000001e';
        for (let k = 0; k < 7; k++) c.fillRect(0, y + 2 + k * 3.6, w, 1.5);
      } // 눌러 붙인 자리
    });
    const [bn, bt, bk] = BOX[i % 4],
      light = i % 3 === 1;
    on(`box${i}`, light ? '#ddd3bf' : `hsl(${H + 14} ${30 + (i % 5) * 6}% ${30 + (i % 4) * 9}%)`, (w, h) => {
      const ink = light ? '#5a3018' : '#fff8e6',
        deep = `hsl(${H + 14} 50% ${light ? 90 : 18}%)`;
      c.fillStyle = `hsl(${H + 14} 50% 26%)`;
      c.fillRect(0, h * 0.78, w, h * 0.22);
      c.fillStyle = '#e8b23c';
      c.fillRect(0, h * 0.78 - 6, w, 6);
      c.fillStyle = `hsl(${H + 14} 50% 26%)`;
      c.fillRect(0, 0, w * 0.12, h);
      big(bn, w * 0.56, h * 0.2, 74, ink, deep, w * 0.78);
      t(bt, w * 0.56, h * 0.36, 26, ink, KR, 'center', w * 0.7);
      const small = bk === 'bean';
      for (let k = 0; k < (small ? 26 : 4); k++)
        bite(
          bk,
          w * (small ? 0.3 + r() * 0.54 : 0.27 + k * 0.2),
          h * (small ? 0.54 + r() * 0.17 : 0.62 - (k % 2) * 0.05),
          small ? 20 : 48,
          30,
        );
      t(`${4 + (i % 5) * 2}개입 · ${72 + i * 6} g`, w * 0.56, h * 0.89, 25, '#fff3d8');
    });
    const [cn, hot, ch] = CUP[i % 6],
      d = i % 3 === 2;
    on(`cup${i}`, d ? `hsl(${H} 46% 32%)` : '#e9e2d2', (w, h) => {
      c.fillStyle = `hsl(${H} 52% ${d ? 22 : 38}%)`;
      c.fillRect(0, 0, w, h * 0.16);
      c.fillRect(0, h * 0.88, w, h * 0.12);
      c.fillStyle = '#e8b23c';
      c.fillRect(0, h * 0.16, w, 4);
      c.fillRect(0, h * 0.88 - 4, w, 4);
      for (const x of [0, w / 2]) {
        // 앞뒤로 같은 그림, 사이에 작은 글
        const m = x + 170,
          by = h * 0.68;
        oval(m, by + 6, 72, 34, 0, '#0003');
        oval(m, by, 70, 32, 0, d ? '#f3ead6' : `hsl(${H} 46% 34%)`);
        oval(m, by - 4, 61, 25, 0, `hsl(${ch} ${i % 6 === 1 ? 40 : 72}% ${i % 6 === 5 ? 16 : i % 6 === 1 || i % 6 === 4 ? 66 : 42}%)`);
        c.lineWidth = 4;
        for (let k = 0; k < 24; k++) {
          c.strokeStyle = k % 2 ? '#f6dc94' : '#e2b85c';
          const a = r() * 6.3,
            q = r() * 0.6;
          c.beginPath();
          c.ellipse(m + Math.cos(a) * 50 * q, by - 4 + Math.sin(a) * 18 * q, 20, 6, r() * 3, 0, 4.4);
          c.stroke();
        }
        for (let k = 0; k < 9; k++) {
          c.fillStyle = k % 3 ? '#5c9a3c' : '#d8452c';
          c.fillRect(m - 36 + r() * 70, by - 16 + r() * 20, 7, 4);
        }
        big(cn, m, h * 0.36, 56, d ? '#ffe9b0' : '#33211a', d ? '#2a0c06' : '#fffaf0', 196);
        t(hot, m - 104, h * 0.62, 17, d ? '#ffe9b0' : `hsl(${H} 60% 30%)`);
        t('4분', m + 100, h * 0.62, 20, d ? '#ffe9b0' : `hsl(${H} 60% 30%)`);
        lines(x + 318, h * 0.27, 40, 12, d ? '#ffffff66' : '#33211a66', 10);
      }
    });
    const [dn, dt] = CAN[i % 6],
      tall = i % 3 > 0,
      [dh, sat, L] = DRINK[i];
    on(`can${i}`, `hsl(${dh} ${sat}% ${L}%)`, (w, h) => {
      const g0 = c.createLinearGradient(0, 0, 0, h);
      g0.addColorStop(0, '#fff2');
      g0.addColorStop(0.3, '#fff0');
      g0.addColorStop(1, '#0003');
      c.fillStyle = g0;
      c.fillRect(0, 0, w, h);
      const y0 = tall ? h * 0.34 : 0,
        y1 = tall ? h * 0.68 : h;
      if (tall) {
        c.fillStyle = '#f6f2e6';
        c.fillRect(0, y0, w, y1 - y0);
        c.fillStyle = `hsl(${dh} 60% 28%)`;
        c.fillRect(0, y0, w, 7);
        c.fillRect(0, y1 - 22, w, 22);
      } else {
        c.fillStyle = '#ffffffd8';
        c.beginPath();
        c.moveTo(0, h * 0.3);
        for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.27 + Math.sin((x / w) * 12.566) * 14);
        for (let x = w; x >= 0; x -= 8) c.lineTo(x, h * 0.7 + Math.sin((x / w) * 12.566 + 1) * 14);
        c.fill();
      }
      const ym = (y0 + y1) / 2,
        ink = `hsl(${dh} 62% 25%)`;
      for (const x of [w * 0.25, w * 0.75]) {
        big(dn, x, ym - (tall ? 18 : 22), tall ? 62 : 74, ink, '#ffffff', 176);
        t(dt, x, ym + (tall ? 27 : 34), 20, ink, KR, 'center', 170);
        for (let k = 0; k < 3; k++) oval(x + 78 - k * 3, ym - 52 + k * 15, 9 - k * 2, 12 - k * 2, 0.4, `hsl(${dh} 70% ${46 + k * 9}%)`);
      }
      bars(w * 0.46, ym - 30, 40, 46);
      lines(w * 0.955, ym - 34, 20, 7, `hsl(${dh} 40% 40%)`, 9);
      t(`${tall ? 500 : 250} ml`, w * 0.25, tall ? y1 - 11 : h * 0.86, 17, '#fff');
      t(`${tall ? 500 : 250} ml`, w * 0.75, tall ? y1 - 11 : h * 0.86, 17, '#fff');
    });
    on(`tag${i}`, '#fbf8ee', (w, h) => {
      const nm = [
          '낱개 값',
          '오늘 값',
          '정상가',
          '낱개 값',
          '새 상품',
          '정상가',
          '오늘 특가',
          '낱개 값',
          '정상가',
          '묶음 값',
          '오늘 값',
          '정상가',
        ][i],
        hot2 = i === 4 || i === 6;
      if (hot2) {
        c.fillStyle = '#d8452c';
        c.fillRect(0, 0, w, 44);
      }
      t(nm, 12, hot2 ? 23 : 28, 28, hot2 ? '#fff' : '#333', KR, 'left', 158);
      t(
        ['1,500', '1,700', '2,200', '1,300', '1,900', '1,800', '1,000', '2,000', '3,500', '2,500', '1,600', '2,400'][i],
        w - 34,
        88,
        62,
        hot2 ? '#c2331c' : '#16181c',
        KR,
        'right',
        205,
      );
      t('원', w - 8, 98, 24, '#333', KR, 'right');
      c.save();
      c.translate(178, 12);
      c.scale(0.7, 0.5);
      bars(0, 0, 92, 56);
      c.restore();
      c.strokeStyle = '#0003';
      c.lineWidth = 3;
      c.strokeRect(1, 1, w - 2, h - 2);
    });
  }
  // 컵 뚜껑: 종이에 물 붓는 자리와 순서
  for (let i = 0; i < 4; i++)
    on(`lid${i}`, '#efe8d8', (w) => {
      const H = [8, 150, 34, 212][i];
      oval(w / 2, w / 2, w / 2, w / 2, 0, `hsl(${H} 48% 40%)`);
      oval(w / 2, w / 2, w * 0.42, w * 0.42, 0, '#f3ecdc');
      c.setLineDash([7, 6]);
      c.lineWidth = 3;
      c.strokeStyle = '#888';
      c.beginPath();
      c.arc(w / 2, w / 2, w * 0.36, -2.3, -0.85);
      c.stroke();
      c.setLineDash([]);
      t('여기까지 열기', w / 2, w * 0.24, 17, '#666');
      t(['얼큰', '맑은', '해물', '구수한'][i], w / 2, w * 0.45, 46, `hsl(${H} 60% 30%)`, FAT);
      t('물 붓고 4분', w / 2, w * 0.64, 23, '#444');
      t('뜨거움 주의', w / 2, w * 0.77, 18, '#c2331c');
    });
  on('screen', '#0f4a55', (w, h) => {
    c.fillStyle = '#e9f1ef';
    c.fillRect(0, 0, w, 74);
    t('물결편의점', 24, 40, 46, '#0d4d57', FAT, 'left');
    t('어서 오세요', w / 2, 150, 72, '#fff', FAT);
    t('한강 라면은 조리기에서', w / 2, 222, 31, '#bfe3de');
    c.fillStyle = '#e8b23c';
    c.beginPath();
    c.roundRect(w / 2 - 190, 268, 380, 66, 14);
    c.fill();
    t('봉투 필요하세요?', w / 2, 303, 34, '#3a2410');
  });
  on('pos', '#dfe8ee', () => {});
  on('pad', '#1c1f23', (w) => {
    c.fillStyle = '#9fc4b0';
    c.fillRect(20, 18, w - 40, 92);
    t('카드를', w / 2, 46, 27, '#12301f');
    t('넣어 주세요', w / 2, 82, 27, '#12301f');
    for (let k = 0; k < 12; k++) {
      const x = 28 + (k % 3) * 58,
        y = 130 + Math.floor(k / 3) * 46;
      c.fillStyle = k === 9 ? '#c2331c' : k === 11 ? '#2f9a55' : '#4a4f56';
      c.beginPath();
      c.roundRect(x, y, 48, 36, 7);
      c.fill();
      t('123456789×0○'[k], x + 24, y + 19, 23, '#fff');
    }
  });
  on('potato', '#7a2f1c', (w, h) => {
    c.fillStyle = '#f0d9a0';
    c.fillRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#7a2f1c';
    c.fillRect(14, 14, w - 28, h - 28);
    t('군고구마', w / 2, 78, 84, '#ffe2a0', FAT);
    t('2개 4,000원', w / 2, 160, 46, '#fff4dc');
  });
  on('coffee', '#101820', (w) => {
    t('버튼을 눌러 주세요', w / 2, 34, 29, '#dfe8ee');
    (
      [
        ['진하게', '#7a4a2a'],
        ['연하게', '#b07a44'],
        ['우유 커피', '#d8b48a'],
        ['뜨거운 물', '#7aa8c8'],
      ] as const
    ).forEach(([a, b], k) => {
      const x = 22 + (k % 2) * 162,
        y = 66 + (k >> 1) * 134;
      c.fillStyle = b;
      c.beginPath();
      c.roundRect(x, y, 152, 120, 16);
      c.fill();
      t(a, x + 76, y + 62, 30, k === 2 ? '#33211a' : '#fff', KR, 'center', 136);
    });
  });
  on('coffeeSay', '#f3ecdc', (w, h) => {
    t('갓 내린 커피', w / 2, 66, 60, '#4a2c1a', FAT);
    t('작은 컵 1,500원', w / 2, 138, 36, '#7a4a2a');
    t('큰 컵 2,000원', w / 2, 188, 36, '#7a4a2a');
    c.fillStyle = '#0f6f78';
    c.fillRect(0, h - 28, w, 28);
  });
  (['박하', '자몽', '포도', '레몬'] as const).forEach((n, k) =>
    on(`gum${k}`, ['#2f8a7a', '#d8603c', '#6a4a94', '#d8b02a'][k], (w, h) => {
      t(n, w / 2, h * 0.42, 50, '#fff', FAT, 'center', w - 20);
      t('껌 · 사탕', w / 2, h * 0.8, 20, '#ffffffcc');
    }),
  );
  on('open', '#ffffff', (w, h) => {
    c.fillStyle = '#0f6f78';
    c.fillRect(0, 0, w, h);
    t('시원한 음료 2개 사면 1개 더', w / 2, h * 0.36, 45, '#fff', FAT, 'center', w - 40);
    t('문은 꼭 닫아 주세요', w / 2, h * 0.75, 31, '#bfe3de');
  });
  on('bell', '#fbf8ee', (w, h) => {
    t('자리에 없으면', w / 2, h * 0.32, 36, '#333');
    t('종을 눌러 주세요', w / 2, h * 0.7, 36, '#0f6f78');
  });
  on('bread', '#e8b23c', (w, h) => {
    t('봉지 과자', w / 2, h * 0.35, 58, '#7a2616', FAT);
    t('2개 3,000원', w / 2, h * 0.76, 42, '#3a2410');
  });
  on('micro', '#17191c', (w) => {
    c.fillStyle = '#0a1a10';
    c.fillRect(24, 20, w - 48, 58);
    t('12:04', w / 2, 50, 44, '#6affa0');
    ['데우기', '컵밥', '만두', '도시락', '시작'].forEach((q, k) => {
      c.fillStyle = k === 4 ? '#2f9a55' : '#3a3e44';
      c.beginPath();
      c.roundRect(24, 94 + k * 48, w - 48, 40, 7);
      c.fill();
      t(q, w / 2, 115 + k * 48, 24, '#fff');
    });
  });
  on('exit', '#17803f', (w, h) => {
    t('나가는 문', w / 2 + 30, h / 2 + 4, 76, '#fff', FAT);
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(24, h / 2);
    c.lineTo(74, h / 2 - 36);
    c.lineTo(74, h / 2 - 13);
    c.lineTo(108, h / 2 - 13);
    c.lineTo(108, h / 2 + 13);
    c.lineTo(74, h / 2 + 13);
    c.lineTo(74, h / 2 + 36);
    c.fill();
  });
  on('news', '#e6e3da', (w) => {
    t('강변 소식', w / 2, 30, 38, '#1c1c1c', FAT);
    c.fillStyle = '#1c1c1c';
    c.fillRect(12, 54, w - 24, 3);
    c.fillStyle = '#8a9298';
    c.fillRect(14, 68, w - 28, 92);
    c.fillStyle = '#4a5258';
    c.fillRect(14, 122, w - 28, 38);
    for (const x of [14, 110]) lines(x, 172, 84, 16, '#5558', 10);
  });
  on('name', '#fbf8ee', (w, h) => {
    c.fillStyle = '#0f6f78';
    c.fillRect(0, 0, 12, h);
    t('직원 물결', w / 2 + 5, h / 2 + 2, 33, '#22383c');
  });
  on('staff', '#0f6f78', (w, h) => {
    t('직원만 들어갑니다', w / 2, h / 2 + 3, 46, '#fff');
  });
  return cv;
}
export function goodsTexture(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  x.generateMipmaps = true;
  x.minFilter = THREE.LinearMipmapLinearFilter;
  return x;
}
