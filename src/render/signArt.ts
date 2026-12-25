/** 간판, 안내문, 상품 포장. 모두 코드로 그리며 상호와 상품은 지어낸 것이다. */
import * as THREE from 'three';
import { fonts as files } from '../core/assets';
import { rng } from '../core/rng';
import { GOODS } from '../world/goodsMap';
import { ATLAS, ATLAS_H, DIRS, SIGNS } from '../world/signs';
import { goodsCanvas, goodsTexture } from './goodsArt';

const KR = "'SignKR','SignLatin',sans-serif",
  FAT = "'SignFat','SignFatLatin','SignKR',sans-serif";
async function fonts() {
  await Promise.all(
    (
      [
        ['SignKR', 'noto-kr-700'],
        ['SignLatin', 'noto-latin-700'],
        ['SignFat', 'blackhan-kr'],
        ['SignFatLatin', 'blackhan-latin'],
      ] as const
    ).map(async ([n, f]) => {
      const x = new FontFace(n, await files.get(f)!, { weight: '100 900' });
      await x.load();
      document.fonts.add(x);
    }),
  );
}
export async function signTexture(): Promise<{ signs: THREE.CanvasTexture; goods: THREE.CanvasTexture }> {
  await fonts();
  const cv = document.createElement('canvas');
  cv.width = ATLAS;
  cv.height = ATLAS_H;
  const c = cv.getContext('2d')!,
    r = rng(321);
  c.fillStyle = '#888';
  c.fillRect(0, 0, ATLAS, ATLAS_H);
  c.textBaseline = 'middle';
  /** 이름 붙은 자리 안에서만 그린다. 좌표는 왼쪽 위가 0,0 */
  const on = (name: string, bg: string, f: (w: number, h: number) => void) => {
    const [x, y, w, h] = SIGNS[name];
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    f(w, h);
    c.restore();
  };
  const t = (s: string, x: number, y: number, size: number, col: string, font = KR, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = `700 ${size}px ${font}`;
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(s, x, y, max);
  };
  const wave = (x: number, y: number, w: number, amp: number, lw: number, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      c.lineTo(x + w * u, y + Math.sin(u * Math.PI * 4) * amp);
    }
    c.stroke();
  };

  on('store', '#e9f1ef', (w, h) => {
    c.fillStyle = '#0f6f78';
    c.fillRect(0, h - 26, w, 26);
    c.fillStyle = '#0f6f78';
    c.beginPath();
    c.arc(110, 74, 58, 0, 7);
    c.fill();
    wave(70, 62, 80, 9, 9, '#fff');
    wave(70, 88, 80, 9, 9, '#9fdcd6');
    t('물결편의점', 205, 78, 118, '#0d4d57', FAT);
    t('뚝섬한강공원점', 860, 56, 44, '#3c6469');
    t('라면 · 커피 · 돗자리', 860, 106, 40, '#c2603a');
  });
  on('chicken', '#d9a43a', (w, h) => {
    t('2층 강변식당', 36, h * 0.42, 76, '#3a2418', FAT);
    t('치킨 · 떡볶이 · 음료', 38, h * 0.8, 36, '#5a3a20');
    c.fillStyle = '#3a2418';
    c.fillRect(w - 22, 0, 22, h);
  });
  on('poster2f', '#2a1c1a', (w, h) => {
    const g = c.createRadialGradient(w / 2, h * 0.62, 20, w / 2, h * 0.62, 260);
    g.addColorStop(0, '#f0a24a');
    g.addColorStop(0.55, '#a8431f');
    g.addColorStop(1, '#2a1c1a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e9e2d2';
    c.beginPath();
    c.ellipse(w / 2, h * 0.68, 170, 74, 0, 0, 7);
    c.fill();
    c.fillStyle = '#c4541f';
    c.beginPath();
    c.ellipse(w / 2, h * 0.665, 146, 56, 0, 0, 7);
    c.fill();
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = i % 2 ? '#f2cf7a' : '#e3b45c';
      c.lineWidth = 6;
      const a = r() * 7,
        q = r() * 0.8;
      c.beginPath();
      c.ellipse(w / 2 + Math.cos(a) * 90 * q, h * 0.66 + Math.sin(a) * 34 * q, 34, 12, r() * 3, 0, 4);
      c.stroke();
    }
    for (let i = 0; i < 26; i++) {
      c.fillStyle = '#4f8a3a';
      c.fillRect(w / 2 - 110 + r() * 220, h * 0.62 + r() * 50, 12, 6);
    }
    t('강바람 부는 날엔', w / 2, 82, 42, '#f3e3c8', KR, 'center');
    t('한강 라면', w / 2, 165, 104, '#ffd27a', FAT, 'center');
    t('즉석에서 끓여 드세요', w / 2, h - 60, 34, '#f3e3c8', KR, 'center');
  });
  on('park', '#23493f', (w, h) => {
    t('뚝섬한강공원', 36, 58, 62, '#f2f2ea');
    t('Ttukseom Hangang Park', 38, 108, 26, '#c5d6cc');
    c.fillStyle = '#dfe6d8';
    c.fillRect(30, 140, w - 60, h - 205);
    c.fillStyle = '#8fb4cf';
    c.beginPath();
    c.moveTo(30, 330);
    c.quadraticCurveTo(w / 2, 280, w - 30, 340);
    c.lineTo(w - 30, h - 65);
    c.lineTo(30, h - 65);
    c.fill();
    c.strokeStyle = '#6a6f72';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(430, 140);
    c.lineTo(400, h - 65);
    c.stroke();
    c.strokeStyle = '#7a8a2e';
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = '#c98a5a';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(30, 306);
    c.quadraticCurveTo(w / 2, 258, w - 30, 316);
    c.stroke();
    t('청담대교', 440, 380, 24, '#26343c');
    t('한강', 150, 385, 30, '#2c5a7a');
    t('자양역 (7호선)', 448, 164, 22, '#26343c');
    for (const [x, y, s] of [
      [260, 246, '매점'],
      [330, 222, '화장실'],
      [560, 250, '자전거 대여소'],
      [120, 230, '주차장'],
    ] as const) {
      c.fillStyle = '#c2513a';
      c.beginPath();
      c.arc(x, y, 8, 0, 7);
      c.fill();
      t(s, x + 14, y, 21, '#2a3330');
    }
    c.fillStyle = '#d33';
    c.beginPath();
    c.arc(520, 285, 11, 0, 7);
    c.fill();
    t('현 위치', 538, 290, 22, '#a11');
    t('쓰레기는 되가져가 주세요', 36, h - 32, 26, '#dfe8df');
  });
  on('menu', '#24302c', (w, h) => {
    t('오늘의 메뉴', w / 2, 46, 48, '#ffe2a0', FAT, 'center');
    wave(60, 84, w - 120, 4, 4, '#cfa860');
    [
      ['한강 라면', '4,000'],
      ['어묵 국물', '3,000'],
      ['군고구마', '4,000'],
      ['따뜻한 커피', '2,500'],
      ['유자차', '3,000'],
      ['돗자리', '5,000'],
    ].forEach(([a, b], i) => {
      t(a, 26, 130 + i * 56, 32, '#f1efe6');
      t(b, w - 26, 130 + i * 56, 32, '#ffd98c', KR, 'right');
    });
    t('라면은 조리기에서', w / 2, h - 42, 25, '#b9cbbf', KR, 'center');
  });
  on('bike', '#f4f6f4', (w, h) => {
    c.fillStyle = '#2f9a55';
    c.fillRect(0, 0, w, 120);
    t('따릉이', w / 2, 62, 72, '#fff', FAT, 'center');
    t('대여소', w / 2, 168, 52, '#23563a', KR, 'center');
    t('뚝섬한강공원', w / 2, 226, 32, '#444', KR, 'center');
    c.strokeStyle = '#2f9a55';
    c.lineWidth = 8;
    for (const x of [88, 212]) {
      c.beginPath();
      c.arc(x, 350, 44, 0, 7);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(88, 350);
    c.lineTo(128, 288);
    c.lineTo(196, 288);
    c.lineTo(150, 350);
    c.lineTo(88, 350);
    c.moveTo(150, 350);
    c.lineTo(122, 274);
    c.moveTo(212, 350);
    c.lineTo(190, 266);
    c.lineTo(214, 262);
    c.stroke();
    t('앱으로 대여하고', w / 2, 440, 26, '#444', KR, 'center');
    t('빈 거치대에 반납', w / 2, 476, 26, '#444', KR, 'center');
  });
  on('ramen', '#b8331f', (w, h) => {
    t('한강 라면 조리기', w / 2, h / 2 - 10, 72, '#fff4dc', FAT, 'center');
    t('물과 열은 자동, 약 4분', w / 2, h - 22, 24, '#ffd9a8', KR, 'center');
  });
  on('panel', '#1b1e22', (w, h) => {
    t('1 용기 올리기', 12, 24, 20, '#dfe6ea');
    t('2 바코드 찍기', 12, 52, 20, '#dfe6ea');
    t('3 시작 누르기', 12, 80, 20, '#dfe6ea');
    c.fillStyle = '#2f9a55';
    c.beginPath();
    c.arc(w - 46, 52, 30, 0, 7);
    c.fill();
    t('시작', w - 46, 53, 22, '#fff', KR, 'center');
    c.fillStyle = '#08090a';
    c.fillRect(12, 106, w - 24, 60);
    t('03:42', w / 2, 137, 50, '#ff5a3a', KR, 'center');
  });
  on('life', '#f3f3ee', (w, h) => {
    c.fillStyle = '#c8321e';
    c.fillRect(0, 0, w, 44);
    t('구명환', w / 2, 24, 34, '#fff', KR, 'center');
    t('위급할 때만', w / 2, 76, 28, '#222', KR, 'center');
    t('사용하세요', w / 2, 114, 28, '#222', KR, 'center');
  });
  on('cctv', '#e8c53a', (w, h) => {
    t('CCTV', w / 2, 46, 52, '#1c1c1c', KR, 'center');
    t('촬영 중', w / 2, 96, 38, '#1c1c1c', KR, 'center');
    t('24시간 안전 관리', w / 2, 142, 24, '#1c1c1c', KR, 'center');
  });
  on('mat', '#2f6f7a', (w, h) => {
    t('돗자리', w / 2, 44, 46, '#fff', FAT, 'center');
    t('5,000원', w / 2, 96, 34, '#ffe08a', KR, 'center');
  });
  /** 수거함 그림 네 가지. 가로 72, 세로 70 안에 흰 선으로 그린다 */
  const BINS: [string, string, () => void][] = [
    [
      '일반쓰레기',
      '#5a5d61',
      () => {
        c.moveTo(-9, -20);
        c.lineTo(-15, -31);
        c.lineTo(15, -31);
        c.lineTo(9, -20);
        c.closePath();
        c.moveTo(-9, -20);
        c.bezierCurveTo(-40, 0, -32, 33, 0, 33);
        c.bezierCurveTo(32, 33, 40, 0, 9, -20);
      },
    ], // 묶은 봉투
    [
      '캔 · 병',
      '#2f62a0',
      () => {
        c.roundRect(-31, -13, 26, 45, 5);
        c.moveTo(-31, -4);
        c.lineTo(-5, -4);
        c.moveTo(12, -31);
        c.lineTo(24, -31);
        c.moveTo(13, -31);
        c.lineTo(13, -15);
        c.quadraticCurveTo(6, -8, 6, 2);
        c.lineTo(6, 32);
        c.lineTo(30, 32);
        c.lineTo(30, 2);
        c.quadraticCurveTo(30, -8, 23, -15);
        c.lineTo(23, -31);
      },
    ],
    [
      '플라스틱',
      '#c98a22',
      () => {
        c.roundRect(-7, -33, 14, 8, 2);
        c.moveTo(-6, -25);
        c.quadraticCurveTo(-17, -17, -17, -6);
        c.lineTo(-13, 4);
        c.lineTo(-17, 14);
        c.lineTo(-17, 32);
        c.lineTo(17, 32);
        c.lineTo(17, 14);
        c.lineTo(13, 4);
        c.lineTo(17, -6);
        c.quadraticCurveTo(17, -17, 6, -25);
        c.moveTo(-13, 4);
        c.lineTo(13, 4);
      },
    ],
    [
      '종이',
      '#2f8a52',
      () => {
        c.moveTo(-20, -31);
        c.lineTo(8, -31);
        c.lineTo(22, -17);
        c.lineTo(22, 32);
        c.lineTo(-20, 32);
        c.closePath();
        c.moveTo(8, -31);
        c.lineTo(8, -17);
        c.lineTo(22, -17);
        for (const y of [-2, 9, 20]) {
          c.moveTo(-10, y);
          c.lineTo(12, y);
        }
      },
    ],
  ];
  BINS.forEach(([s, col, draw], i) =>
    on(`bin${i}`, col, (w) => {
      c.save();
      c.translate(w / 2, 54);
      c.strokeStyle = '#fff';
      c.lineWidth = 5;
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      draw();
      c.stroke();
      c.restore();
      t(s, w / 2, 122, 28, '#fff', KR, 'center', w - 12);
    }),
  );
  on('headDrink', '#1f5f8a', (w, h) => t('시원한 음료', w / 2, h / 2 + 2, 42, '#fff', KR, 'center'));
  on('headRamen', '#c23c20', (w, h) => t('라면 한 그릇', w / 2, h / 2 + 2, 42, '#ffe6b0', KR, 'center'));
  on('headSnack', '#d8962a', (w, h) => t('과자 · 간식', w / 2, h / 2 + 2, 42, '#3a2410', KR, 'center'));
  (
    [
      ['#e8604a', '#fff3d8', ['1 + 1', '컵라면', '골라 담기']],
      ['#3b8fb0', '#ffffff', ['따뜻한', '캔커피', '1,500원']],
      ['#f1c84a', '#4a2c14', ['겨울 간식', '군고구마', '맛있게 구워요']],
      ['#3f7a5a', '#f6f2dc', ['돗자리', '담요', '빌려 드려요']],
    ] as const
  ).forEach(([bg, fg, l], i) =>
    on(`p${i}`, bg, (w, h) => {
      t(l[0], w / 2, 48, 38, fg, KR, 'center');
      t(l[1], w / 2, 108, 60, fg, FAT, 'center', w - 16);
      c.fillStyle = fg;
      c.globalAlpha = 0.9;
      c.beginPath();
      c.arc(w / 2, 200, 48, 0, 7);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = bg;
      c.beginPath();
      c.arc(w / 2, 200, 30, 0.2, 3.4);
      c.fill();
      t(l[2], w / 2, h - 28, 26, fg, KR, 'center');
    }),
  );
  // 유리에 붙인 포스터의 뒷면: 종이 너머로 좌우가 뒤집힌 그림이 옅게 비친다
  for (const n of ['p0', 'p2']) {
    const [x, y, pw, ph] = SIGNS[n];
    on(`${n}b`, '#a8a193', (w, h) => {
      c.translate(w, 0);
      c.scale(-1, 1);
      c.globalAlpha = 0.25;
      c.drawImage(cv, x, y, pw, ph, 0, 0, w, h);
    });
  }
  // 아이스크림 냉동고
  on('iceHead', '#2f7fb0', (w, h) => t('아이스크림', w / 2, h / 2 + 4, 62, '#fff', FAT, 'center'));
  on('ice', '#e9f4f6', () => {
    c.scale(0.582, 0.574);
    t('겨울에도', 110, 40, 36, '#2f7fb0', KR, 'center');
    t('맛있어요', 110, 88, 50, '#d2553c', FAT, 'center');
    for (const [x, a, b] of [
      [74, '#e98a9a', '#b98a5c'],
      [146, '#8a5a3c', '#d9b98a'],
    ] as const) {
      c.fillStyle = b;
      c.beginPath();
      c.roundRect(x - 7, 236, 14, 46, 6);
      c.fill();
      c.fillStyle = a;
      c.beginPath();
      c.roundRect(x - 28, 124, 56, 120, [28, 28, 8, 8]);
      c.fill();
      c.fillStyle = '#ffffff55';
      c.fillRect(x - 16, 150, 7, 70);
    }
  });
  on('wood', '#6d4d36', (w, h) => {
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(30,15,5,${r() * 0.25})`;
      c.fillRect(0, r() * h, w, 1 + r() * 3);
    }
  });
  on('notice', '#f5f4ee', (w, h) => {
    c.fillStyle = '#2b4f7a';
    c.fillRect(0, 0, w, 42);
    t('이용 안내', w / 2, 22, 28, '#fff', KR, 'center');
    ['자전거는 천천히', '음주 후 물가 출입 금지', '반려견 목줄 필수', '야영 · 취사 금지'].forEach((s, i) =>
      t(`· ${s}`, 16, 70 + i * 36, 24, '#2a2a2a'),
    );
  });
  on('rail', '#efefe9', (w, h) => {
    t('난간에 기대지 마세요', w / 2, 40, 38, '#b3261a', KR, 'center');
    t('수심이 깊어 위험합니다', w / 2, 88, 30, '#333', KR, 'center');
  });
  on('ramenGuide', '#f6f3ea', (w, h) => {
    c.fillStyle = '#b8331f';
    c.fillRect(0, 0, w, 40);
    t('라면 끓이는 순서', w / 2, 21, 27, '#fff', KR, 'center');
    ['1 용기에 면과 수프 넣기', '2 조리기에 올리고 시작', '3 약 4분 뒤 조심히 꺼내기'].forEach((q, i) =>
      t(q, 14, 66 + i * 38, 25, '#2a2522'),
    );
  });
  on('hot', '#f0c22e', (w, h) => {
    c.fillStyle = '#1a1a1a';
    c.beginPath();
    c.moveTo(w / 2, 12);
    c.lineTo(w - 14, 82);
    c.lineTo(14, 82);
    c.fill();
    t('!', w / 2, 58, 46, '#f0c22e', KR, 'center');
    t('뜨거움', w / 2, h - 16, 24, '#1a1a1a', KR, 'center');
  });
  on('door', '#0f6f78', (w, h) => {
    t('자동문', w / 2, 40, 44, '#fff', KR, 'center');
    t('24시간 영업', w / 2, 88, 32, '#d9f2ee', KR, 'center');
  });
  // 상품 포장은 크게 그린 그림(goodsArt.ts)을 줄여 쓴다. 가까이 갔을 때와 멀리서 본 색과 무늬가 같다
  const goods = goodsCanvas();
  c.imageSmoothingQuality = 'high';
  for (const k of ['pack', 'cup', 'can', 'box'])
    for (let i = 0; i < 12; i++) {
      const a = GOODS[k + i],
        b = SIGNS[k + i];
      c.drawImage(goods, a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3]);
    }
  // 먹거리 자리
  const fishMark = (x: number, y: number, k: number, col: string) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(0, 0, 46, 27, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(38, 0);
    c.lineTo(74, -26);
    c.quadraticCurveTo(64, 0, 74, 26);
    c.fill();
    c.strokeStyle = '#7a4312';
    c.lineWidth = 3;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.arc(-6 + i * 15, -10 + j * 10, 7, -1.4, 1.4);
        c.stroke();
      }
    c.fillStyle = '#3a1e08';
    c.beginPath();
    c.arc(-28, -6, 4.5, 0, 7);
    c.fill();
    c.restore();
  };
  on('truck', '#8a2a18', (w, h) => {
    c.fillStyle = '#f2dfb0';
    c.fillRect(10, 10, w - 20, 5);
    c.fillRect(10, h - 15, w - 20, 5);
    fishMark(118, h / 2, 1.05, '#e8a94e');
    t('강바람 붕어빵', w / 2 + 40, h / 2 + 4, 118, '#ffe7b4', FAT, 'center');
    fishMark(w - 60, h / 2, 0.62, '#e8a94e');
  });
  on('truckBelly', '#ead9ae', (w, h) => {
    t('팥 · 슈크림 · 고구마', 40, h / 2 + 2, 66, '#7a2616', FAT);
    c.fillStyle = '#7a2616';
    c.fillRect(720, 24, 4, h - 48);
    t('어묵 국물 한 컵 드려요', 756, h / 2 + 2, 38, '#5a3a20');
  });
  on('truckMenu', '#2a1d17', (w, h) => {
    t('차림표', w / 2, 44, 50, '#ffd98c', FAT, 'center');
    wave(50, 82, w - 100, 4, 4, '#b98a44');
    (
      [
        ['팥 붕어빵 3개', '3,000'],
        ['슈크림 3개', '3,500'],
        ['고구마 3개', '3,500'],
        ['어묵 꼬치', '1,500'],
        ['매운 어묵', '2,000'],
        ['따뜻한 식혜', '2,500'],
      ] as const
    ).forEach(([a, b], i) => {
      t(a, 20, 124 + i * 50, 27, '#f3ead8');
      t(b, w - 20, 124 + i * 50, 27, '#ffd98c', KR, 'right');
    });
    t('봉투는 셀프입니다', w / 2, h - 36, 22, '#c9b89c', KR, 'center');
  });
  on('coffee', '#20302d', (w, h) => {
    c.fillStyle = '#f1dfae';
    c.beginPath();
    c.arc(92, h / 2, 50, 0, 7);
    c.fill();
    c.fillStyle = '#20302d';
    c.beginPath();
    c.arc(114, h / 2 - 12, 42, 0, 7);
    c.fill();
    t('달빛커피', 176, h / 2 + 4, 104, '#f6ecd2', FAT);
    t('작은 매대', 640, h / 2 - 22, 36, '#c9b98c');
    t('늦게까지 엽니다', 640, h / 2 + 24, 27, '#9fb0a6');
  });
  on('coffeeMenu', '#f0e8d6', (w, h) => {
    t('커피와 차', w / 2, 44, 46, '#23413a', FAT, 'center');
    wave(60, 80, w - 120, 4, 4, '#b98a44');
    (
      [
        ['아메리카노', '3,000'],
        ['카페 라테', '3,800'],
        ['코코아', '3,500'],
        ['생강차', '3,500'],
        ['유자차', '3,500'],
        ['군밤 한 봉', '4,000'],
      ] as const
    ).forEach(([a, b], i) => {
      t(a, 22, 124 + i * 50, 28, '#33291f');
      t(b, w - 22, 124 + i * 50, 28, '#a04a22', KR, 'right');
    });
    t('손부터 녹이세요', w / 2, h - 36, 24, '#6a7a70', KR, 'center');
  });
  for (let k = 0; k < 2; k++)
    on(`vend${k}`, k ? '#1c4f74' : '#93291a', (w, h) => {
      c.fillStyle = '#f7f4ea';
      c.fillRect(12, 40, w - 24, 356);
      const N = ['탄산수', '유자차', '보리차', '커피', '우유', '포도', '생강차', '코코아'];
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#c9c6bd';
        c.fillRect(12, 122 + j * 88, w - 24, 6);
        for (let i = 0; i < 6; i++) {
          const x = 24 + i * 48,
            y = 52 + j * 88,
            H = (i * 47 + j * 83 + k * 131) % 360;
          c.fillStyle = `hsl(${H} 52% ${36 + (i % 3) * 8}%)`;
          c.beginPath();
          c.roundRect(x, y, 36, 68, 5);
          c.fill();
          c.fillStyle = '#ffffffd0';
          c.fillRect(x, y + 22, 36, 26);
          t(N[(i + j * 3 + k) % 8], x + 18, y + 36, 12, `hsl(${H} 60% 24%)`, KR, 'center', 34);
          c.fillStyle = '#fff5';
          c.fillRect(x + 5, y, 5, 68);
          c.fillStyle = j > 1 ? '#c8341e' : '#2464a8';
          c.fillRect(x + 2, y + 78, 32, 7);
        }
      }
      t(k ? '시원한 음료' : '따뜻한 음료', w / 2, 22, 27, '#fff', KR, 'center');
      t(k ? '물결음료' : '노을음료', 24, 440, 50, '#fff', FAT);
      wave(28, 484, 190, 5, 7, '#ffffff88');
      c.fillStyle = '#101214';
      c.fillRect(w - 78, 420, 54, 26);
      t('1,200', w - 51, 434, 19, '#ff6a40', KR, 'center');
    });
  on('delivery', '#e9b23c', (w, h) => {
    c.fillStyle = '#23262a';
    c.beginPath();
    c.arc(84, h / 2, 56, 0, 7);
    c.fill();
    t('2', 84, h / 2 + 5, 84, '#e9b23c', FAT, 'center');
    t('배달존', 168, h / 2 + 4, 110, '#23262a', FAT);
    t('음식은 여기서', 500, h / 2 - 22, 36, '#4a3a18');
    t('받아 가세요', 500, h / 2 + 24, 36, '#4a3a18');
  });
  on('deliveryNote', '#f4f1e6', (w, h) => {
    t('주소 대신 번호로', w / 2, 34, 30, '#2a2a2a', KR, 'center');
    t('배달존 2', w / 2, 86, 52, '#b8571c', FAT, 'center');
    t('편의점 북쪽 광장', w / 2, 136, 25, '#444', KR, 'center');
    t('그릇은 되가져가 주세요', w / 2, 174, 22, '#777', KR, 'center');
  });
  // 다리 아래와 광장 뒤쪽
  on('courtRule', '#1f4a55', (w, h) => {
    t('반코트 안내', w / 2, 34, 36, '#fff', FAT, 'center');
    ['한 번에 여섯 명까지', '저녁 10시에 소등', '젖은 바닥 조심', '반려견 출입 금지', '공은 끝나고 챙기기'].forEach((q, i) =>
      t(`· ${q}`, 14, 92 + i * 42, 22, '#e2eeee'),
    );
  });
  on('gymGuide', '#f1f2ec', (w, h) => {
    c.fillStyle = '#2d6a4c';
    c.fillRect(0, 0, w, 56);
    t('운동기구 이용', w / 2, 30, 31, '#fff', KR, 'center');
    ['준비운동 먼저', '한 기구에 한 명', '손잡이를 꼭 잡고', '어린이는 보호자와', '비 온 뒤 미끄럼 주의'].forEach((q, i) =>
      t(`· ${q}`, 12, 92 + i * 42, 21, '#2c332e'),
    );
  });
  on('toilet', '#f2efe4', (w, h) => {
    t('화장실', 24, h / 2 + 3, 58, '#1d4c5a', FAT);
    t('Toilet', 196, h / 2 + 4, 27, '#4a6a72');
  });
  const person = (w: number, x: number, col: string, skirt: boolean) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, 30, 13, 0, 7);
    c.fill();
    if (skirt) {
      c.beginPath();
      c.moveTo(x - 10, 48);
      c.lineTo(x + 10, 48);
      c.lineTo(x + 26, 96);
      c.lineTo(x - 26, 96);
      c.fill();
    } else c.fillRect(x - 16, 48, 32, 46);
    c.fillRect(x - 11, 90, 9, 38);
    c.fillRect(x + 2, 90, 9, 38);
    void w;
  };
  on('man', '#24586a', (w) => person(w, w / 2, '#f4f2e8', false));
  on('woman', '#a8462e', (w) => person(w, w / 2, '#f4f2e8', true));
  on('access', '#2c5a9a', (w) => {
    c.fillStyle = '#f4f2e8';
    c.strokeStyle = '#f4f2e8';
    c.beginPath();
    c.arc(46, 28, 10, 0, 7);
    c.fill();
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(47, 42);
    c.lineTo(50, 74);
    c.lineTo(72, 74);
    c.lineTo(82, 104);
    c.moveTo(49, 56);
    c.lineTo(70, 56);
    c.stroke();
    c.lineWidth = 7;
    c.beginPath();
    c.arc(48, 90, 27, 2.4 - Math.PI * 1.2, 2.2);
    c.stroke();
    void w;
  });
  on('closed', '#d8a01e', (w, h) => {
    c.fillStyle = '#1c1c1c';
    for (let i = -2; i < 14; i++)
      for (const y of [0, h - 20]) {
        c.beginPath();
        c.moveTo(i * 28, y);
        c.lineTo(i * 28 + 14, y);
        c.lineTo(i * 28 + 34, y + 20);
        c.lineTo(i * 28 + 20, y + 20);
        c.fill();
      }
    t('통행 제한', w / 2, 58, 48, '#1c1c1c', FAT, 'center');
    t('비로 물이 고였습니다', w / 2, 104, 25, '#1c1c1c', KR, 'center');
  });
  on('water', '#2f7a9a', (w, h) => {
    t('음수대', w / 2, 46, 48, '#fff', FAT, 'center');
    t('마시는 물', w / 2, 92, 28, '#d8eef4', KR, 'center');
  });
  on('tunnel', '#23493f', (w, h) => {
    t('뚝섬 나들목', 30, h / 2 + 3, 68, '#f4f2e6', FAT);
    t('보행 · 자전거', 372, h / 2 - 18, 30, '#cfe0d2');
    t('자양역 방향', 372, h / 2 + 22, 30, '#cfe0d2');
  });
  on('moon', '#2c2f33', (w, h) => {
    t('강 위의 달', w / 2, 40, 30, '#f1e3bc', KR, 'center');
    t('앉아서 쉬어 가세요', w / 2, 78, 17, '#b9bdc0', KR, 'center');
  });
  on('janggi', '#c99a5a', (w, h) => {
    c.strokeStyle = '#4a2c12';
    c.lineWidth = 1.6;
    const X = (i: number) => 9 + (i * (w - 18)) / 8,
      Y = (i: number) => 9 + (i * (h - 18)) / 9;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(X(i), Y(0));
      c.lineTo(X(i), Y(9));
      c.stroke();
    }
    for (let i = 0; i < 10; i++) {
      c.beginPath();
      c.moveTo(X(0), Y(i));
      c.lineTo(X(8), Y(i));
      c.stroke();
    }
    for (const a of [0, 7]) {
      c.beginPath();
      c.moveTo(X(3), Y(a));
      c.lineTo(X(5), Y(a + 2));
      c.moveTo(X(5), Y(a));
      c.lineTo(X(3), Y(a + 2));
      c.stroke();
    }
  });
  on('lawnRule', '#f2f1e8', (w, h) => {
    t('그늘막은 저녁 7시까지', w / 2, 32, 27, '#2d5a3c', KR, 'center');
    t('두 면 이상 열어 두세요', w / 2, 66, 20, '#444', KR, 'center');
    t('잔디가 젖었습니다', w / 2, 92, 18, '#888', KR, 'center');
  });
  DIRS.forEach((d, i) => {
    for (const L of [true, false])
      on(`dir${L ? 'L' : 'R'}${i}`, '#26443d', (w, h) => {
        c.fillStyle = '#e8c15a';
        c.beginPath();
        const x = L ? 10 : w - 10,
          s = L ? 1 : -1;
        c.moveTo(x, h / 2);
        c.lineTo(x + s * 18, h / 2 - 11);
        c.lineTo(x + s * 18, h / 2 + 11);
        c.fill();
        t(d, L ? 38 : w - 38, h / 2 + 2, 24, '#f4f2e6', KR, L ? 'left' : 'right');
      });
  });
  // 낡은 티: 옅은 얼룩
  for (let i = 0; i < 1400; i++) {
    c.fillStyle = `rgba(40,35,30,${r() * 0.05})`;
    c.beginPath();
    c.arc(r() * ATLAS, (i % 3 ? 0 : 2048) + r() * 960, 2 + r() * 16, 0, 7);
    c.fill();
  }
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  x.generateMipmaps = true;
  x.minFilter = THREE.LinearMipmapLinearFilter;
  return { signs: x, goods: goodsTexture(goods) };
}
/** 자전거도로 바닥 그림 (흰 자전거) */
export function bikeMark(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 128, 256);
  c.strokeStyle = '#fff';
  c.fillStyle = '#fff';
  c.lineWidth = 9;
  c.lineCap = 'butt';
  c.save();
  c.translate(0, 84);
  c.scale(1, 1.25);
  for (const x of [32, 96]) {
    c.beginPath();
    c.arc(x, 74, 24, 0, 7);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(32, 74);
  c.lineTo(50, 34);
  c.lineTo(84, 34);
  c.lineTo(62, 74);
  c.closePath();
  c.moveTo(62, 74);
  c.lineTo(46, 22);
  c.moveTo(36, 22);
  c.lineTo(56, 22);
  c.moveTo(96, 74);
  c.lineTo(82, 18);
  c.lineTo(98, 18);
  c.stroke();
  c.restore();
  c.beginPath();
  c.moveTo(64, 8);
  c.lineTo(96, 58);
  c.lineTo(74, 58);
  c.lineTo(74, 88);
  c.lineTo(54, 88);
  c.lineTo(54, 58);
  c.lineTo(32, 58);
  c.closePath();
  c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 8;
  return t;
}
