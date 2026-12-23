// 第五批風格：瑞士海報、新粗獷、液態金屬、魂系、霓虹招牌、聊天室、收據、毛玻璃。圖形全部用程式畫。
Object.assign(STYLE_NAMES, { swiss: '瑞士海報', brutal: '新粗獷', chrome: '液態金屬', souls: '魂系', neon: '霓虹招牌', chat: '聊天室', receipt: '收據', glass: '毛玻璃' });
PAPERS.push('swiss', 'brutal', 'receipt');
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const rrFill = (c, x, y, w, h, r, col, stroke, lw) => { rr(c, x, y, w, h, r); if (col) { c.fillStyle = col; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };

// ── 瑞士海報：大網格、一個紅、極粗黑 ──
const SW = { r: '#e6212a', k: '#111111', p: '#f5f4f0' };
const swText = { hc: SW.k, bc: '#3a3a3a', hot: SW.r };
STYLES.swiss = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 0 : W - w;
    k.base(() => { c.fillStyle = SW.p; c.fillRect(x, 0, w, H); c.fillStyle = SW.r; c.fillRect(x, 0, w, 250); c.save(); c.beginPath(); c.rect(x, 0, w, 250); c.clip(); c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); c.arc(x + w - 40, 20, 190, 0, 7); c.fill(); c.restore(); put(c, k.card.title, x + 46, 176, heavy, '#fff', { size: 100, max: w - 92, paper: false }); });
    column(k, x + 46, 296, w - 92, 720, { hf: heavy, hs: 48, bf: F.sans, bs: 33, lh: 1.42, gap: 54, ic: 100 }, swText, y => { c.fillStyle = SW.k; c.fillRect(x + 46, y, w - 92, 5); });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = SW.p; c.fillRect(0, 0, W, H); c.fillStyle = SW.r; c.beginPath(); c.arc(1580, 150, 410, 0, 7); c.fill(); put(c, k.card.title, 100, 330, heavy, SW.k, { size: 260, max: 1640 }); c.fillStyle = SW.k; c.fillRect(100, 540, W - 200, 12); });
    grid(k, 100, 590, W - 200, 400, 70, { hf: heavy, hs: 66, bf: F.sans, bs: 44, lh: 1.44, gap: 0, ic: 130 }, { ...swText, top: true });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1400 / widthOf(c, t, heavy(230))), w = widthOf(c, t, heavy(230 * z)) + 130, x = 960 - w / 2, b = two(k, r[1], heavy, 80, w - 60, 0, 1800 - x), y = r[1] ? 350 - b.e / 2 : 410;
    k.base(() => { c.fillStyle = SW.r; c.fillRect(x, y, w, 270); put(c, t, 960, y + 141, heavy, '#fff', { size: 230 * z, align: 'center', paper: false }); if (r[1]) { const q = b.w + 80; c.fillStyle = SW.p; c.fillRect(x, y + 270, q, 124 + b.e); put(c, r[1], x + 40, y + 334 + b.e / 2, heavy, SW.k, { size: b.size }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, heavy(66), 1300) + 76, b = two(k, s, F.sans, 36, 1300), y = H - 290 - b.e;
    k.base(() => { c.fillStyle = SW.p; c.fillRect(90, y, w, 108); c.fillStyle = SW.r; c.fillRect(90, y, 16, s ? 176 + b.e : 108); put(c, k.card.title, 132, y + 56, heavy, SW.k, { size: 66, max: 1300 }); if (s) { const q = b.w + 74; c.fillStyle = SW.k; c.fillRect(106, y + 108, q, 68 + b.e); put(c, s, 132, y + 143 + b.e / 2, F.sans, '#fff', { size: b.size }); } });
  },
};

// ── 新粗獷：粗框、硬陰影、糖果色視窗 ──
const BR = ['#b8f34a', '#ff9ed2', '#8fc7ff', '#ffd84d'], BK = '#121212';
function slabBox(c, x, y, w, h, col, r = 14, d = 12, lw = 6) { rrFill(c, x + d, y + d, w, h, r, BK); rrFill(c, x, y, w, h, r, col, BK, lw); }
function windowBar(c, x, y, w, h, col) { c.save(); rr(c, x, y, w, h + 40, 14); c.clip(); c.fillStyle = col; c.fillRect(x, y, w, h); c.fillStyle = BK; c.fillRect(x, y + h, w, 6); c.restore(); rrFill(c, x, y, w, h + 6, [14, 14, 0, 0], null, BK, 6); [0, 1, 2].forEach(i => { c.beginPath(); c.arc(x + w - 38 - i * 38, y + h / 2, 11, 0, 7); c.fillStyle = ['#ff6b5e', '#ffd84d', '#fff'][i]; c.fill(); c.strokeStyle = BK; c.lineWidth = 4; c.stroke(); }); }
const brText = { hc: BK, bc: '#2c2c2c', hot: '#e0247f' };
STYLES.brutal = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 50 : W - w - 62;
    k.base(() => { slabBox(c, x, 80, w, 920, '#fffdf5'); windowBar(c, x, 80, w, 62, BR[2]); slabBox(c, x + 40, 182, wOf(c, k.card.title, heavy(74), w - 130) + 52, 118, BR[0], 12, 8); put(c, k.card.title, x + 66, 244, heavy, BK, { size: 74, max: w - 130, edge: .14, paper: false }); });
    column(k, x + 44, 346, w - 88, 620, { hf: heavy, hs: 44, bf: F.sans, bs: 33, lh: 1.42, gap: 44, ic: 98 }, { ...brText, headBox: (bx, by, bw, bh, i) => { c.fillStyle = BR[(i + 1) % 4]; c.fillRect(bx - 6, by + bh * .5, bw + 12, bh * .42); } }, y => { c.fillStyle = BK; for (let i = 0; i < w - 88; i += 18) c.fillRect(x + 44 + i, y, 9, 4); }, .2);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = BR[3]; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 30; i < W; i += 48) for (let j = 30; j < H; j += 48) { c.beginPath(); c.arc(i, j, 3.5, 0, 7); c.fill(); } const w = wOf(c, k.card.title, heavy(160), 1300) + 130; slabBox(c, 110, 96, w, 230, '#fffdf5', 20, 18, 9); put(c, k.card.title, 175, 216, heavy, BK, { size: 160, max: 1300 }); star(c, W - 230, 210, 120, BK, 10, .72); star(c, W - 240, 200, 108, BR[1], 10, .72); });
    sheets(k, { top: 390, h: 590, g: 56, mx: 110, hs: [64, 52], bs: [44, 37], pad: 50, hf: heavy, bf: F.sans, deg: [0, 0, 0, 0], s: i => i % 4 < 3 ? { ...brText, hot: BK, mark: 'rgba(255,255,255,.85)' } : brText, paper: (w, h, i) => { slabBox(c, 0, 0, w, h, [BR[0], BR[1], BR[2], '#fffdf5'][i % 4], 18, 14, 7); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1340 / widthOf(c, t, heavy(200))), w = widthOf(c, t, heavy(200 * z)) + 150, x = 960 - w / 2, b = two(k, r[1], heavy, 76, 1200), y = r[1] ? 350 - b.e / 2 : 410;
    k.base(() => { slabBox(c, x, y, w, 270, BR[0], 24, 20, 10); put(c, t, 960, y + 140, heavy, BK, { size: 200 * z, align: 'center', edge: .13, paper: false }); if (r[1]) turned(c, 1000, y + 330 + b.e / 2, -2, () => { const q = b.w + 96; slabBox(c, -q / 2, -58 - b.e / 2, q, 116 + b.e, BR[1], 60, 10, 7); put(c, r[1], 0, 2, heavy, BK, { size: b.size, align: 'center', edge: .15, paper: false }); }); star(c, x + 6, y + 6, 74, BK, 8, .6); star(c, x, y, 62, BR[3], 8, .6); });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, heavy(60), 1300) + 84, b = two(k, s, F.sans, 36, 1300), y = H - 300 - b.e;
    k.base(() => { if (s) { const q = b.w + 76; slabBox(c, 118, y + 98, q, 74 + b.e, '#fffdf5', 12, 8, 5); put(c, s, 156, y + 137 + b.e / 2, F.sans, BK, { size: b.size }); } slabBox(c, 90, y, w, 106, BR[2], 14, 9, 6); put(c, k.card.title, 132, y + 55, heavy, BK, { size: 60, max: 1300, edge: .15, paper: false }); });
  },
};

// ── 液態金屬：鏡面漸層字、膠囊框、星芒 ──
function metal(c, y0, y1) { const g = c.createLinearGradient(0, y0, 0, y1); [[0, '#ffffff'], [.22, '#cfd8e6'], [.44, '#7d8aa3'], [.5, '#2b3346'], [.53, '#e9f0fb'], [.72, '#aab8cf'], [.88, '#f4f8ff'], [1, '#8794ad']].forEach(([p, q]) => g.addColorStop(p, q)); return g; }
function metalText(c, s, x, y, size, max, align = 'center') { // 有上色的字維持顏色，其餘用鏡面漸層
  const p = plain(s), z = Math.min(1, max / widthOf(c, p, heavy(size))), sz = size * z;
  put(c, p, x, y + sz * .035, heavy, '#0a0d14', { size: sz, align, slant: .1, stroke: .13, strokeColor: '#0a0d14' }); put(c, s, x, y, heavy, metal(c, -sz * .46, sz * .46), { size: sz, align, slant: .1 });
}
function capsule(c, x, y, w, h, r) { rrFill(c, x, y, w, h, r, 'rgba(12,16,26,.93)'); c.lineWidth = 9; c.strokeStyle = metal(c, y, y + h); rr(c, x + 4, y + 4, w - 8, h - 8, r - 4); c.stroke(); rrFill(c, x + 13, y + 13, w - 26, h - 26, Math.max(4, r - 13), null, 'rgba(255,255,255,.12)', 2); }
const glint = (c, x, y, r) => { star(c, x, y, r, '#fff', 4, .1); star(c, x, y, r * .5, '#cfe0ff', 4, .16, -45); };
const chText = { hc: '#ffffff', bc: '#b6c1d6', hot: '#9fd0ff' };
STYLES.chrome = {
  panel(k) {
    const c = k.c, w = 610, x = k.left ? 46 : W - w - 46;
    k.base(() => { shadowed(c, 30, () => capsule(c, x, 80, w, 930, 54)); metalText(c, k.card.title, x + w / 2, 182, 88, w - 130); glint(c, x + w - 70, 120, 44); c.fillStyle = 'rgba(182,193,214,.3)'; c.fillRect(x + 60, 254, w - 120, 2); });
    column(k, x + 62, 288, w - 124, 670, { hf: F.sans, hs: 44, bf: thin, hotf: F.sans, bs: 33, lh: 1.44, gap: 50, ic: 100 }, chText, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(9,12,20,.96)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { c.save(); c.translate(960, 230); c.rotate(-.16); c.scale(1, .3); ring(c, 0, 0, 640 + i * 46, `rgba(182,193,214,${.2 - i * .035})`, 5 - i * .8); c.restore(); } metalText(c, k.card.title, 960, 222, 176, 1500); glint(c, 1560, 120, 78); glint(c, 330, 300, 46); });
    sheets(k, { top: 400, h: 580, g: 44, mx: 110, hs: [60, 50], bs: [43, 36], pad: 58, hf: F.sans, bf: thin, deg: [0, 0, 0, 0], s: () => chText, paper: (w, h) => capsule(c, 0, 0, w, h, 46) });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', b = two(k, r[1], F.sans, 66, 1200, .04), y = r[1] ? 480 - b.e / 2 : 540, w = wOf(c, t, heavy(240), 1500);
    k.base(() => { c.save(); c.translate(960, y); c.rotate(-.12); c.scale(1, .26); ring(c, 0, 0, w / 2 + 130, 'rgba(12,16,26,.8)', 60); ring(c, 0, 0, w / 2 + 130, '#c3cfe3', 14); c.restore(); metalText(c, t, 960, y, 240, 1500); glint(c, 960 + w / 2 + 10, y - 110, 92); glint(c, 960 - w / 2 - 20, y + 84, 50); if (r[1]) { const q = b.w + 110; capsule(c, 960 - q / 2, y + 150, q, 116 + b.e, 58); put(c, r[1], 960, y + 210 + b.e / 2, F.sans, '#fff', { size: b.size, align: 'center', track: .04 }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 35, 1200), w = Math.max(wOf(c, k.card.title, heavy(60), 1200), b.w) + 130, h = s ? 180 + b.e : 122, y = H - 120 - h;
    k.base(() => { capsule(c, 84, y, w, h, 54); metalText(c, k.card.title, 148, y + 62, 60, 1200, 'left'); if (s) put(c, s, 150, y + 128 + b.e / 2, thin, '#c9d3e6', { size: b.size }); glint(c, 84 + w - 26, y + 18, 40); });
  },
};

// ── 魂系：黑霧橫帶、拉開的襯線字 ──
const SO = { r: '#a92a22', w: '#d9d2c3' };
function band(c, y, h, a = .9) { const g = c.createLinearGradient(0, y, 0, y + h); [[0, 0], [.22, a * .75], [.5, a], [.78, a * .75], [1, 0]].forEach(([p, q]) => g.addColorStop(p, `rgba(4,4,5,${q})`)); c.fillStyle = g; c.fillRect(0, y, W, h); }
const hair = (c, x, y, w, col = '217,210,195') => { const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - w / 2, y, w, 2); };
const soText = { hc: SO.w, bc: '#9b958a', hot: '#d8604f' };
STYLES.souls = {
  panel(k) {
    const c = k.c, w = 500, x = k.left ? 84 : W - w - 84;
    k.base(() => { veil(c, k.left, 900, .5, .92); put(c, k.card.title, x + w / 2, 152, F.serif, SO.w, { size: 66, max: w, align: 'center', track: .18 }); hair(c, x + w / 2, 214, w); });
    column(k, x, 260, w, 700, { hf: F.serif, hs: 44, bf: thin, hotf: F.sans, bs: 33, lh: 1.5, gap: 56, ic: 100, top: false }, soText, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(5,5,6,.93)'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(960, 1180, 0, 960, 1180, 1000); g.addColorStop(0, 'rgba(150,52,26,.5)'); g.addColorStop(1, 'rgba(150,52,26,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); const R = rnd(8); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,${130 + R() * 80 | 0},70,${.25 + R() * .6})`; const s = 1.5 + R() * 3.5; c.fillRect(R() * W, H - R() * R() * 760, s, s); } put(c, k.card.title, 960, 270, F.serif, SO.w, { size: 140, max: 1500, align: 'center', track: .24 }); hair(c, 960, 390, 1200); });
    grid(k, 170, 460, W - 340, 430, 110, { hf: F.serif, hs: 60, bf: thin, hotf: F.sans, bs: 43, lh: 1.55, gap: 0, ic: 160 }, { ...soText, align: 'center' });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', b = two(k, r[1], F.serif, 58, 1400, .22), y = r[1] ? 510 - b.e / 2 : 540;
    k.base(() => { band(c, y - 230, r[1] ? 540 + b.e : 460); put(c, t, 960, y, F.serif, SO.r, { size: 200, max: 1600, align: 'center', track: .2 }); if (r[1]) { hair(c, 960, y + 126, 900); put(c, r[1], 960, y + 184 + b.e / 2, F.serif, SO.w, { size: b.size, align: 'center', track: .22 }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 35, 1100, .04, 1200), y = H - 250 - b.e;
    k.base(() => { c.save(); const g = c.createLinearGradient(0, 0, 1300, 0); g.addColorStop(0, 'rgba(4,4,5,.92)'); g.addColorStop(.5, 'rgba(4,4,5,.75)'); g.addColorStop(1, 'rgba(4,4,5,0)'); c.fillStyle = g; c.fillRect(0, y - 62, 1300, s ? 172 + b.e : 124); c.fillStyle = SO.r; c.fillRect(0, y - 62, 10, s ? 172 + b.e : 124); c.restore(); put(c, k.card.title, 110, y, F.serif, SO.w, { size: 62, max: 1100, track: .12 }); if (s) put(c, s, 112, y + 68 + b.e / 2, thin, '#a8a296', { size: b.size, track: .04 }); });
  },
};

// ── 霓虹招牌：燈管描邊 ──
const NE = { p: '#ff4fa3', c: '#4fe3ff', y: '#ffe36e', d: 'rgba(18,14,30,.94)' };
function tube(c, path, col, lw = 6) { c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 28; c.lineWidth = lw; path(); c.stroke(); c.stroke(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = lw * .36; path(); c.stroke(); c.restore(); }
function neonText(c, s, x, y, size, max, col, align = 'center') { const p = plain(s), z = Math.min(1, max / widthOf(c, p, F.round(size))) * size; c.save(); c.shadowColor = col; for (const b of [46, 18]) { c.shadowBlur = b; put(c, p, x, y, F.round, col, { size: z, align, fat: .03 }); } c.restore(); put(c, s, x, y, F.round, '#fff7fc', { size: z, align }); }
const neText = { hc: '#fff', bc: '#c6bfdc', hot: NE.y };
STYLES.neon = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 50 : W - w - 50;
    k.base(() => { rrFill(c, x, 80, w, 920, 34, NE.d); tube(c, () => rr(c, x + 20, 100, w - 40, 880, 24), NE.c); neonText(c, k.card.title, x + w / 2, 196, 88, w - 120, NE.p); tube(c, () => { c.beginPath(); c.moveTo(x + 90, 274); c.lineTo(x + w - 90, 274); }, NE.p, 5); });
    column(k, x + 66, 316, w - 132, 630, { hf: F.round, hs: 46, bf: F.sans, bs: 33, lh: 1.44, gap: 46, ic: 100 }, neText, null, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = '#130f20'; c.fillRect(0, 0, W, H); for (let r = 0, y = 0; y < H; r++, y += 54) for (let x = -(r % 2) * 70; x < W; x += 140) { c.fillStyle = `rgba(255,255,255,${.012 + rnd(r * 31 + x + 200)() * .03})`; c.fillRect(x + 3, y + 3, 134, 48); } neonText(c, k.card.title, 960, 210, 168, 1500, NE.p); tube(c, () => rr(c, 70, 60, W - 140, H - 120, 40), NE.c, 7); });
    sheets(k, { top: 370, h: 580, g: 48, mx: 140, hs: [60, 50], bs: [43, 36], pad: 50, hf: F.round, bf: F.sans, deg: [0, 0, 0, 0], s: () => neText, paper: (w, h, i) => { rrFill(c, 0, 0, w, h, 26, 'rgba(12,9,22,.9)'); tube(c, () => rr(c, 0, 0, w, h, 26), [NE.y, NE.p, NE.c][i % 3], 5); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1280 / widthOf(c, t, F.round(210))), w0 = widthOf(c, t, F.round(210 * z)) + 220, b = two(k, r[1], F.round, 82, w0 - 120), w = Math.max(w0, b.w + 120), h = r[1] ? 440 + b.e : 320, x = 960 - w / 2, y = 540 - h / 2;
    k.base(() => { rrFill(c, x - 26, y - 26, w + 52, h + 52, 60, NE.d); tube(c, () => rr(c, x, y, w, h, 44), NE.c, 9); neonText(c, t, 960, y + (r[1] ? 164 : h / 2), 210 * z, 1300, NE.p); if (r[1]) neonText(c, r[1], 960, y + 338 + b.e / 2, b.size, w - 110, NE.y); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 35, 1200), w = Math.max(wOf(c, k.card.title, F.round(64), 1200), b.w) + 120, h = s ? 184 + b.e : 124, y = H - 120 - h;
    k.base(() => { rrFill(c, 84, y, w, h, 28, NE.d); tube(c, () => rr(c, 98, y + 14, w - 28, h - 28, 18), NE.p, 5); neonText(c, k.card.title, 142, y + 66, 64, 1200, NE.c, 'left'); if (s) put(c, s, 144, y + 130 + b.e / 2, F.sans, '#efeafc', { size: b.size }); });
  },
};

// ── 聊天室：對話泡泡 ──
const CH = { b: '#17181d', me: '#2f7cf6', ot: '#2b2d35', a: ['#ff8f6b', '#5bc98c', '#b38bff', '#ffc85a'] };
function bubble(c, x, y, w, h, col, mine) { rrFill(c, x, y, w, h, mine ? [30, 30, 8, 30] : [30, 30, 30, 8], col); }
function avatar(c, x, y, r, col, s) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); put(c, s, x, y + 2, F.sans, '#17181d', { size: r, align: 'center' }); }
const chatText = mine => ({ hc: '#ffffff', bc: mine ? '#e4eeff' : '#cfd2da', hot: mine ? '#ffe27a' : '#ffc85a' }), first = s => [...plain(s)][0] || '貓';
STYLES.chat = {
  panel(k) {
    const c = k.c, w = 620, x = k.left ? 46 : W - w - 46, m = { hf: F.sans, hs: 38, bf: F.sans, bs: 32, lh: 1.4, gap: 24, ic: 90 }, n = k.card.items.length, L = n ? stack(k, w - 200, 760 - n * 44, m) : { list: [], total: 0 }, h = L.total + n * 44 + 190; let y = (H - h) / 2 + 134;
    k.base(() => { shadowed(c, 30, () => rrFill(c, x, (H - h) / 2, w, h, 40, CH.b)); avatar(c, x + 66, (H - h) / 2 + 62, 32, CH.a[0], first(k.card.title)); put(c, k.card.title, x + 116, (H - h) / 2 + 63, F.sans, '#fff', { size: 48, max: w - 190 }); c.fillStyle = '#2b2d35'; c.fillRect(x, (H - h) / 2 + 116, w, 2); });
    L.list.forEach((b, i) => { const top = y, mine = i % 2; k.item(i, () => { const bw = Math.min(w - 146, Math.max(widthOf(c, b.it.head, F.sans(b.hs)), ...b.rows.map(rowW)) + (b.ic ? b.ic + 26 : 0) + 60), bx = mine ? x + w - bw - 34 : x + 92; if (!mine) avatar(c, x + 56, top + b.h + 12, 24, CH.a[i % 4], first(b.it.head || b.it.body)); bubble(c, bx, top, bw, b.h + 36, mine ? CH.me : CH.ot, !mine ? 0 : 1); block(k, b, bx + 30, top + 16, m, chatText(mine)); }); y += b.h + 36 + L.gap + 8; });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = CH.b; c.fillRect(0, 0, W, H); avatar(c, 190, 190, 74, CH.a[0], first(k.card.title)); put(c, k.card.title, 310, 192, F.sans, '#fff', { size: 124, max: 1450 }); c.fillStyle = '#2b2d35'; c.fillRect(0, 316, W, 3); });
    sheets(k, { top: 360, h: 620, g: 50, mx: 110, hs: [58, 48], bs: [44, 37], pad: 50, hf: F.sans, bf: F.sans, deg: [0, 0, 0, 0], s: i => chatText(i % 2), paper: (w, h, i) => bubble(c, 0, 0, w, h, i % 2 ? CH.me : CH.ot, i % 2) });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1240 / widthOf(c, t, heavy(170))), w = widthOf(c, t, heavy(170 * z)) + 150, x = 960 - w / 2 + 60, b = two(k, r[1], F.sans, 72, 1200, 0, x + w - 170), y = r[1] ? 350 - b.e / 2 : 420;
    k.base(() => shadowed(c, 30, () => { avatar(c, x - 96, y + 180, 70, CH.a[0], '貓'); rrFill(c, x, y, w, 250, [70, 70, 70, 16], '#fff'); c.shadowColor = 'transparent'; put(c, t, x + w / 2, y + 129, heavy, CH.b, { size: 170 * z, align: 'center', paper: true }); if (r[1]) { const q = b.w + 110; rrFill(c, x + w - q, y + 280, q, 128 + b.e, [54, 54, 14, 54], CH.me); put(c, r[1], x + w - q / 2, y + 346 + b.e / 2, F.sans, '#fff', { size: b.size, align: 'center' }); } }));
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, F.sans(56), 1200) + 90, b = two(k, s, F.sans, 36, 1200), y = H - 300 - b.e;
    k.base(() => shadowed(c, 20, () => { avatar(c, 124, y + 60, 42, CH.a[0], '貓'); rrFill(c, 186, y, w, 100, [40, 40, 40, 10], '#fff'); c.shadowColor = 'transparent'; put(c, k.card.title, 231, y + 52, F.sans, CH.b, { size: 56, max: 1200, paper: true }); if (s) { const q = b.w + 70; rrFill(c, 186, y + 114, q, 72 + b.e, [30, 30, 30, 10], CH.me); put(c, s, 221, y + 151 + b.e / 2, F.sans, '#fff', { size: b.size }); } }));
  },
};

// ── 收據：感熱紙、鋸齒邊、條碼 ──
const RC = '#1d1d1d';
function slip(c, x, y, w, h, seed = 3) { const p = [], n = Math.round(w / 22), s = w / n; p.push([x, y + 10]); for (let i = 0; i < n; i++) p.push([x + s * (i + .5), y], [x + s * (i + 1), y + 10]); for (let i = n; i > 0; i--) p.push([x + s * (i), y + h - 10], [x + s * (i - .5), y + h]); p.push([x, y + h - 10]); shadowed(c, 24, () => shape(c, p, '#fbfaf6')); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(0,0,0,.07)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(.9, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.09)'); shape(c, p, g); }
const dashes = (c, x, y, w) => { c.fillStyle = RC; for (let i = 0; i < w; i += 20) c.fillRect(x + i, y, Math.min(11, w - i), 3); };
const rcText = { hc: RC, bc: '#4a4a4a', hot: '#c2261c' };
STYLES.receipt = {
  panel(k) {
    const c = k.c, w = 560, x = k.left ? 70 : W - w - 70, m = { hf: F.sans, hs: 42, bf: thin, hotf: F.sans, bs: 32, lh: 1.44, gap: 48, ic: 92 }, L = k.card.items.length ? stack(k, w - 96, 600, m) : { total: 0 }, h = L.total + 390, y = (H - h) / 2;
    k.base(() => { slip(c, x, y, w, h); put(c, k.card.title, x + w / 2, y + 92, heavy, RC, { size: 78, max: w - 90, align: 'center' }); put(c, `NO. ${String(1000 + widthOf(c, k.card.title, F.sans(100)) * 7 % 8999 | 0)}   共 ${k.card.items.length} 項`, x + w / 2, y + 158, thin, '#5a5a5a', { size: 26, max: w - 90, align: 'center', track: .06 }); dashes(c, x + 48, y + 196, w - 96); dashes(c, x + 48, y + h - 142, w - 96); barcode(c, x + 90, y + h - 112, w - 180, 66, RC, 7); });
    column(k, x + 48, y + 226, w - 96, L.total + 1, m, rcText);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = '#c2261c'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.09)'; for (let i = -H; i < W; i += 90) shape(c, [[i, H], [i + 45, H], [i + 45 + H, 0], [i + H, 0]], 'rgba(0,0,0,.07)'); put(c, k.card.title, 960, 190, heavy, '#fff', { size: 180, max: 1600, align: 'center', paper: false }); });
    sheets(k, { top: 340, h: 670, g: 56, mx: 130, hs: [60, 48], bs: [42, 34], pad: 58, hf: F.sans, bf: thin, deg: [-1.4, .8, -.6, 1.2], s: () => rcText, paper: (w, h, i) => { slip(c, 0, 0, w, h); if (h > 330) barcode(c, 58, h - 66, w - 116, 34, RC, i + 9); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, heavy(190))), w0 = widthOf(c, t, heavy(190 * z)) + 170, b = two(k, r[1], F.sans, 66, w0 - 420), w = Math.max(w0, b.w + 420), h = r[1] ? 480 + b.e : 350;
    k.base(() => turned(c, 960, 540, -2, () => { slip(c, -w / 2, -h / 2, w, h); put(c, t, 0, r[1] ? -84 - b.e / 2 : -24, heavy, RC, { size: 190 * z, align: 'center' }); const y = r[1] ? 40 - b.e / 2 : 92; dashes(c, -w / 2 + 60, y, w - 120); if (r[1]) { put(c, r[1], -w / 2 + 62, 112, F.sans, RC, { size: b.size }); barcode(c, w / 2 - 300, 74, 240, 78, RC, 5); } }));
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 35, 1200), w = Math.max(wOf(c, k.card.title, heavy(58), 1200), b.w) + 110, h = s ? 194 + b.e : 124, y = H - 120 - h;
    k.base(() => { slip(c, 88, y, w, h); put(c, k.card.title, 142, y + 64, heavy, RC, { size: 58, max: 1200 }); if (s) { dashes(c, 142, y + 108, w - 108); put(c, s, 142, y + 146 + b.e / 2, F.sans, '#4a4a4a', { size: b.size }); } });
  },
};

// ── 毛玻璃：半透明圓角、亮邊、柔陰影 ──
function pane(c, x, y, w, h, r = 40, a = .58) {
  shadowed(c, 60, () => rrFill(c, x, y, w, h, r, `rgba(24,28,38,${a})`), 'rgba(0,0,0,.45)');
  c.save(); rr(c, x, y, w, h, r); c.clip(); let g = c.createLinearGradient(x, y, x + w * .7, y + h); g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(.42, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
  g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.35, 'rgba(255,255,255,.16)'); g.addColorStop(.7, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); rrFill(c, x + 1, y + 1, w - 2, h - 2, r - 1, null, g, 2);
}
const glText = { hc: '#ffffff', bc: '#dfe4ee', hot: '#8fe0ff' };
STYLES.glass = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 50 : W - w - 50, m = { hf: F.sans, hs: 42, bf: thin, hotf: F.sans, bs: 33, lh: 1.46, gap: 44, ic: 100 }, L = k.card.items.length ? stack(k, w - 112, 720, m) : { total: 0 }, h = L.total + 230, y = (H - h) / 2;
    k.base(() => { pane(c, x, y, w, h, 46); put(c, k.card.title, x + 56, y + 96, F.sans, '#fff', { size: 66, max: w - 112 }); });
    column(k, x + 56, y + 172, w - 112, L.total + 1, m, glText, y => { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + 56, y, w - 112, 1.5); });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(10,12,18,.62)'; c.fillRect(0, 0, W, H); put(c, k.card.title, 960, 220, F.sans, '#fff', { size: 150, max: 1600, align: 'center' }); });
    sheets(k, { top: 350, h: 620, g: 40, mx: 110, hs: [60, 50], bs: [44, 37], pad: 54, hf: F.sans, bf: thin, deg: [0, 0, 0, 0], s: () => glText, paper: (w, h) => pane(c, 0, 0, w, h, 44) });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, heavy(180))), w0 = widthOf(c, t, heavy(180 * z)) + 200, b = two(k, r[1], thin, 72, w0 - 160), w = Math.max(w0, b.w + 160), h = r[1] ? 420 + b.e : 300, y = 540 - h / 2;
    k.base(() => { pane(c, 960 - w / 2, y, w, h, 70); put(c, t, 960, y + (r[1] ? 160 : h / 2), heavy, '#fff', { size: 180 * z, align: 'center' }); if (r[1]) put(c, r[1], 960, y + 314 + b.e / 2, thin, '#e6ebf5', { size: b.size, align: 'center' }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 36, 1200), w = Math.max(wOf(c, k.card.title, F.sans(58), 1200), b.w) + 120, h = s ? 176 + b.e : 118, y = H - 130 - h;
    k.base(() => { pane(c, 86, y, w, h, 40, .64); put(c, k.card.title, 146, y + 60, F.sans, '#fff', { size: 58, max: 1200 }); if (s) put(c, s, 147, y + 126 + b.e / 2, thin, '#e6ebf5', { size: b.size }); });
  },
};
