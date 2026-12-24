/** 먼 나무의 실루엣. 가지를 재귀로 그려 만든 그림 여덟 장을 한 텍스처에 담는다. 빨강=덮인 정도, 초록=밝기 */
import * as THREE from 'three';
import { rng } from '../core/rng';

export const TREE_KINDS = 8;
export function treeTexture(): THREE.Texture {
  const S = 512,
    cv = document.createElement('canvas');
  cv.width = S * 4;
  cv.height = S * 2;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, cv.width, cv.height);
  c.lineCap = 'round';
  for (let k = 0; k < TREE_KINDS; k++) {
    const r = rng(900 + k * 13),
      leafy = k >= 5 ? 0.35 + (k - 5) * 0.3 : 0.06,
      ox = (k % 4) * S,
      oy = (k >> 2) * S,
      wide = 0.75 + r() * 0.35;
    c.save();
    c.beginPath();
    c.rect(ox + 2, oy + 2, S - 4, S - 4);
    c.clip();
    const leaves: number[][] = [];
    const grow = (x: number, y: number, a: number, len: number, w: number, n: number) => {
      const b = a + (r() - 0.5) * 0.25,
        mx = x + Math.cos(a) * len * 0.5,
        my = y + Math.sin(a) * len * 0.5,
        ex = mx + Math.cos(b) * len * 0.5,
        ey = my + Math.sin(b) * len * 0.5;
      c.strokeStyle = `rgba(255,${90 + n * 12},0,${Math.min(1, w / 0.9)})`;
      c.lineWidth = Math.max(w, 0.9);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(mx, my, ex, ey);
      c.stroke();
      if (n < 3) leaves.push([ex, ey]);
      if (n === 0) return;
      const m = n > 5 ? 3 : r() < 0.55 ? 3 : 2;
      for (let i = 0; i < m; i++) {
        const t = i === 0 ? 1 : 0.55 + r() * 0.4,
          s = (i % 2 ? 1 : -1) * (0.28 + r() * 0.42) * wide;
        let q = b + (i === 0 ? s * 0.35 : s);
        q += (-Math.PI / 2 - q) * 0.07;
        grow(x + (ex - x) * t, y + (ey - y) * t, q, len * (0.72 + r() * 0.16), w * (i === 0 ? 0.74 : 0.56), n - 1);
      }
    };
    grow(ox + S / 2, oy + S - 1, -Math.PI / 2 + (r() - 0.5) * 0.08, 92 + r() * 16, 13, 8);
    for (const [x, y] of leaves)
      if (r() < leafy) {
        c.fillStyle = `rgba(255,${120 + r() * 120},0,${0.55 + r() * 0.45})`;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.ellipse(x + (r() - 0.5) * 12, y + (r() - 0.5) * 12, 1.5 + r() * 2.4, 1 + r() * 1.4, r() * 3, 0, 6.3);
          c.fill();
        }
      }
    c.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
