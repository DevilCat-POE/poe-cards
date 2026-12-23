// 第三批風格：電競轉播、報紙頭條、像素冒險、錄影帶。圖形全部用程式畫。
F.pixel = s => `400 ${s}px "Cubic 11", "Noto Sans TC", sans-serif`;
const slab = (c, x, y, w, h, col, sk = .22) => shape(c, [[x + h * sk, y], [x + w + h * sk, y], [x + w, y + h], [x, y + h]], col);
const heavy = z => F.sans(z, 900);

// ── 電競轉播：深藍黑斜切板、一個螢光色 ──
const LIME = '#c8f53c', NAVY = '#0d1220';
const arenaText = { hc: '#ffffff', bc: '#aeb7c9', hot: LIME };
STYLES.arena = {
  panel(k) {
    const c = k.c, w = 620, x = k.left ? 40 : W - w - 40, m = { hf: heavy, hs: 44, bf: s => F.sans(s, 400), hotf: F.sans, bs: 33, lh: 1.42, gap: 26, ic: 96 }, n = k.card.items.length;
    const L = n ? stack(k, w - 90, 730 - n * 40, m) : { list: [], total: 0 }; let y = 226;
    k.base(() => { slab(c, x + 10, 96, w - 30, 104, LIME, .16); slab(c, x - 6, 96, 14, 104, '#fff', .16); put(c, k.card.title, x + 48, 150, heavy, NAVY, { size: 68, max: w - 110, slant: .12 }); });
    L.list.forEach((b, i) => { const top = y; k.item(i, () => { c.fillStyle = 'rgba(13,18,32,.95)'; c.fillRect(x, top, w, b.h + 40); c.fillStyle = i ? '#38425c' : LIME; c.fillRect(x, top, 8, b.h + 40); block(k, b, x + 42, top + 18, m, arenaText); }); y += b.h + 40 + 14; });
  },
  wide(k) {
    const c = k.c;
    k.base(() => {
      c.fillStyle = 'rgba(9,13,24,.95)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) slab(c, 1180 + i * 105, 0, 46, H, `rgba(70,86,125,${.05 + i * .02})`, .3);
      slab(c, 110, 130, 18, 170, LIME, .16); put(c, k.card.title, 180, 220, heavy, '#fff', { size: 150, max: 1500, slant: .12 }); c.fillStyle = '#2b3550'; c.fillRect(110, 344, W - 220, 3); c.fillStyle = LIME; c.fillRect(110, 342, 260, 7);
    });
    sheets(k, { top: 400, h: 580, g: 34, mx: 110, hs: [66, 52], bs: [44, 38], pad: 46, hf: heavy, bf: s => F.sans(s, 400), deg: [0, 0, 0, 0], s: () => arenaText, paper: (w, h, i) => { c.fillStyle = '#161e33'; c.fillRect(0, 0, w, h); c.fillStyle = LIME; c.fillRect(0, 0, w, 8); shape(c, [[w - 46, h], [w, h - 46], [w, h]], LIME); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1360 / widthOf(c, t, heavy(190))), w = widthOf(c, t, heavy(190 * z)) + 130, b = two(k, r[1], heavy, 74, 1200), y = r[1] ? 360 - b.e / 2 : 420, x = 960 - w / 2 - 20;
    k.base(() => { slab(c, x - 60, y - 18, w + 30, 236, LIME, .16); slab(c, x, y, w, 236, NAVY, .16); slab(c, x + w + 20, y + 60, 22, 176, '#fff', .16); put(c, t, 960, y + 120, heavy, '#fff', { size: 190 * z, align: 'center', slant: .14 });
      if (r[1]) { const q = b.w + 90; slab(c, 960 - q / 2 + 60, y + 254, q, 108 + b.e, '#fff', .16); put(c, r[1], 1028, y + 310 + b.e / 2, heavy, NAVY, { size: b.size, align: 'center', slant: .12 }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = Math.min(1300, widthOf(c, k.card.title, heavy(58))) + 110, b = two(k, s, F.sans, 36, 1300), y = H - 270 - b.e;
    k.base(() => { slab(c, 70, y, 18, 96, LIME, .16); slab(c, 100, y, w, 96, NAVY, .16); put(c, k.card.title, 152, y + 50, heavy, '#fff', { size: 58, max: 1300, slant: .12 }); if (s) { const q = b.w + 80; slab(c, 84, y + 104, q, 60 + b.e, LIME, .16); put(c, s, 124, y + 135 + b.e / 2, F.sans, NAVY, { size: b.size }); } });
  },
};

// ── 報紙頭條 ──
const NEWS = '#ebe6da', PRINT = '#1b1a18', NRED = '#a8241c';
function newsprint(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = NEWS; c.fillRect(x, y, w, h); dots(c, x, y, w, h, 'rgba(120,108,84,.2)', 9, (u, v) => .5 + .2 * Math.sin(u * 9 + v * 7)); c.restore(); }
const lines = (c, x, y, w) => { c.fillStyle = PRINT; c.fillRect(x, y, w, 6); c.fillRect(x, y + 11, w, 2); };
const newsText = { hc: PRINT, bc: '#3d3a35', hot: NRED };
STYLES.news = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 60 : W - w - 60, m = { hf: F.serif, hs: 46, bf: F.sans, bs: 33, lh: 1.45, gap: 46, ic: 104 };
    k.base(() => shadowed(c, 30, () => turned(c, x + w / 2, 540, .8, () => { c.translate(-x - w / 2, -540); newsprint(c, x, 66, w, 948); c.shadowColor = 'transparent'; lines(c, x + 40, 104, w - 80); put(c, k.card.title, x + w / 2, 186, F.serif, PRINT, { size: 96, max: w - 90, align: 'center', fat: .035 }); c.fillStyle = PRINT; c.fillRect(x + 40, 254, w - 80, 3); })));
    column(k, x + 46, 288, w - 92, 680, m, { ...newsText, fat: .03 }, y => { c.fillStyle = 'rgba(27,26,24,.4)'; c.fillRect(x + 46, y, w - 92, 1.5); }, .2);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { newsprint(c, 0, 0, W, H); lines(c, 90, 64, W - 180); put(c, k.card.title, 960, 218, F.serif, PRINT, { size: 220, max: 1700, align: 'center', fat: .04, track: .04 }); c.save(); c.translate(0, 382); c.scale(1, -1); lines(c, 90, 0, W - 180); c.restore(); dots(c, 90, 900, W - 180, 130, 'rgba(27,26,24,.5)', 16, (u, v) => v * 1.1 - .1); });
    grid(k, 130, 430, W - 260, 440, 110, { hf: F.serif, hs: 76, bf: F.sans, bs: 46, lh: 1.5, gap: 0, ic: 170 }, { ...newsText, fat: .03 }, (x, y, h) => { c.fillStyle = PRINT; c.fillRect(x, y, 2, h); });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1400 / widthOf(c, t, F.serif(200))), w0 = widthOf(c, t, F.serif(200 * z)) + 160, b = two(k, r[1], F.sans, 68, w0 - 120), w = Math.max(w0, b.w + 120), h = r[1] ? 450 + b.e : 330;
    k.base(() => turned(c, 960, 540, -2, () => shadowed(c, 34, () => { newsprint(c, -w / 2, -h / 2, w, h); c.shadowColor = 'transparent'; lines(c, -w / 2 + 36, -h / 2 + 26, w - 72); put(c, t, 0, r[1] ? -46 - b.e / 2 : 16, F.serif, PRINT, { size: 200 * z, align: 'center', fat: .045 }); if (r[1]) { c.fillStyle = NRED; c.fillRect(-w / 2 + 36, h / 2 - 134 - b.e, w - 72, 100 + b.e); put(c, r[1], 0, h / 2 - 82 - b.e / 2, F.sans, '#fff', { size: b.size, align: 'center' }); } })));
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 34, 1300), w = Math.max(Math.min(1300, widthOf(c, k.card.title, F.serif(60))), b.w) + 90, h = s ? 176 + b.e : 112, y = H - 130 - h;
    k.base(() => shadowed(c, 22, () => { newsprint(c, 90, y, w, h); c.shadowColor = 'transparent'; c.fillStyle = NRED; c.fillRect(90, y, 14, h); put(c, k.card.title, 140, y + 60, F.serif, PRINT, { size: 60, max: 1300, fat: .035 }); if (s) { c.fillStyle = PRINT; c.fillRect(140, y + 106, w - 80, 2); put(c, s, 140, y + 142 + b.e / 2, F.sans, '#3d3a35', { size: b.size }); } }));
  },
};

// ── 像素冒險：老 RPG 對話框 ──
function pixbox(c, x, y, w, h, fill = '#1b2a6b', u = 6) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w / u) * u; h = Math.round(h / u) * u; const r = (d, col) => { c.fillStyle = col; c.fillRect(x + d + u, y + d, w - 2 * d - 2 * u, h - 2 * d); c.fillRect(x + d, y + d + u, w - 2 * d, h - 2 * d - 2 * u); };
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x + u * 2, y + u * 2, w, h); r(-u, '#0a0c1c'); r(0, '#f4f4f0'); r(u, '#9fb0e0'); r(u * 2, fill);
}
const pick = (c, x, y, u, col) => { c.fillStyle = col; for (let i = 0; i < 4; i++) c.fillRect(x + i * u, y - (3 - i) * u, u, (7 - i * 2) * u); };
const pixText = { hc: '#ffe066', bc: '#ffffff', hot: '#8ff0ff' };
STYLES.pixel = {
  panel(k) {
    const c = k.c, w = 636, x = k.left ? 54 : W - w - 54, m = { hf: F.pixel, hs: 44, bf: F.pixel, bs: 33, lh: 1.5, gap: 38, ic: 100 };
    const L = k.card.items.length ? stack(k, w - 130, 720, m) : { total: 0 }, h = L.total + 90, y = (H - h) / 2 + 60;
    k.base(() => { pixbox(c, x, y, w, h); const tw = Math.min(w - 100, widthOf(c, k.card.title, F.pixel(55))) + 80; pixbox(c, x, y - 124, tw, 102, '#7a1f2b'); put(c, k.card.title, x + 40, y - 74, F.pixel, '#fff', { size: 55, max: w - 100 }); });
    let i = 0; column(k, x + 84, y + 44, w - 130, L.total + 1, m, { ...pixText, headBox: (bx, by, bw, bh) => pick(c, bx - 46, by + bh / 2 - 3, 6, '#fff') });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(8,10,24,.9)'; c.fillRect(0, 0, W, H); const R = rnd(3); for (let i = 0; i < 90; i++) { c.fillStyle = ['#3a4a8c', '#5f73c4', '#fff'][i % 3]; const q = i % 3 === 2 ? 4 : 6; c.fillRect(Math.round(R() * 320) * 6, Math.round(R() * 60) * 6, q, q); } const tw = Math.min(1500, widthOf(c, k.card.title, F.pixel(132))) + 140; pixbox(c, 960 - tw / 2, 110, tw, 220, '#7a1f2b', 8); put(c, k.card.title, 960, 218, F.pixel, '#fff', { size: 132, max: 1500, align: 'center' }); });
    sheets(k, { top: 390, h: 600, g: 54, mx: 110, hs: [66, 55], bs: [44, 33], pad: 54, hf: F.pixel, bf: F.pixel, deg: [0, 0, 0, 0], s: () => pixText, paper: (w, h) => pixbox(c, 0, 0, w, h, '#1b2a6b', 8) });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1400 / widthOf(c, t, F.pixel(176))), w = widthOf(c, t, F.pixel(176 * z)) + 150, b = two(k, r[1], F.pixel, 77, 1300), y = r[1] ? 340 - b.e / 2 : 400;
    k.base(() => { pixbox(c, 960 - w / 2, y, w, 264, '#7a1f2b', 10); put(c, t, 960, y + 130, F.pixel, '#ffe066', { size: 176 * z, align: 'center', stroke: .12, strokeColor: '#2a0a10' }); if (r[1]) { const q = b.w + 110; pixbox(c, 960 - q / 2, y + 300, q, 132 + b.e, '#1b2a6b', 8); put(c, r[1], 960, y + 364 + b.e / 2, F.pixel, '#fff', { size: b.size, align: 'center' }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.pixel, 33, 1300), w = Math.max(Math.min(1300, widthOf(c, k.card.title, F.pixel(55))), b.w) + 130, h = s ? 176 + b.e : 110, y = H - 130 - h;
    k.base(() => { pixbox(c, 80, y, w, h); pick(c, 112, y + 52, 6, '#fff'); put(c, k.card.title, 158, y + 58, F.pixel, '#ffe066', { size: 55, max: 1300 }); if (s) put(c, s, 158, y + 124 + b.e / 2, F.pixel, '#fff', { size: b.size }); });
  },
};

// ── 錄影帶：掃描線、色偏、磁帶雜訊 ──
const scan = (c, x, y, w, h, a = .22) => { c.fillStyle = `rgba(0,0,0,${a})`; for (let i = 0; i < h; i += 5) c.fillRect(x, y + i, w, 2); };
function ghost(c, s, x, y, size, max, align = 'left', col = '#f2f4ff') { const p = plain(s), o = { size, max, align }; c.save(); c.globalCompositeOperation = 'lighter'; put(c, p, x - size * .05, y, heavy, '#c01030', o); put(c, p, x + size * .05, y, heavy, '#1040c8', o); c.restore(); return put(c, s, x, y, heavy, col, o); }
function noise(c, x, y, w, h, seed) { const R = rnd(seed); for (let i = 0; i < w / 5; i++) { c.fillStyle = `rgba(255,255,255,${.2 + R() * .6})`; c.fillRect(x + R() * w, y + R() * h, 8 + R() * 46, 3); } }
const vhsText = { hc: '#ffffff', bc: '#c6ccf0', hot: '#fff27a' };
STYLES.vhs = {
  panel(k) {
    const c = k.c, w = 640, x = k.left ? 0 : W - w;
    k.base(() => { c.fillStyle = 'rgba(16,20,92,.95)'; c.fillRect(x, 0, w, H); scan(c, x, 0, w, H); noise(c, x, 1016, w - 46, 22, 4); shape(c, [[x + 54, 58], [x + 54, 94], [x + 84, 76]], '#fff'); put(c, 'PLAY', x + 100, 77, F.sans, '#fff', { size: 34, track: .08 }); put(c, 'SP 0:12:23', x + w - 230, 77, F.sans, '#fff', { size: 34 }); ghost(c, k.card.title, x + 52, 182, 96, w - 104); });
    column(k, x + 54, 280, w - 108, 700, { hf: heavy, hs: 46, bf: F.sans, bs: 34, lh: 1.44, gap: 46, ic: 104 }, vhsText, null, .2);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(16,20,92,.97)'; c.fillRect(0, 0, W, H); shape(c, [[110, 84], [110, 128], [148, 106]], '#fff'); put(c, 'PLAY', 170, 107, F.sans, '#fff', { size: 44, track: .08 }); put(c, 'SP 0:12:23', 1540, 107, F.sans, '#fff', { size: 44 }); ghost(c, k.card.title, 110, 290, 190, 1650); noise(c, 0, 1000, W, 40, 8); scan(c, 0, 0, W, H); });
    grid(k, 114, 460, W - 228, 480, 90, { hf: heavy, hs: 66, bf: F.sans, bs: 46, lh: 1.5, gap: 0, ic: 170 }, { ...vhsText, top: true });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1500 / widthOf(c, t, heavy(210))), w0 = widthOf(c, t, heavy(210 * z)) + 140, b = two(k, r[1], F.sans, 84, w0 - 80), w = Math.max(w0, b.w + 80), h = r[1] ? 430 + b.e : 300, y = 540 - h / 2;
    k.base(() => { c.fillStyle = 'rgba(16,20,92,.95)'; c.fillRect(960 - w / 2, y, w, h); const R = rnd(6); for (let i = 0; i < 9; i++) { const q = y + R() * h; c.fillRect(960 - w / 2 - R() * 70, q, w + R() * 120, 6 + R() * 12); } ghost(c, t, 960, y + (r[1] ? 150 : h / 2), 210 * z, 1500, 'center'); if (r[1]) put(c, r[1], 960, y + 336 + b.e / 2, F.sans, '#fff27a', { size: b.size, align: 'center' }); noise(c, 960 - w / 2, y + h - 26, w - 50, 16, 2); scan(c, 960 - w / 2, y, w, h); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 36, 1300), w = Math.max(Math.min(1300, widthOf(c, k.card.title, heavy(66))), b.w) + 90, h = s ? 172 + b.e : 112, y = H - 130 - h;
    k.base(() => { c.fillStyle = 'rgba(16,20,92,.95)'; c.fillRect(80, y, w, h); ghost(c, k.card.title, 124, y + 60, 66, 1300); if (s) put(c, s, 126, y + 128 + b.e / 2, F.sans, '#fff27a', { size: b.size }); scan(c, 80, y, w, h); });
  },
};
