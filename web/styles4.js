// 第四批風格：夜都秘會、美漫、賽博黃、水墨、戰術介面、塔羅、懸賞單、藍圖。圖形全部用程式畫，沒有使用任何遊戲素材。
Object.assign(STYLE_NAMES, { occult: '夜都秘會', comic: '美漫', cyber: '賽博黃', sumi: '水墨', hud: '戰術介面', tarot: '塔羅', wanted: '懸賞單', blueprint: '藍圖' });
PAPERS.push('comic', 'sumi', 'wanted');
const thin = z => F.sans(z, 400);
function rough(c, x, y, w, h, col, seed, amp = 5, step = 13) { // 手繪感的不規則邊
  const R = rnd(seed), p = [], go = (a, b, d, e) => { const n = Math.max(2, Math.hypot(d - a, e - b) / step | 0); for (let i = 0; i < n; i++) p.push([a + (d - a) * i / n + (R() - .5) * amp * 2, b + (e - b) * i / n + (R() - .5) * amp * 2]); };
  go(x, y, x + w, y); go(x + w, y, x + w, y + h); go(x + w, y + h, x, y + h); go(x, y + h, x, y); shape(c, p, col);
}
const ring = (c, x, y, r, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
const boxLine = (c, x, y, w, h, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, w, h); };
const wOf = (c, s, f, max) => Math.min(max, widthOf(c, s, f));

// ── 夜都秘會：1940 年代都會＋神祕學，奶油色紙板、墨綠黑、三色徽章 ──
const OC = { cream: '#ecdfc3', noir: '#10181a', tri: ['#dd8c2e', '#86b04a', '#a277d8'] };
function sigil(c, x, y, r, col, lw = 3) { // 自創的祕儀圓：雙環、三角、眼
  ring(c, x, y, r, col, lw); ring(c, x, y, r * .86, col, lw * .6);
  for (let i = 0; i < 24; i++) turned(c, x, y, i * 15, () => { c.fillStyle = col; c.fillRect(-lw * .4, -r, lw * .8, r * (i % 2 ? .07 : .14)); });
  for (const d of [-90, 90]) { const p = [0, 120, 240].map(a => { const q = (a + d) * Math.PI / 180; return [x + Math.cos(q) * r * .86, y + Math.sin(q) * r * .86]; }); shape(c, p, null, col, lw * .7); }
  c.lineWidth = lw; c.beginPath(); c.moveTo(x - r * .34, y); c.quadraticCurveTo(x, y - r * .3, x + r * .34, y); c.quadraticCurveTo(x, y + r * .3, x - r * .34, y); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r * .09, 0, 7); c.fill();
}
function medal(c, x, y, r, i) { // 三種屬性徽章
  c.fillStyle = OC.noir; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.fill(); c.fillStyle = OC.tri[i % 3]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); ring(c, x, y, r - 5, 'rgba(16,24,26,.55)', 2.5);
  const k = OC.noir; if (i % 3 === 0) { gem(c, x, y, r * .5, k); gem(c, x, y, r * .2, OC.tri[0]); } else if (i % 3 === 1) { c.fillStyle = k; c.fillRect(x - r * .14, y - r * .48, r * .28, r * .96); c.fillRect(x - r * .48, y - r * .14, r * .96, r * .28); } else { star(c, x, y, r * .58, k, 4, .34); }
}
function placard(c, s, x, y, w, h, size, seed, deg = -1.5) { turned(c, x, y, deg, () => { rough(c, -w / 2 + 10, -h / 2 + 12, w, h, OC.tri[0], seed + 1, 4); rough(c, -w / 2, -h / 2, w, h, OC.cream, seed, 4); boxLine(c, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 'rgba(16,24,26,.55)', 2.5); put(c, s, 0, 3, F.serif, OC.noir, { size, max: w - 60, align: 'center', fat: .035, track: .03, paper: true }); }); }
const ocText = { hc: OC.cream, bc: '#dcd8c4', hot: '#f0b35f', fat: .02 };
STYLES.occult = {
  panel(k) {
    const c = k.c, w = 610, x = k.left ? 50 : W - w - 50;
    k.base(() => {
      shadowed(c, 26, () => rough(c, x, 90, w, 930, OC.noir, 3, 6), 'rgba(0,0,0,.6)'); c.save(); c.beginPath(); c.rect(x + 8, 98, w - 16, 914); c.clip(); sigil(c, x + w - 90, 930, 260, 'rgba(134,176,74,.13)', 5); c.restore();
      boxLine(c, x + 18, 108, w - 36, 894, 'rgba(236,223,195,.28)', 2); placard(c, k.card.title, x + w / 2, 126, w - 90, 124, 74, 11); for (const s of [-1, 1]) medal(c, x + w / 2 + s * (w / 2 - 52), 128, 25, s < 0 ? 0 : 2);
    });
    column(k, x + 124, 240, w - 172, 730, { hf: F.serif, hs: 46, bf: thin, hotf: F.sans, bs: 33, lh: 1.44, gap: 50, ic: 96 }, { ...ocText, headBox: (bx, by, bw, bh, i) => medal(c, bx - 54, by + bh * .56, 31, i) }, y => { c.fillStyle = 'rgba(236,223,195,.2)'; c.fillRect(x + 124, y, w - 172, 1.5); }, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(12,19,21,.95)'; c.fillRect(0, 0, W, H); sigil(c, 960, 600, 520, 'rgba(134,176,74,.12)', 6); for (const s of [0, 1]) for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(30,48,50,${.95 - i * .1})`; const h = [330, 520, 250, 610, 400, 290, 470][i]; c.fillRect(s ? W - 60 - i * 62 : i * 62, H - h * .55, 56, h); } placard(c, k.card.title, 960, 210, wOf(c, k.card.title, F.serif(150), 1300) + 190, 230, 150, 21); });
    sheets(k, { top: 400, h: 600, g: 56, mx: 130, hs: [64, 52], bs: [44, 37], pad: 52, hf: F.serif, bf: thin, deg: [-1, .8, -.6, 1], s: () => ocText,
      paper: (w, h, i) => { shadowed(c, 20, () => rough(c, 0, 0, w, h, '#172224', i + 31, 5)); rough(c, 0, -4, w, 18, OC.tri[i % 3], i + 41, 3); boxLine(c, 14, 28, w - 28, h - 44, 'rgba(236,223,195,.22)', 2); medal(c, w - 54, 14, 36, i); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1240 / widthOf(c, t, F.serif(180))), w = widthOf(c, t, F.serif(180 * z)) * 1.05 + 200, b = two(k, r[1], F.serif, 76, 1200), y = r[1] ? 480 - b.e / 2 : 540;
    k.base(() => { c.fillStyle = 'rgba(16,24,26,.86)'; c.beginPath(); c.arc(960, y, 330, 0, 7); c.fill(); sigil(c, 960, y, 312, OC.tri[1], 6); placard(c, t, 960, y, w, 270, 180 * z, 51, -3); medal(c, 960 - w / 2 - 6, y + 34, 56, 0); medal(c, 960 + w / 2 + 6, y - 30, 56, 2);
      if (r[1]) turned(c, 960, y + 214 + b.e / 2, -1, () => { const q = b.w + 110; rough(c, -q / 2, -58 - b.e / 2, q, 116 + b.e, OC.noir, 55, 4); rough(c, -q / 2, 50 + b.e / 2, q, 9, OC.tri[2], 56, 2); put(c, r[1], 0, -2, F.serif, OC.cream, { size: b.size, align: 'center', fat: .03 }); }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, F.serif(60), 1200) * 1.04 + 130, b = two(k, s, z => F.sans(z, 900), 40, 1200), d = w * .0088, y = H - 250 - b.e - d; // 底牌斜 1 度，標題越長壓得越低
    k.base(() => { if (s) { const q = b.w + 100; rough(c, 130, y + 40, q, 100 + d + b.e, OC.noir, 62, 3); put(c, s, 186, y + 101 + d + b.e / 2, z => F.sans(z, 900), OC.cream, { size: b.size }); } placard(c, k.card.title, 130 + w / 2, y, w, 104, 60, 61, -1); medal(c, 122, y + 4, 44, 1); });
  },
};

// ── 美漫：粗黑框、速度線、黃色旁白框 ──
const CM = { y: '#ffd91f', r: '#e3262b', b: '#1f6fd1', k: '#111' };
function rays(c, x, y, r, n, a, b) { for (let i = 0; i < n; i++) { const p = i / n * Math.PI * 2, q = Math.PI / n; shape(c, [[x, y], [x + Math.cos(p - q / 2) * r, y + Math.sin(p - q / 2) * r], [x + Math.cos(p + q / 2) * r, y + Math.sin(p + q / 2) * r]], i % 2 ? a : b || a); } }
const framed = (c, x, y, w, h, col, lw = 8) => { c.fillStyle = CM.k; c.fillRect(x + 12, y + 12, w, h); c.fillStyle = col; c.fillRect(x, y, w, h); boxLine(c, x, y, w, h, CM.k, lw); };
const cmText = { hc: CM.k, bc: '#2a2a2a', hot: CM.r };
STYLES.comic = {
  panel(k) {
    const c = k.c, w = 590, x = k.left ? 56 : W - w - 56;
    k.base(() => { framed(c, x, 120, w, 880, '#fff', 9); c.save(); c.beginPath(); c.rect(x + 5, 125, w - 10, 870); c.clip(); dots(c, x, 640, w, 360, '#bcd8f7', 24, (u, v) => u * .6 + v * .8 - .5); c.restore(); turned(c, x + w / 2 - 20, 118, -3, () => { framed(c, -w / 2 - 14, -58, w - 60, 116, CM.y); put(c, k.card.title, -40, 4, heavy, CM.k, { size: 78, max: w - 130, align: 'center', slant: .1 }); }); });
    column(k, x + 48, 224, w - 96, 740, { hf: heavy, hs: 46, bf: F.sans, bs: 34, lh: 1.42, gap: 44, ic: 104 }, { ...cmText, headBox: (bx, by, bw, bh, i) => { c.fillStyle = [CM.r, CM.b, CM.y][i % 3]; c.fillRect(bx, by + bh - 9, bw, 9); } }, null, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = CM.b; c.fillRect(0, 0, W, H); rays(c, 960, 620, 1400, 40, '#2f83e8', CM.b); dots(c, 0, 560, W, 520, '#174f9c', 30, (u, v) => v * 1.2 - .1); turned(c, 960, 190, -2, () => { const w = wOf(c, k.card.title, heavy(150), 1400) + 150; framed(c, -w / 2, -105, w, 210, CM.y, 11); put(c, k.card.title, 0, 6, heavy, CM.k, { size: 150, max: 1400, align: 'center', slant: .1 }); }); });
    sheets(k, { top: 370, h: 620, g: 50, mx: 110, hs: [66, 54], bs: [45, 38], pad: 48, hf: heavy, bf: F.sans, deg: [-1.5, 1, -1, 1.4], s: () => cmText, paper: (w, h, i) => { framed(c, 0, 0, w, h, '#fff', 9); dots(c, 8, h * .6, w - 16, h * .4 - 8, ['#ffd0d0', '#cfe4ff', '#fff0a8'][i % 3], 22, (u, v) => u * .7 + v * .8 - .5); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', f = heavy, z = Math.min(1, 1200 / widthOf(c, t, f(210))), w = widthOf(c, t, f(210 * z)), b2 = two(k, r[1], f, 76, 1200), y = r[1] ? 490 - b2.e / 2 : 540;
    k.base(() => { const R = rnd(12), rr = [...Array(26)].map((_, i) => i % 2 ? .82 : 1.12 + R() * .2), b = q => rr.map((u, i) => { const a = i / 26 * Math.PI * 2; return [960 + Math.cos(a) * (w / 2 + 190) * u * q, y + Math.sin(a) * 265 * u * q]; });
      shape(c, b(1.05).map(([a, e]) => [a + 14, e + 16]), CM.k); shape(c, b(1.05), CM.r, CM.k, 10); shape(c, b(.92), CM.y, CM.k, 8); dots(c, 960 - w / 2 - 40, y - 130, w + 80, 260, '#ffb300', 24, (u, v) => .9 - Math.hypot(u - .5, v - .5) * 1.7);
      turned(c, 960, y, -5, () => { put(c, plain(t), 9, 13, f, CM.k, { size: 210 * z, align: 'center', slant: .12, stroke: .17, strokeColor: CM.k }); put(c, t, 0, 0, f, '#fff', { size: 210 * z, align: 'center', slant: .12, stroke: .13, strokeColor: CM.k }); });
      if (r[1]) turned(c, 1010, y + 236 + b2.e / 2, 1.5, () => { const q = b2.w + 90; framed(c, -q / 2, -58 - b2.e / 2, q, 116 + b2.e, '#fff'); put(c, r[1], 0, 3, f, CM.k, { size: b2.size, align: 'center' }); }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, heavy(62), 1300) + 90, b = two(k, s, F.sans, 36, 1300), y = H - 290 - b.e;
    k.base(() => { if (s) { const q = b.w + 64; framed(c, 124, y + 92, q, 66 + b.e, '#fff', 6); put(c, s, 156, y + 126 + b.e / 2, F.sans, CM.k, { size: b.size }); } turned(c, 90, y + 50, -1.5, () => { framed(c, 0, -50, w, 100, CM.y); put(c, k.card.title, 44, 3, heavy, CM.k, { size: 62, max: 1300, slant: .08 }); }); });
  },
};

// ── 賽博黃：警示黃、切角、條碼、切片錯位 ──
const CY = { y: '#f6e11a', k: '#0b0c0e', c: '#29e0e6', r: '#ff2f4e' };
const notch = (x, y, w, h, n) => [[x, y], [x + w - n, y], [x + w, y + n], [x + w, y + h], [x + n * 2.2, y + h], [x + n * 1.6, y + h - n * .6], [x, y + h - n * .6]];
const barcode = (c, x, y, w, h, col, seed) => { const R = rnd(seed); c.fillStyle = col; for (let p = 0; p < w;) { const q = 2 + (R() * 4 | 0) * 2; c.fillRect(x + p, y, q, h); p += q + 3 + R() * 7; } };
function hazard(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = CY.y; c.fillRect(x, y, w, h); for (let i = -h; i < w; i += 34) shape(c, [[x + i, y + h], [x + i + 17, y + h], [x + i + 17 + h, y], [x + i + h, y]], CY.k); c.restore(); }
function sliced(c, s, x, y, size, o, col) { // 字被切成三段、左右錯開
  const e = size * .75; [[-e, -size * .2, 0], [-size * .2, size * .08, size * .055], [size * .08, e, -size * .03]].forEach(([a, b, d]) => { c.save(); c.beginPath(); c.rect(x - 1500, y + a, 3000, b - a); c.clip(); if (d) { put(c, plain(s), x + d * 1.9, y, heavy, d > 0 ? CY.r : CY.c, { ...o, size }); } put(c, s, x + d, y, heavy, col, { ...o, size }); c.restore(); });
}
const cyText = { hc: CY.y, bc: '#d5d8dc', hot: CY.c };
STYLES.cyber = {
  panel(k) {
    const c = k.c, w = 610, x = k.left ? 40 : W - w - 40;
    k.base(() => { shape(c, notch(x, 90, w, 920, 44), 'rgba(11,12,14,.95)', CY.y, 3); shape(c, notch(x, 90, w - 60, 140, 40), CY.y); sliced(c, k.card.title, x + 40, 152, 82, { max: w - 170, paper: true }, CY.k); hazard(c, x + w - 210, 968, 170, 22); barcode(c, x + 116, 962, 170, 32, 'rgba(246,225,26,.8)', 4); });
    column(k, x + 66, 282, w - 118, 650, { hf: heavy, hs: 45, bf: F.sans, bs: 33, lh: 1.42, gap: 46, ic: 100 }, { ...cyText, headBox: (bx, by, bw, bh) => { c.fillStyle = CY.y; c.fillRect(bx - 30, by + bh * .2, 9, bh * .7); } }, y => { c.fillStyle = 'rgba(246,225,26,.25)'; c.fillRect(x + 66, y, w - 118, 2); }, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = CY.y; c.fillRect(0, 0, W, H); shape(c, [[0, 330], [1240, 330], [1310, 400], [W, 400], [W, H], [0, H]], CY.k); hazard(c, 1330, 356, W - 1330, 30); barcode(c, 1500, 90, 320, 90, CY.k, 8); put(c, 'UNIT 0417 / REV 03', 1500, 214, F.sans, CY.k, { size: 28, max: 320 }); sliced(c, k.card.title, 110, 180, 180, { max: 1300, paper: true }, CY.k); });
    sheets(k, { top: 440, h: 560, g: 40, mx: 110, hs: [64, 52], bs: [44, 37], pad: 48, hf: heavy, bf: F.sans, deg: [0, 0, 0, 0], s: () => cyText, paper: (w, h, i) => { shape(c, notch(0, 0, w, h, 34), '#17191d', i % 2 ? CY.c : CY.y, 3); c.fillStyle = i % 2 ? CY.c : CY.y; c.fillRect(0, 0, 120, 9); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1340 / widthOf(c, t, heavy(200))), w = widthOf(c, t, heavy(200 * z)) + 170, x = 960 - w / 2, b = two(k, r[1], heavy, 74, 1200), y = r[1] ? 350 - b.e / 2 : 410;
    k.base(() => { shape(c, notch(x + 18, y + 18, w, 262, 50), CY.r); shape(c, notch(x - 14, y - 12, w, 262, 50), CY.c); shape(c, notch(x, y, w, 262, 50), CY.y); sliced(c, t, 960, y + 122, 200 * z, { align: 'center', paper: true }, CY.k); hazard(c, x + w - 330, y + 236, 280, 20); if (r[1]) { const q = b.w + 100; shape(c, notch(980 - q / 2, y + 286, q, 116 + b.e, 24), CY.k, CY.y, 3); put(c, r[1], 980, y + 340 + b.e / 2, heavy, CY.y, { size: b.size, align: 'center' }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = wOf(c, k.card.title, heavy(62), 1300) + 130, b = two(k, s, F.sans, 36, 1300), y = H - 280 - b.e;
    k.base(() => { shape(c, notch(84, y - 6, w, 108, 26), CY.c); shape(c, notch(90, y, w, 108, 26), CY.y); sliced(c, k.card.title, 130, y + 48, 62, { max: 1300, paper: true }, CY.k); if (s) { const q = b.w + 80; c.fillStyle = CY.k; c.fillRect(130, y + 112, q, 60 + b.e); c.fillStyle = CY.y; c.fillRect(130, y + 112, 8, 60 + b.e); put(c, s, 166, y + 143 + b.e / 2, F.sans, '#fff', { size: b.size }); } });
  },
};

// ── 水墨：宣紙、直排標題、朱印 ──
const SU = { p: '#efe9da', k: '#1c1b1a', r: '#b3281e' };
function washi(c, x, y, w, h, seed) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = SU.p; c.fillRect(x, y, w, h); const R = rnd(seed); for (let i = 0; i < w * h / 5200; i++) { c.strokeStyle = `rgba(140,120,84,${.1 + R() * .16})`; c.lineWidth = 1 + R(); const a = x + R() * w, b = y + R() * h; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + R() * 30, b + R() * 20 - 10, a + 20 + R() * 40, b + R() * 24 - 12); c.stroke(); } c.restore(); }
function peaks(c, x, y, w, h, seed) { for (let l = 0; l < 3; l++) { const R = rnd(seed + l), p = [[x, y + h]]; for (let i = 0; i <= 14; i++) p.push([x + w * i / 14, y + h * (.15 + l * .24) + Math.abs(Math.sin(i * 1.3 + l * 2)) * h * .3 + R() * h * .12]); p.push([x + w, y + h]); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(40,44,46,${.2 + l * .16})`); g.addColorStop(1, 'rgba(40,44,46,0)'); shape(c, p, g); } }
const seal = (c, s, x, y, z) => turned(c, x, y, -3, () => { rough(c, -z / 2, -z / 2, z, z, SU.r, 5, 2.5, 9); put(c, [...plain(s)].find(q => /\S/.test(q)) || '印', 0, 2, F.serif, SU.p, { size: z * .66, align: 'center', fat: .03 }); });
function vertical(c, s, x, y, size, maxH) { const cs = chars(s).filter(q => q.ch.trim()), z = Math.min(size, maxH / (cs.length * 1.14)); cs.forEach((q, i) => put(c, rich([q]), x, y + z * (.57 + i * 1.14), F.serif, SU.k, { size: z, align: 'center', fat: .045 })); return cs.length * z * 1.14; }
const suText = { hc: SU.k, bc: '#46433e', hot: SU.r, fat: .02 };
STYLES.sumi = {
  panel(k) {
    const c = k.c, w = 680, x = k.left ? 0 : W - w, tx = k.left ? 92 : W - 92;
    k.base(() => { washi(c, x, 0, w, H, 3); peaks(c, x, 760, w, 320, 5); c.fillStyle = SU.k; c.fillRect(k.left ? w - 6 : x, 0, 6, H); const h = vertical(c, k.card.title, tx, 90, 108, 640); seal(c, k.card.title, tx, 90 + h + 64, 70); });
    column(k, (k.left ? 190 : x + 50), 100, 440, 860, { hf: F.serif, hs: 48, bf: F.sans, bs: 33, lh: 1.48, gap: 56, ic: 100 }, suText, y => { c.fillStyle = 'rgba(28,27,26,.3)'; c.fillRect(k.left ? 190 : x + 50, y, 440, 1.5); }, .3);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { washi(c, 0, 0, W, H, 7); peaks(c, 0, 560, W, 520, 11); c.fillStyle = SU.r; c.beginPath(); c.arc(330, 250, 118, 0, 7); c.fill(); const h = vertical(c, k.card.title, W - 190, 90, 176, 770); seal(c, k.card.title, W - 190, 90 + h + 74, 92); c.fillStyle = 'rgba(28,27,26,.35)'; c.fillRect(W - 330, 90, 2, 900); });
    grid(k, 120, 330, W - 520, 520, 80, { hf: F.serif, hs: 66, bf: F.sans, bs: 43, lh: 1.52, gap: 0, ic: 160 }, suText);
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, F.serif(190))), w0 = widthOf(c, t, F.serif(190 * z)) + 260, b = two(k, r[1], F.serif, 74, w0 - 260, .06), w = Math.max(w0, b.w + 260), h = r[1] ? 470 + b.e : 350, y = 540 - h / 2;
    k.base(() => shadowed(c, 26, () => { washi(c, 960 - w / 2, y, w, h, 13); c.shadowColor = 'transparent'; peaks(c, 960 - w / 2, y + h * .45, w, h * .55, 15); for (const s of [0, 1]) { c.fillStyle = '#4a2f22'; c.fillRect(960 - w / 2 + (s ? w - 8 : -20), y - 16, 28, h + 32); } put(c, t, 960, y + (r[1] ? 176 : h / 2), F.serif, SU.k, { size: 190 * z, align: 'center', fat: .05 }); if (r[1]) put(c, r[1], 960, y + 366 + b.e / 2, F.serif, '#46433e', { size: b.size, align: 'center', track: .06 }); seal(c, t, 960 + w / 2 - 84, y + h - 80, 78); }));
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 35, 1200), w = Math.max(wOf(c, k.card.title, F.serif(62), 1200), b.w) + 220, h = s ? 180 + b.e : 116, y = H - 130 - h;
    k.base(() => shadowed(c, 20, () => { washi(c, 90, y, w, h, 17); c.shadowColor = 'transparent'; c.fillStyle = SU.k; c.fillRect(90, y, 8, h); seal(c, k.card.title, 156, y + 60, 72); put(c, k.card.title, 220, y + 62, F.serif, SU.k, { size: 62, max: 1200, fat: .035 }); if (s) put(c, s, 222, y + 138 + b.e / 2, F.sans, '#46433e', { size: b.size }); }));
  },
};

// ── 戰術介面：細線、角括號、刻度 ──
const HD = { o: '#ffa23e', w: '#eaf1f2', d: 'rgba(7,13,17,.84)', l: 'rgba(200,220,224,.38)' };
function brackets(c, x, y, w, h, col, lw = 4, n = 34) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const [a, b, i, j] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { c.moveTo(a + i * n, b); c.lineTo(a, b); c.lineTo(a, b + j * n); } c.stroke(); }
const ruler = (c, x, y, n, step, col, dir = 1) => { c.fillStyle = col; for (let i = 0; i < n; i++) c.fillRect(x, y + i * step, (i % 5 ? 10 : 22) * dir, 2); };
const hdText = { hc: HD.w, bc: '#a8b8bc', hot: HD.o };
STYLES.hud = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 56 : W - w - 56;
    k.base(() => { c.fillStyle = HD.d; c.fillRect(x, 100, w, 880); brackets(c, x, 100, w, 880, HD.w); ruler(c, k.left ? x + w + 12 : x - 12, 200, 41, 16, HD.l, k.left ? 1 : -1); c.fillStyle = HD.o; c.fillRect(x + 44, 144, 14, 58); put(c, k.card.title, x + 80, 175, F.sans, HD.w, { size: 60, max: w - 130, track: .08 }); c.fillStyle = HD.l; c.fillRect(x + 44, 232, w - 88, 2); c.fillStyle = HD.o; c.fillRect(x + 44, 230, 130, 6); });
    column(k, x + 80, 268, w - 126, 670, { hf: F.sans, hs: 42, bf: thin, hotf: F.sans, bs: 33, lh: 1.46, gap: 48, ic: 100 }, { ...hdText, headBox: (bx, by, bw, bh) => { boxLine(c, bx - 36, by + bh * .36, 18, 18, HD.o, 3); } }, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = 'rgba(7,13,17,.92)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(200,220,224,.07)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= W; i += 60) { c.moveTo(i, 0); c.lineTo(i, H); } for (let i = 0; i <= H; i += 60) { c.moveTo(0, i); c.lineTo(W, i); } c.stroke(); for (const r of [150, 210, 216, 300]) ring(c, 1620, 250, r, 'rgba(255,162,62,.24)', 2); shape(c, [[1620, 250], [1880, 100], [1912, 180]], 'rgba(255,162,62,.13)'); brackets(c, 70, 60, W - 140, H - 120, HD.w, 5, 60); c.fillStyle = HD.o; c.fillRect(140, 170, 22, 130); put(c, k.card.title, 200, 238, F.sans, HD.w, { size: 132, max: 1240, track: .08 }); ruler(c, 70, 340, 30, 16, HD.l); });
    sheets(k, { top: 400, h: 540, g: 44, mx: 140, hs: [58, 50], bs: [43, 36], pad: 46, hf: F.sans, bf: thin, deg: [0, 0, 0, 0], s: () => hdText, paper: (w, h) => { c.fillStyle = 'rgba(18,30,36,.9)'; c.fillRect(0, 0, w, h); brackets(c, 0, 0, w, h, HD.o, 4, 26); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', f = F.sans, z = Math.min(1, 1240 / (widthOf(c, t, f(170)) * 1.1)), w0 = widthOf(c, t, f(170 * z)) * 1.1 + 170, b = two(k, r[1], thin, 66, w0 - 100, .06), w = Math.max(w0, b.w + 100), h = r[1] ? 380 + b.e : 270, x = 960 - w / 2, y = 540 - h / 2;
    k.base(() => { c.fillStyle = HD.d; c.fillRect(x, y, w, h); brackets(c, x - 18, y - 18, w + 36, h + 36, HD.o, 7, 60); c.fillStyle = HD.w; for (const s of [-1, 1]) { c.fillRect(960 + s * (w / 2 + 40) - (s < 0 ? 130 : 0), 539, 130, 2); c.fillRect(959, 540 + s * (h / 2 + 40) - (s < 0 ? 80 : 0), 2, 80); } put(c, t, 960 + 6, y + (r[1] ? 146 : h / 2), f, HD.w, { size: 170 * z, align: 'center', track: .1 }); if (r[1]) { c.fillStyle = HD.o; c.fillRect(x + 50, y + 252, w - 100, 3); put(c, r[1], 960, y + 314 + b.e / 2, thin, HD.o, { size: b.size, align: 'center', track: .06 }); } });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 35, 1200), w = Math.max(wOf(c, k.card.title, F.sans(58), 1200) * 1.07, b.w) + 120, h = s ? 164 + b.e : 104, y = H - 140 - h;
    k.base(() => { c.fillStyle = HD.d; c.fillRect(96, y, w, h); brackets(c, 96, y, w, h, HD.w, 4, 24); c.fillStyle = HD.o; c.fillRect(124, y + 28, 11, 50); put(c, k.card.title, 158, y + 54, F.sans, HD.w, { size: 58, max: 1200, track: .06 }); if (s) put(c, s, 158, y + 124 + b.e / 2, thin, HD.o, { size: b.size }); });
  },
};

// ── 塔羅：夜空藍、奶油雙框、日月 ──
const TA = { n: '#1b1d3f', c: '#eedfb9', r: '#c4553f' };
function sun(c, x, y, r, col, face = TA.n) { for (let i = 0; i < 16; i++) turned(c, x, y, i * 22.5, () => i % 2 ? (c.fillStyle = col, c.fillRect(-2.5, -r * 1.72, 5, r * .52)) : shape(c, [[-r * .17, -r * 1.14], [0, -r * 1.85], [r * .17, -r * 1.14]], col)); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); ring(c, x, y, r * .82, face, 2); c.strokeStyle = face; c.lineWidth = r * .07; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * .32, y - r * .02, r * .15, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.arc(x, y + r * .16, r * .3, .35, Math.PI - .35); c.stroke(); }
const moon = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, .9, Math.PI * 2 - .9); c.arc(x + r * .52, y, r * .78, Math.PI * 2 - 1.42, 1.42, true); c.fill(); };
function skyDots(c, x, y, w, h, n, seed) { const R = rnd(seed); for (let i = 0; i < n; i++) star(c, x + R() * w, y + R() * h, 3 + R() * 8, `rgba(238,223,185,${.25 + R() * .5})`, 4, .3); }
function tarotFrame(c, x, y, w, h) { c.fillStyle = TA.c; c.beginPath(); c.roundRect(x, y, w, h, 26); c.fill(); c.fillStyle = TA.n; c.beginPath(); c.roundRect(x + 16, y + 16, w - 32, h - 32, 16); c.fill(); c.strokeStyle = TA.c; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 28, y + 28, w - 56, h - 56, 10); c.stroke(); for (const [a, b] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) star(c, x + a, y + b, 17, TA.c, 4, .35); }
const taText = { hc: TA.c, bc: '#c3c0cf', hot: '#f3a77d', align: 'center' };
STYLES.tarot = {
  panel(k) {
    const c = k.c, w = 590, x = k.left ? 54 : W - w - 54;
    k.base(() => { shadowed(c, 28, () => tarotFrame(c, x, 44, w, 992)); tarotFrame(c, x, 44, w, 992); skyDots(c, x + 50, 90, w - 100, 190, 16, 4); sun(c, x + w / 2, 168, 46, TA.c); moon(c, x + 104, 164, 30, TA.c); moon(c, x + w - 118, 164, 30, TA.c); put(c, k.card.title, x + w / 2, 316, F.serif, TA.c, { size: 70, max: w - 130, align: 'center', track: .08 }); });
    column(k, x + 62, 384, w - 124, 590, { hf: F.serif, hs: 44, bf: thin, hotf: F.sans, bs: 32, lh: 1.42, gap: 42, ic: 90, top: true }, taText, y => { c.fillStyle = 'rgba(238,223,185,.3)'; c.fillRect(x + 160, y, w - 320, 1.5); star(c, x + w / 2, y, 9, TA.c, 4, .35); }, .4);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { c.fillStyle = '#121430'; c.fillRect(0, 0, W, H); skyDots(c, 0, 0, W, H, 110, 9); sun(c, 960, 34, 58, TA.c, '#121430'); put(c, k.card.title, 960, 236, F.serif, TA.c, { size: 124, max: 1400, align: 'center', track: .12 }); moon(c, 250, 220, 74, TA.c); c.save(); c.translate(1670, 220); c.scale(-1, 1); moon(c, 0, 0, 74, TA.c); c.restore(); });
    sheets(k, { top: 350, h: 660, g: 60, mx: 170, hs: [60, 48], bs: [42, 34], pad: 62, hf: F.serif, bf: thin, deg: [-2, 0, 2, 0], s: () => taText, paper: (w, h, i) => { tarotFrame(c, 0, 0, w, h); if (h > 330) [() => sun(c, w / 2, 0, 34, TA.c), () => moon(c, w / 2 - 4, 0, 40, TA.c), () => star(c, w / 2, 0, 50, TA.c, 8, .4)][i % 3](); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1260 / (widthOf(c, t, F.serif(170)) * 1.08)), w0 = widthOf(c, t, F.serif(170 * z)) * 1.08 + 260, b = two(k, r[1], F.serif, 68, w0 - 160, .06), w = Math.max(w0, b.w + 160), h = r[1] ? 400 + b.e : 290, y = 560 - h / 2;
    k.base(() => { for (let i = 0; i < 19; i++) turned(c, 960, y + 10, -90 + i * 10, () => shape(c, [[-9, -120], [0, i % 2 ? -205 : -265], [9, -120]], TA.c)); c.fillStyle = TA.n; c.beginPath(); c.arc(960, y + 10, 118, 0, 7); c.fill(); ring(c, 960, y + 10, 110, TA.c, 5); tarotFrame(c, 960 - w / 2, y, w, h); put(c, t, 960, y + (r[1] ? 156 : h / 2), F.serif, TA.c, { size: 170 * z, align: 'center', track: .07 }); if (r[1]) put(c, r[1], 960, y + 306 + b.e / 2, F.serif, '#f3a77d', { size: b.size, align: 'center', track: .06 }); moon(c, 960 - w / 2 + 92, y + h / 2, 32, TA.c); star(c, 960 + w / 2 - 88, y + h / 2, 34, TA.c, 8, .4); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 34, 1200), w = Math.max(wOf(c, k.card.title, F.serif(56), 1200) * 1.06, b.w) + 240, h = s ? 196 + b.e : 136, y = H - 110 - h;
    k.base(() => { tarotFrame(c, 84, y, w, h); sun(c, 164, y + h / 2, 25, TA.c); put(c, k.card.title, 236, y + 70, F.serif, TA.c, { size: 56, max: 1200, track: .05 }); if (s) put(c, s, 238, y + 134 + b.e / 2, thin, '#d2cedb', { size: b.size }); });
  },
};

// ── 懸賞單：牛皮紙、木刻粗字、釘子 ──
const WA = { p: '#dcbc8a', k: '#33200f', r: '#8f2516' };
function kraft(c, x, y, w, h, seed) { shadowed(c, 26, () => rough(c, x, y, w, h, '#8a6433', seed, 6, 15), 'rgba(0,0,0,.6)'); rough(c, x + 5, y + 5, w - 10, h - 10, WA.p, seed + 1, 5, 15); c.save(); c.beginPath(); c.rect(x + 8, y + 8, w - 16, h - 16); c.clip(); const R = rnd(seed + 2); for (let i = 0; i < 9; i++) { const a = x + R() * w, b = y + R() * h, r = 40 + R() * 130, g = c.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(120,78,30,.2)'); g.addColorStop(1, 'rgba(120,78,30,0)'); c.fillStyle = g; c.fillRect(a - r, b - r, r * 2, r * 2); } for (const v of [.33, .66]) { c.fillStyle = 'rgba(90,58,22,.2)'; c.fillRect(x, y + h * v, w, 2); } c.restore(); }
const nail = (c, x, y) => { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 4, y + 6, 12, 0, 7); c.fill(); c.fillStyle = '#4b4a48'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.fillStyle = '#9b9893'; c.beginPath(); c.arc(x - 3, y - 4, 4, 0, 7); c.fill(); };
const waText = { hc: WA.k, bc: '#573c20', hot: WA.r, fat: .025 };
STYLES.wanted = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 56 : W - w - 56;
    k.base(() => turned(c, x + w / 2, 540, 1, () => { c.translate(-x - w / 2, -540); kraft(c, x, 60, w, 960, 5); nail(c, x + w / 2, 88); put(c, k.card.title, x + w / 2, 186, F.serif, WA.k, { size: 106, max: w - 90, align: 'center', fat: .035 }); c.fillStyle = WA.k; c.fillRect(x + 46, 262, w - 92, 7); c.fillRect(x + 46, 274, w - 92, 2); for (const s of [-1, 1]) star(c, x + w / 2 + s * 0, 268, 21, WA.r); }));
    column(k, x + 54, 312, w - 108, 660, { hf: F.serif, hs: 48, bf: F.sans, bs: 33, lh: 1.44, gap: 46, ic: 100 }, waText, y => { c.fillStyle = 'rgba(51,32,15,.35)'; c.fillRect(x + 54, y, w - 108, 2); }, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { for (let i = 0; i < 9; i++) { c.fillStyle = ['#3a2819', '#432f1e', '#352416'][i % 3]; c.fillRect(0, i * 120, W, 120); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, i * 120, W, 4); const R = rnd(i + 3); for (let j = 0; j < 7; j++) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(R() * W, i * 120 + 14 + R() * 90, 200 + R() * 500, 2); } } const w = wOf(c, k.card.title, F.serif(160), 1400) + 200; turned(c, 960, 200, -1, () => { kraft(c, -w / 2, -118, w, 236, 21); put(c, k.card.title, 0, 4, F.serif, WA.k, { size: 160, max: 1400, align: 'center', fat: .035 }); nail(c, -w / 2 + 36, -86); nail(c, w / 2 - 36, -86); }); });
    sheets(k, { top: 370, h: 640, g: 54, mx: 120, hs: [66, 54], bs: [44, 37], pad: 56, hf: F.serif, bf: F.sans, deg: [-1.8, 1.1, -.9, 1.6], s: () => waText, paper: (w, h, i) => { kraft(c, 0, 0, w, h, i * 7 + 31); nail(c, w / 2, 26); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1340 / widthOf(c, t, F.serif(210))), w0 = widthOf(c, t, F.serif(210 * z)) + 200, b = two(k, r[1], F.serif, 74, w0 - 170), w = Math.max(w0, b.w + 170), h = r[1] ? 480 + b.e : 340;
    k.base(() => turned(c, 960, 540, -2.5, () => { kraft(c, -w / 2, -h / 2, w, h, 41); boxLine(c, -w / 2 + 28, -h / 2 + 28, w - 56, h - 56, WA.k, 5); put(c, t, 0, r[1] ? -62 - b.e / 2 : 6, F.serif, WA.k, { size: 210 * z, align: 'center', fat: .04 }); if (r[1]) { c.fillStyle = WA.r; c.fillRect(-w / 2 + 60, 78 - b.e / 2, w - 120, 108 + b.e); put(c, r[1], 0, 134, F.serif, '#f3e2bd', { size: b.size, align: 'center', fat: .04 }); } nail(c, -w / 2 + 30, -h / 2 + 30); nail(c, w / 2 - 30, -h / 2 + 30); }));
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, F.sans, 35, 1200), w = Math.max(wOf(c, k.card.title, F.serif(62), 1200), b.w) + 150, h = s ? 186 + b.e : 122, y = H - 120 - h;
    k.base(() => turned(c, 90 + w / 2, y + h / 2, -1, () => { kraft(c, -w / 2, -h / 2, w, h, 51); put(c, k.card.title, -w / 2 + 84, -h / 2 + 64, F.serif, WA.k, { size: 62, max: 1200, fat: .03 }); if (s) put(c, s, -w / 2 + 86, -h / 2 + 138 + b.e / 2, F.sans, WA.r, { size: b.size }); nail(c, -w / 2 + 40, -h / 2 + 62); }));
  },
};

// ── 藍圖：工程方格、尺寸線、虛線框 ──
const BP = { b: '#17488c', w: '#f2f7ff', l: 'rgba(214,230,255,.7)' };
function plot(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = BP.b; c.fillRect(x, y, w, h); for (const [s, a] of [[24, .1], [120, .24]]) { c.fillStyle = `rgba(214,230,255,${a})`; for (let i = 0; i < w; i += s) c.fillRect(x + i, y, 1.5, h); for (let i = 0; i < h; i += s) c.fillRect(x, y + i, w, 1.5); } c.restore(); boxLine(c, x + 14, y + 14, w - 28, h - 28, BP.l, 2.5); }
function dim(c, x0, x1, y, s) { c.fillStyle = BP.l; c.fillRect(x0, y - 1, x1 - x0, 2); for (const [x, d] of [[x0, 1], [x1, -1]]) { shape(c, [[x, y], [x + d * 18, y - 6], [x + d * 18, y + 6]], BP.l); c.fillRect(x - 1, y - 14, 2, 28); } if (s) { const w = widthOf(c, s, F.sans(24)) + 24; c.fillStyle = BP.b; c.fillRect((x0 + x1 - w) / 2, y - 16, w, 32); put(c, s, (x0 + x1) / 2, y, F.sans, BP.l, { size: 24, align: 'center' }); } }
const dash = (c, x, y, w, h) => { c.save(); c.setLineDash([14, 9]); boxLine(c, x, y, w, h, BP.l, 2.5); c.restore(); };
const bpText = { hc: BP.w, bc: '#c9dbf7', hot: '#ffe27a' };
STYLES.blueprint = {
  panel(k) {
    const c = k.c, w = 610, x = k.left ? 46 : W - w - 46;
    k.base(() => { shadowed(c, 24, () => { c.fillStyle = BP.b; c.fillRect(x, 60, w, 960); }); plot(c, x, 60, w, 960); put(c, k.card.title, x + 52, 158, F.sans, BP.w, { size: 80, max: w - 110 }); dim(c, x + 52, x + w - 52, 232, `${plain(k.card.title).length * 100} mm`); });
    column(k, x + 90, 286, w - 144, 690, { hf: F.sans, hs: 44, bf: thin, hotf: F.sans, bs: 33, lh: 1.44, gap: 48, ic: 100 }, { ...bpText, headBox: (bx, by, bw, bh) => { ring(c, bx - 28, by + bh * .55, 12, BP.w, 3); c.fillStyle = BP.w; c.fillRect(bx - 46, by + bh * .55 - 1, 36, 2); c.fillRect(bx - 29, by + bh * .55 - 18, 2, 36); } }, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => { plot(c, 0, 0, W, H); for (const r of [150, 118, 60]) ring(c, 1640, 230, r, BP.l, 2.5); for (let i = 0; i < 12; i++) turned(c, 1640, 230, i * 30, () => boxLine(c, -16, -178, 32, 30, BP.l, 2.5)); c.fillStyle = BP.l; c.fillRect(1430, 229, 420, 1.5); c.fillRect(1639, 40, 1.5, 380); put(c, k.card.title, 110, 210, F.sans, BP.w, { size: 160, max: 1260 }); dim(c, 110, 110 + wOf(c, k.card.title, F.sans(160), 1260), 330, 'SCALE 1:1'); });
    sheets(k, { top: 410, h: 580, g: 50, mx: 110, hs: [64, 52], bs: [44, 37], pad: 48, hf: F.sans, bf: thin, deg: [0, 0, 0, 0], s: () => bpText, paper: (w, h) => { c.fillStyle = 'rgba(12,42,88,.75)'; c.fillRect(0, 0, w, h); dash(c, 0, 0, w, h); for (const [a, b] of [[0, 0], [w, 0], [0, h], [w, h]]) { c.fillStyle = BP.w; c.fillRect(a - 7, b - 7, 14, 14); } } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, heavy(190))), w0 = widthOf(c, t, heavy(190 * z)) + 200, b = two(k, r[1], F.sans, 72, w0 - 120), w = Math.max(w0, b.w + 120), h = r[1] ? 470 + b.e : 370, x = 960 - w / 2, y = 540 - h / 2;
    k.base(() => { plot(c, x, y, w, h); put(c, t, 960, y + 160, heavy, BP.b, { size: 190 * z, align: 'center', stroke: .045, strokeColor: BP.w }); const tw = widthOf(c, t, heavy(190 * z)) / 2; dash(c, 960 - tw - 24, y + 48, tw * 2 + 48, 224); dim(c, 960 - tw - 24, 960 + tw + 24, y + 306, '100 %'); if (r[1]) put(c, r[1], 960, y + 384 + b.e / 2, F.sans, BP.w, { size: b.size, align: 'center' }); });
  },
  bar(k) {
    const c = k.c, s = sub(k), b = two(k, s, thin, 35, 1200), w = Math.max(wOf(c, k.card.title, F.sans(58), 1200), b.w) + 110, h = s ? 180 + b.e : 120, y = H - 130 - h;
    k.base(() => { plot(c, 90, y, w, h); put(c, k.card.title, 138, y + 62, F.sans, BP.w, { size: 58, max: 1200 }); if (s) { c.fillStyle = BP.l; c.fillRect(138, y + 104, w - 96, 1.5); put(c, s, 138, y + 138 + b.e / 2, thin, '#dce8fb', { size: b.size }); } });
  },
};
