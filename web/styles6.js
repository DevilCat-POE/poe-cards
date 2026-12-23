// 第六批風格：黃金餘燼、鬼牌賭局、地底對話、林中牌局。取遊戲類型的氛圍，圖形全部自己用程式畫，沒有使用遊戲素材、角色或標誌。
Object.assign(STYLE_NAMES, { grace: '黃金餘燼', joker: '鬼牌賭局', under: '地底對話', cabin: '林中牌局' });
PAPERS.push('cabin');

// ── 黃金餘燼：暗底、樹枝般的金色光紋、飄落的光點 ──
const GR = { g: '214,178,104', w: '#efe4c8', t: '#c9b27c' };
function boughs(c, x, y, h, seed, a = .5) { // 由下往上分岔的光紋
  const R = rnd(seed), grow = (px, py, ang, len, w, n) => { const ex = px + Math.cos(ang) * len, ey = py + Math.sin(ang) * len, mx = (px + ex) / 2 + (R() - .5) * len * .3, my = (py + ey) / 2 + (R() - .5) * len * .12; c.strokeStyle = `rgba(${GR.g},${a * (.35 + n * .11)})`; c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(mx, my, ex, ey); c.stroke(); if (n) for (const d of [-1, 1]) grow(ex, ey, ang + d * (.2 + R() * .34), len * (.68 + R() * .16), Math.max(.8, w * .66), n - 1); };
  c.save(); c.lineCap = 'round'; c.shadowColor = `rgba(${GR.g},.8)`; c.shadowBlur = 14; grow(x, y, -Math.PI / 2, h * .3, h / 105, 6); c.restore();
}
function motes(c, x, y, w, h, n, seed) { const R = rnd(seed); for (let i = 0; i < n; i++) { const px = x + R() * w, py = y + R() * h, r = 1.5 + R() * 3.5, g = c.createRadialGradient(px, py, 0, px, py, r * 4); g.addColorStop(0, `rgba(255,226,150,${.5 + R() * .5})`); g.addColorStop(.3, `rgba(${GR.g},.35)`); g.addColorStop(1, `rgba(${GR.g},0)`); c.fillStyle = g; c.fillRect(px - r * 4, py - r * 4, r * 8, r * 8); } }
const gleam = (c, x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${GR.g},${a})`); g.addColorStop(1, `rgba(${GR.g},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
function graceRule(c, x, y, w) { hair(c, x, y, w, GR.g); gem(c, x, y + 1, 7, '#15120c', `rgb(${GR.g})`, 2); for (const s of [-1, 1]) gem(c, x + s * 26, y + 1, 3, `rgb(${GR.g})`); }
const grText = { hc: GR.w, bc: '#b3aa94', hot: '#f0cf86' };
STYLES.grace = {
  panel(k) {
    const c = k.c, w = 500, x = k.left ? 80 : W - w - 80, cx = x + w / 2;
    k.base(() => { veil(c, k.left, 940, .52, .93); c.save(); c.globalAlpha = .55; boughs(c, cx, 1090, 900, 12, .3); c.restore(); gleam(c, cx, 150, 330, .2); motes(c, x - 60, 60, w + 120, 960, 22, 5); put(c, k.card.title, cx, 150, F.serif, GR.w, { size: 70, max: w, align: 'center', track: .14 }); graceRule(c, cx, 216, w); });
    column(k, x, 266, w, 700, { hf: F.serif, hs: 46, bf: thin, hotf: F.sans, bs: 33, lh: 1.5, gap: 54, ic: 100 }, grText, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(11,10,8,.95)'; c.fillRect(0, 0, W, H); gleam(c, 960, 420, 900, .24); boughs(c, 960, 1100, 1120, 4, .42); motes(c, 0, 0, W, H, 70, 9); c.fillStyle = 'rgba(11,10,8,.42)'; c.fillRect(0, 440, W, 520); put(c, k.card.title, 960, 262, F.serif, GR.w, { size: 138, max: 1500, align: 'center', track: .2 }); graceRule(c, 960, 380, 1100); });
    grid(k, 170, 470, W - 340, 430, 110, { hf: F.serif, hs: 62, bf: thin, hotf: F.sans, bs: 43, lh: 1.55, gap: 0, ic: 160 }, { ...grText, align: 'center' });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', b = two(k, r[1], F.serif, 60, 1400, .16), y = r[1] ? 500 - b.e / 2 : 540;
    k.base(() => { band(c, y - 250, r[1] ? 590 + b.e : 500, .9); gleam(c, 960, y, 620, .3); motes(c, 260, y - 190, 1400, r[1] ? 420 : 360, 34, 7); c.save(); c.shadowColor = `rgba(${GR.g},.85)`; c.shadowBlur = 34; put(c, plain(t), 960, y, F.serif, '#e9cf92', { size: 190, max: 1500, align: 'center', track: .18 }); c.restore(); put(c, t, 960, y, F.serif, '#f3dfae', { size: 190, max: 1500, align: 'center', track: .18 }); graceRule(c, 960, y + 130, 1000); if (r[1]) put(c, r[1], 960, y + 194 + b.e / 2, F.serif, GR.w, { size: b.size, align: 'center', track: .16 }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 35, 1050, 0, 1150), y = H - 250 - b.e;
    k.base(() => { const g = c.createLinearGradient(0, 0, 1250, 0); g.addColorStop(0, 'rgba(11,10,8,.92)'); g.addColorStop(.55, 'rgba(11,10,8,.72)'); g.addColorStop(1, 'rgba(11,10,8,0)'); c.fillStyle = g; c.fillRect(0, y - 66, 1250, s ? 184 + b.e : 132); gleam(c, 78, y, 90, .5); gem(c, 78, y, 17, '#15120c', `rgb(${GR.g})`, 3); gem(c, 78, y, 6, '#ffe7a8'); put(c, k.card.title, 126, y, F.serif, GR.w, { size: 60, max: 1050, track: .1 }); if (s) put(c, s, 128, y + 70 + b.e / 2, thin, '#b9ae93', { size: b.size }); });
  },
};

// ── 鬼牌賭局：迷幻漩渦、像素牌、藍色籌碼 × 紅色倍率 ──
const JK = { r: '#f0503f', b: '#2f9df0', k: '#27373d', d: '#18262b', y: '#f5b03a', w: '#ffffff' };
const swirlCache = {};
function swirl(key, cols) { // 反覆扭曲座標做出油彩漩渦，低解析度再放大成像素
  if (swirlCache[key]) return swirlCache[key]; const v = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }), x = v.getContext('2d'), d = x.createImageData(320, 180), hex = cols.map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)));
  for (let j = 0; j < 180; j++) for (let i = 0; i < 320; i++) { let a = (i - 160) / 90, b = (j - 90) / 90; const r = Math.hypot(a, b), t = Math.atan2(b, a) + 2.6 / (r + .55); a = Math.cos(t) * r * 3.2; b = Math.sin(t) * r * 3.2; for (let n = 0; n < 5; n++) { const p = a; a += Math.sin(b * 1.25 + n * 1.3) * .8; b += Math.cos(p * 1.15 - n * .9) * .8; } const m = (Math.sin(a * .9) + Math.cos(b * 1.1) + 2) / 4, c = hex[m < .38 ? 0 : m < .62 ? 1 : 2], o = (j * 320 + i) * 4; d.data[o] = c[0]; d.data[o + 1] = c[1]; d.data[o + 2] = c[2]; d.data[o + 3] = 255; }
  x.putImageData(d, 0, 0); return swirlCache[key] = v;
}
function pixRound(c, x, y, w, h, col, u = 6, n = 2) { x = Math.round(x); y = Math.round(y); w = Math.round(w / u) * u; h = Math.round(h / u) * u; c.fillStyle = col; for (let i = 0; i < n; i++) c.fillRect(x + (n - i) * u, y + i * u, w - 2 * (n - i) * u, h - 2 * i * u); c.fillRect(x, y + n * u, w, h - 2 * n * u); }
const chipBox = (c, x, y, w, h, col, u = 6) => { pixRound(c, x, y + u * 1.5, w, h, 'rgba(0,0,0,.5)', u); pixRound(c, x, y, w, h, col, u); };
const PIPS = [['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'], ['..X..', '.XXX.', 'XXXXX', 'XXXXX', '..X..'], ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'], ['.XXX.', '.XXX.', 'XXXXX', 'XX.XX', '..X..']];
const pip = (c, i, x, y, u, col) => { c.fillStyle = col; PIPS[i % 4].forEach((r, j) => [...r].forEach((q, n) => q === 'X' && c.fillRect(x + (n - 2.5) * u, y + (j - 2.5) * u, u + .5, u + .5))); }, pipCol = i => i % 2 ? '#3c4a55' : JK.r;
function pixText2(c, s, x, y, size, max, col = JK.w, align = 'center') { put(c, plain(s), x, y + size * .075, F.pixel, 'rgba(0,0,0,.45)', { size, max, align }); return put(c, s, x, y, F.pixel, col, { size, max, align }); }
const jkText = { hc: JK.y, bc: '#ffffff', hot: '#ff8a7c' };
STYLES.joker = {
  panel(k) {
    const c = k.c, w = 636, x = k.left ? 46 : W - w - 46, m = { hf: F.pixel, hs: 44, bf: F.pixel, bs: 33, lh: 1.44, gap: 26, ic: 90 }, n = k.card.items.length, L = n ? stack(k, w - 190, 730 - n * 40, m) : { list: [], total: 0 }, h = L.total + n * 40 + 190; let y = (H - h) / 2 + 154;
    k.base(() => { chipBox(c, x, (H - h) / 2, w, h, JK.k, 6); chipBox(c, x + 24, (H - h) / 2 + 24, w - 48, 104, JK.r); pixText2(c, k.card.title, x + w / 2, (H - h) / 2 + 76, 66, w - 110); });
    L.list.forEach((b, i) => { const top = y; k.item(i, () => { chipBox(c, x + 24, top, w - 48, b.h + 32, JK.d); chipBox(c, x + 42, top + (b.h + 32) / 2 - 45, 66, 90, '#f4f1e8'); pip(c, i, x + 75, top + (b.h + 32) / 2, 8, pipCol(i)); block(k, b, x + 136, top + 14, m, jkText); }); y += b.h + 40 + L.gap; });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.imageSmoothingEnabled = false; c.drawImage(swirl('wide', ['#1f4a52', '#2f6d64', '#3c8a72']), 0, 0, W, H); scan(c, 0, 0, W, H, .1); const w = wOf(c, k.card.title, F.pixel(143), 1400) + 140; chipBox(c, 960 - w / 2, 96, w, 210, JK.r, 9); pixText2(c, k.card.title, 960, 200, 143, 1400); });
    sheets(k, { top: 370, h: 620, g: 54, mx: 120, hs: [66, 55], bs: [44, 33], pad: 60, hf: F.pixel, bf: F.pixel, deg: [-2.2, 0, 2.2, 1], s: () => ({ hc: '#2c3a42', bc: '#4a5963', hot: JK.r }), paper: (w, h, i) => { chipBox(c, 0, 0, w, h, '#f4f1e8', 9); pip(c, i, 40, 44, 7, pipCol(i)); turned(c, w - 40, h - 44, 180, () => pip(c, i, 0, 0, 7, pipCol(i))); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1360 / widthOf(c, t, F.pixel(187))), w = widthOf(c, t, F.pixel(187 * z)) + 180, x = 960 - w / 2, b = two(k, r[1], F.pixel, 77, 1000, 0, 1360), y = r[1] ? 330 - b.e / 2 : 400;
    k.base(() => { chipBox(c, x - 18, y - 18, w + 36, 306, JK.k, 9); c.save(); c.beginPath(); c.rect(x + 9, y + 9, w - 18, 252); c.clip(); c.imageSmoothingEnabled = false; const sh = 1600 * 9 / 16; c.drawImage(swirl('pop', ['#a82f32', '#d8433b', '#f0644a']), 960 - 800, y + 135 - sh / 2, 1600, sh); c.restore(); pixText2(c, t, 960, y + 134, 187 * z, 1360);
      if (r[1]) { const q = b.w + 90; chipBox(c, 960 - q / 2, y + 322, q, 132 + b.e, JK.b, 8); pixText2(c, r[1], 960, y + 387 + b.e / 2, b.size, 1400); for (const s of [-1, 1]) { chipBox(c, 960 + s * (q / 2 + 76) - 44, y + 330 + b.e / 2, 88, 116, '#f4f1e8', 6); pip(c, s < 0 ? 0 : 1, 960 + s * (q / 2 + 76), y + 388 + b.e / 2, 11, pipCol(s < 0 ? 0 : 1)); } } });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, F.pixel(55), 1200) + 90, b = two(k, s, F.pixel, 33, 1200), y = H - 300 - b.e;
    k.base(() => { chipBox(c, 88, y, w, 108, JK.r); pixText2(c, k.card.title, 132, y + 54, 55, 1200, JK.w, 'left'); if (s) { const q = b.w + 76; chipBox(c, 88, y + 122, q, 76 + b.e, JK.b); pixText2(c, s, 126, y + 160 + b.e / 2, b.size, 1700, JK.w, 'left'); } });
  },
};

// ── 地底對話：純黑、粗白框、像素字、紅心游標 ──
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
const soulMark = (c, x, y, u, col = '#ff1f1f') => { c.fillStyle = col; HEART.forEach((r, j) => [...r].forEach((q, n) => q === 'X' && c.fillRect(x + (n - 3.5) * u, y + (j - 3.5) * u, u + .5, u + .5))); };
const talk = (c, x, y, w, h, b = 9) => { c.fillStyle = '#fff'; c.fillRect(x, y, w, h); c.fillStyle = '#000'; c.fillRect(x + b, y + b, w - b * 2, h - b * 2); };
const unText = { hc: '#ffffff', bc: '#ffffff', hot: '#ffe93b' };
STYLES.under = {
  panel(k) {
    const c = k.c, w = 640, x = k.left ? 46 : W - w - 46, m = { hf: F.pixel, hs: 44, bf: F.pixel, bs: 33, lh: 1.5, gap: 40, ic: 96 }, L = k.card.items.length ? stack(k, w - 150, 720, m) : { total: 0 }, h = L.total + 216, y = (H - h) / 2;
    k.base(() => { talk(c, x, y, w, h); put(c, k.card.title, x + w / 2, y + 84, F.pixel, '#fff', { size: 66, max: w - 100, align: 'center' }); c.fillStyle = '#fff'; c.fillRect(x + 48, y + 138, w - 96, 6); });
    column(k, x + 100, y + 174, w - 150, L.total + 1, m, { ...unText, headBox: (bx, by, bw, bh, i) => i ? put(c, '*', bx - 34, by + bh * .56, F.pixel, '#fff', { size: 44, align: 'center' }) : soulMark(c, bx - 38, by + bh * .48, 5) });
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); put(c, k.card.title, 960, 200, F.pixel, '#fff', { size: 165, max: 1600, align: 'center' }); });
    sheets(k, { top: 340, h: 620, g: 50, mx: 110, hs: [66, 55], bs: [44, 33], pad: 60, hf: F.pixel, bf: F.pixel, deg: [0, 0, 0, 0], s: () => unText, paper: (w, h, i) => { c.fillStyle = i ? '#fff' : '#ff9a2e'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.fillRect(9, 9, w - 18, h - 18); if (!i) soulMark(c, w - 58, 58, 7); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, F.pixel(176))), w0 = Math.max(widthOf(c, t, F.pixel(176 * z)) + 180, 900), b = two(k, r[1], F.pixel, 77, w0 - 240), w = Math.max(w0, b.w + 240), h = r[1] ? 430 + b.e : 300, x = 960 - w / 2, y = 540 - h / 2;
    k.base(() => { talk(c, x, y, w, h, 12); put(c, t, 960, y + (r[1] ? 156 : h / 2), F.pixel, '#fff', { size: 176 * z, align: 'center' }); if (r[1]) { const q = put(c, r[1], 990, y + 320 + b.e / 2, F.pixel, '#fff', { size: b.size, align: 'center' }); soulMark(c, 990 - q / 2 - 56, y + 318 + b.e / 2, 8); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.pixel, 33, 1200), w = Math.max(wOf(c, k.card.title, F.pixel(55), 1200), b.w) + 160, h = s ? 186 + b.e : 126, y = H - 120 - h;
    k.base(() => { talk(c, 86, y, w, h, 8); soulMark(c, 140, y + 64, 6); put(c, k.card.title, 184, y + 66, F.pixel, '#fff', { size: 55, max: 1200 }); if (s) put(c, s, 184, y + 132 + b.e / 2, F.pixel, '#ffe93b', { size: b.size }); });
  },
};

// ── 林中牌局：燭光、暗木桌、手刻墨線的舊紙牌 ──
const CB = { p: '#cfa468', k: '#1d130b', r: '#8c1d12', g: '#e9843a' };
function oldCard(c, x, y, w, h, seed) { // 燻黃紙＋手刻雙墨框＋四角磨損
  shadowed(c, 26, () => rough(c, x, y, w, h, '#120b06', seed, 3, 11), 'rgba(0,0,0,.75)'); rough(c, x + 9, y + 9, w - 18, h - 18, CB.p, seed + 1, 3.5, 10); c.save(); c.beginPath(); c.rect(x + 12, y + 12, w - 24, h - 24); c.clip();
  const g = c.createRadialGradient(x + w / 2, y + h * .42, Math.min(w, h) * .2, x + w / 2, y + h * .5, Math.hypot(w, h) * .62); g.addColorStop(0, 'rgba(255,214,140,.34)'); g.addColorStop(.55, 'rgba(120,66,24,.1)'); g.addColorStop(1, 'rgba(50,22,6,.66)'); c.fillStyle = g; c.fillRect(x, y, w, h); const R = rnd(seed + 5); for (let i = 0; i < w * h / 1500; i++) { c.fillStyle = `rgba(40,20,8,${R() * .22})`; c.fillRect(x + R() * w, y + R() * h, 1 + R() * 4, 1 + R() * 2); } c.restore();
  const hand = (d, lw, sd) => { const Q = rnd(sd), p = [[x + d, y + d], [x + w - d, y + d], [x + w - d, y + h - d], [x + d, y + h - d]]; c.strokeStyle = CB.k; c.lineWidth = lw; c.beginPath(); p.forEach(([a, b], i) => { const [e, f] = p[(i + 1) % 4], n = Math.max(3, Math.hypot(e - a, f - b) / 46 | 0); for (let j = 0; j <= n; j++) { const u = a + (e - a) * j / n + (Q() - .5) * 3.4, v = b + (f - b) * j / n + (Q() - .5) * 3.4; i || j ? c.lineTo(u, v) : c.moveTo(u, v); } }); c.closePath(); c.stroke(); }; hand(26, 5, seed + 2); hand(36, 2, seed + 3);
}
const drop = (c, x, y, r, col = CB.r) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r * 1.5); c.bezierCurveTo(x + r * .4, y - r * .6, x + r, y - r * .1, x + r, y + r * .35); c.arc(x, y + r * .35, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * .1, x - r * .4, y - r * .6, x, y - r * 1.5); c.fill(); };
function rune(c, i, x, y, r, col = CB.k) { // 自創的刻痕符號：爪、眼、枝、齒
  c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = r * .17; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (i % 4 === 0) for (const d of [-.55, 0, .55]) { c.moveTo(x + d * r + r * .22, y - r * .85); c.quadraticCurveTo(x + d * r - r * .1, y, x + d * r - r * .24, y + r * .85); } else if (i % 4 === 1) { c.moveTo(x - r, y); c.quadraticCurveTo(x, y - r * .95, x + r, y); c.quadraticCurveTo(x, y + r * .95, x - r, y); c.moveTo(x, y - r * .3); c.lineTo(x, y + r * .3); } else if (i % 4 === 2) { c.moveTo(x, y + r); c.lineTo(x, y - r); for (const s of [-1, 1]) { c.moveTo(x, y + r * .3); c.lineTo(x + s * r * .7, y - r * .3); c.moveTo(x, y - r * .25); c.lineTo(x + s * r * .5, y - r * .8); } } else { c.moveTo(x - r, y - r * .4); for (let n = 0; n < 4; n++) { c.lineTo(x - r + r * .5 * (n + .5), y + r * .6); c.lineTo(x - r + r * .5 * (n + 1), y - r * .4); } }
  c.stroke(); c.restore();
}
const cbText = { hc: CB.k, bc: '#3b2614', hot: CB.r, fat: .025 };
STYLES.cabin = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 50 : W - w - 50;
    k.base(() => { oldCard(c, x, 60, w, 960, 5); put(c, k.card.title, x + w / 2, 166, F.serif, CB.k, { size: 88, max: w - 150, align: 'center', fat: .035 }); c.fillStyle = CB.k; rough(c, x + 62, 230, w - 124, 5, CB.k, 9, 1.4, 12); for (const d of [-1, 0, 1]) drop(c, x + w / 2 + d * 34, 960, 10); });
    column(k, x + 128, 274, w - 200, 640, { hf: F.serif, hs: 46, bf: F.sans, bs: 32, lh: 1.44, gap: 50, ic: 94 }, { ...cbText, headBox: (bx, by, bw, bh, i) => rune(c, i, bx - 42, by + bh * .56, 21) }, null, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = '#120c07'; c.fillRect(0, 0, W, H); const R = rnd(4); for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(74,44,22,${.3 + R() * .22})`; c.fillRect(0, i * 180 + 4, W, 172); for (let j = 0; j < 26; j++) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(R() * W, i * 180 + 8 + R() * 160, 160 + R() * 700, 1.5 + R() * 2); } } let g = c.createRadialGradient(960, 420, 0, 960, 420, 1050); g.addColorStop(0, 'rgba(233,132,58,.34)'); g.addColorStop(.5, 'rgba(120,50,14,.12)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); c.fillStyle = g; c.fillRect(0, 0, W, H); put(c, k.card.title, 960, 196, F.serif, '#f0b072', { size: 158, max: 1500, align: 'center', fat: .02, track: .06, paper: false }); });
    sheets(k, { top: 330, h: 690, g: 60, mx: 130, hs: [62, 50], bs: [42, 34], pad: 74, hf: F.serif, bf: F.sans, deg: [-3, .8, 3, -1], s: () => cbText, paper: (w, h, i) => { oldCard(c, 0, 0, w, h, i * 7 + 21); for (let n = 0; n <= i % 3; n++) drop(c, w - 62 - n * 28, 58, 9); rune(c, i, w - 72, h - 66, 20); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1280 / widthOf(c, t, F.serif(196))), w0 = widthOf(c, t, F.serif(196 * z)) + 260, b = two(k, r[1], F.serif, 76, w0 - 280), w = Math.max(w0, b.w + 280), h = r[1] ? 470 + b.e : 350;
    k.base(() => { const g = c.createRadialGradient(960, 540, 0, 960, 540, w * .72); g.addColorStop(0, 'rgba(20,8,2,.75)'); g.addColorStop(1, 'rgba(20,8,2,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); turned(c, 960, 540, -2, () => { oldCard(c, -w / 2, -h / 2, w, h, 41); put(c, t, 0, r[1] ? -52 - b.e / 2 : 4, F.serif, CB.k, { size: 196 * z, align: 'center', fat: .045 }); if (r[1]) { put(c, r[1], 0, 126, F.serif, CB.r, { size: b.size, align: 'center', fat: .03 }); rune(c, 0, -w / 2 + 92, 126, 30); rune(c, 3, w / 2 - 92, 126, 30); } }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 34, 1200), w = Math.max(wOf(c, k.card.title, F.serif(60), 1200), b.w) + 220, h = s ? 206 + b.e : 146, y = H - 110 - h;
    k.base(() => { oldCard(c, 82, y, w, h, 51); rune(c, 1, 158, y + h / 2, 28); put(c, k.card.title, 214, y + 76, F.serif, CB.k, { size: 60, max: 1200, fat: .035 }); if (s) put(c, s, 216, y + 140 + b.e / 2, F.sans, CB.r, { size: b.size }); });
  },
};
