// 第二批風格：物品框（裝飾藝術框）、龐克拼貼、油墨遠征、怪盜紅黑。圖形全部用程式畫，沒有使用任何遊戲素材。
const rnd = seed => { let a = (seed * 7919 + 13) % 233280; return () => (a = (a * 9301 + 49297) % 233280) / 233280; };
function shape(c, pts, fill, stroke, lw) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'miter'; c.stroke(); } }
function turned(c, x, y, deg, fn) { c.save(); c.translate(x, y); c.rotate(deg * Math.PI / 180); fn(); c.restore(); }
function dots(c, x, y, w, h, col, step, size) { // 網點；size(u,v) 回傳 0～1
  c.fillStyle = col; c.beginPath();
  for (let r = 0, py = y; py < y + h; py += step * .5, r++) for (let px = x + (r % 2) * step / 2; px < x + w; px += step) {
    const q = Math.max(0, Math.min(1, size((px - x) / w, (py - y) / h))) * step * .42; if (q > .8) { c.moveTo(px + q, py); c.arc(px, py, q, 0, 7); }
  }
  c.fill();
}
function star(c, x, y, r, col, n = 5, inner = .45, rot = -90) { const p = []; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r * inner : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } shape(c, p, col); }

// ── 物品框：裝飾藝術風的切角框 ──
const BRASS = '#a5784c', BRASS_D = '#5d4430';
function deco(c, x, y, w, h, title, z = 1) {
  const n = 26 * z, cut = d => [[x + n + d, y + d], [x + w - n - d, y + d], [x + w - d, y + n + d], [x + w - d, y + h - n - d], [x + w - n - d, y + h - d], [x + n + d, y + h - d], [x + d, y + h - n - d], [x + d, y + n + d]];
  const hh = 104 * z, cx = x + w / 2;
  shadowed(c, 26, () => shape(c, cut(0), '#0d0e0d'), 'rgba(0,0,0,.7)');
  c.save(); shape(c, cut(0)); c.clip();
  c.fillStyle = '#231712'; c.fillRect(x, y, w, hh);
  c.strokeStyle = 'rgba(165,120,76,.26)'; c.lineWidth = 2 * z; c.beginPath(); // 標題後面的放射線
  for (let a = -90; a <= 90; a += 7.5) { const r = a * Math.PI / 180; c.moveTo(cx + Math.sin(r) * 60 * z, y + hh - Math.cos(r) * 60 * z); c.lineTo(cx + Math.sin(r) * w, y + hh - Math.cos(r) * w); } c.stroke();
  c.fillStyle = BRASS; c.fillRect(x, y + hh, w, 3 * z); c.fillStyle = BRASS_D; c.fillRect(x, y + hh + 7 * z, w, 1.5 * z); c.restore();
  shape(c, cut(1), null, BRASS, 3 * z); shape(c, cut(9 * z), null, BRASS_D, 1.5 * z);
  for (const [px, py, a] of [[x, y, 0], [x + w, y, 90], [x + w, y + h, 180], [x, y + h, 270]]) turned(c, px, py, a, () => { // 四角扇形
    c.strokeStyle = BRASS; c.lineWidth = 2.5 * z; for (const r of [30, 40, 50]) { c.beginPath(); c.arc(17 * z, 17 * z, r * z, .12, Math.PI / 2 - .12); c.stroke(); } gem(c, 19 * z, 19 * z, 9 * z, BRASS); });
  for (const s of [-1, 1]) { const ex = s < 0 ? x : x + w; for (let i = -3; i <= 3; i++) { c.fillStyle = BRASS; c.fillRect(ex + (s < 0 ? 14 : -14 - (22 - Math.abs(i) * 6)) * z, y + h / 2 + i * 9 * z, (22 - Math.abs(i) * 6) * z, 2.5 * z); } }
  gem(c, cx, y + hh + 2, 13 * z, '#231712', BRASS, 3 * z); gem(c, cx, y + h - 1, 12 * z, BRASS);
  const tw = put(c, title, cx, y + hh / 2 + 2, F.serif, '#eac9a2', { size: 50 * z, max: w - 210 * z, align: 'center', track: .06, stroke: .16, strokeColor: '#1a100b' });
  for (const s of [-1, 1]) gem(c, cx + s * (tw / 2 + 34 * z), y + hh / 2 + 2, 6 * z, BRASS);
}
function gem(c, x, y, r, fill, stroke, lw) { shape(c, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], fill, stroke, lw); }
function decoRule(c, x, y, w) { c.fillStyle = BRASS_D; c.fillRect(x - w / 2, y - 1, w / 2 - 16, 2); c.fillRect(x + 16, y - 1, w / 2 - 16, 2); gem(c, x, y, 6, BRASS); }
const itemText = { hc: '#a89c88', bc: '#9494f7', hot: '#f6f1e6', align: 'center' };
STYLES.item = {
  panel(k) {
    const c = k.c, w = 660, x = k.left ? 60 : W - w - 60, m = { hf: F.serif, hs: 34, bf: F.serif, bs: 36, lh: 1.45, gap: 48, ic: 100, top: true };
    const L = k.card.items.length ? stack(k, w - 110, 760, m) : { total: 0 }, h = L.total + 210, y = (H - h) / 2;
    k.base(() => deco(c, x, y, w, h, k.card.title));
    column(k, x + 55, y + 144, w - 110, L.total + 1, m, itemText, y => decoRule(c, x + w / 2, y, 380));
  },
  wide(k) {
    const c = k.c; k.base(() => { c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H); deco(c, 110, 150, W - 220, 780, k.card.title, 1.5); });
    grid(k, 200, 350, W - 400, 520, 100, { hf: F.serif, hs: 50, bf: F.serif, bs: 50, lh: 1.5, gap: 0, ic: 180 }, itemText, (x, y, h) => { c.fillStyle = BRASS_D; c.fillRect(x - 1, y + h * .15, 2, h * .28); c.fillRect(x - 1, y + h * .57, 2, h * .28); gem(c, x, y + h / 2, 9, BRASS); });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1300 / widthOf(c, t, F.serif(150))), w = widthOf(c, t, F.serif(150 * z)) * 1.06 + 260, h = 250, x = 960 - w / 2, y = r[1] ? 340 : 410;
    k.base(() => {
      shape(c, [[x - 40, y + h / 2], [x + 34, y], [x + w - 34, y], [x + w + 40, y + h / 2], [x + w - 34, y + h], [x + 34, y + h]], '#1d120d', BRASS, 6);
      shape(c, [[x - 18, y + h / 2], [x + 44, y + 16], [x + w - 44, y + 16], [x + w + 18, y + h / 2], [x + w - 44, y + h - 16], [x + 44, y + h - 16]], null, BRASS_D, 2);
      for (const s of [-1, 1]) { const ex = 960 + s * (w / 2 - 34); gem(c, ex, y + h / 2, 17, BRASS); for (let i = 1; i < 4; i++) { c.fillStyle = BRASS; c.fillRect(960 - 60 * i, y - 10 - i * 9, 120 * i, 3); c.fillRect(960 - 60 * i, y + h + 7 + i * 9, 120 * i, 3); } }
      put(c, t, 960, y + h / 2 + 4, F.serif, '#f3d9b8', { size: 150 * z, align: 'center', track: .06 });
      if (r[1]) put(c, r[1], 960, y + h + 112, F.serif, '#f6f1e6', { size: 78, max: 1500, align: 'center', stroke: .2, strokeColor: '#0d0e0d' });
    });
  },
  bar(k) {
    const c = k.c, t = k.card.title, s = sub(k), w = Math.min(1300, Math.max(widthOf(c, t, F.serif(50)) * 1.06 + 230, widthOf(c, s, F.serif(34)) + 130)), h = s ? 196 : 108, y = H - 130 - h;
    k.base(() => { deco(c, 80, y, w, h, t); if (s) put(c, s, 80 + w / 2, y + 150, F.serif, '#9494f7', { size: 34, max: w - 120, align: 'center' }); });
  },
};

// ── 龐克拼貼：撕紙、網點、套印偏移、麥克筆塗鴉 ──
const PK = ['#ffe03d', '#ff3d8b', '#28d3e8'];
function torn(c, x, y, w, h, col, seed, edge = '#f4f1ea') { // 撕開的紙，邊緣露出白色紙芯
  const mk = (d, sd) => { const R = rnd(sd), p = [], go = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 17 | 0); for (let i = 0; i < n; i++) { const o = d + (R() - .5) * 9; p.push([x0 + (x1 - x0) * i / n + nx * o, y0 + (y1 - y0) * i / n + ny * o]); } };
    go(x, y, x + w, y, 0, -1); go(x + w, y, x + w, y + h, 1, 0); go(x + w, y + h, x, y + h, 0, 1); go(x, y + h, x, y, -1, 0); return p; };
  if (edge) shape(c, mk(7, seed + 50), edge); shape(c, mk(0, seed), col);
}
function scrawl(c, pts, col, lw) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
function zig(c, x, y, w, col, lw, seed) { const R = rnd(seed), p = []; for (let i = 0; i < 3; i++) p.push([x + R() * 14 + (i % 2 ? w : 0), y + i * 9 + R() * 5]); scrawl(c, p, col, lw); }
const cross = (c, x, y, r, col, lw) => { scrawl(c, [[x - r, y - r], [x + r * .9, y + r]], col, lw); scrawl(c, [[x + r, y - r * .9], [x - r, y + r * .8]], col, lw); };
function misprint(c, s, x, y, size, max, align = 'center', main = '#fff') { // 套印沒對準
  const f = z => F.sans(z, 900), o = { size, max, align, slant: .06 }, p = plain(s);
  put(c, p, x - size * .055, y - size * .03, f, PK[2], o); put(c, p, x + size * .055, y + size * .04, f, PK[1], o); return put(c, s, x, y, f, main, { ...o, stroke: .07, strokeColor: '#101010' });
}
STYLES.punk = {
  panel(k) {
    const c = k.c, w = 600, x = k.left ? 46 : W - w - 46, m = { hf: s => F.sans(s, 900), hs: 46, bf: F.sans, bs: 34, lh: 1.42, gap: 40, ic: 104 };
    k.base(() => {
      turned(c, x + w / 2, 560, 2.4, () => torn(c, -w / 2 - 6, -478, w, 950, PK[1], 3)); turned(c, x + w / 2, 550, -2, () => torn(c, -w / 2, -476, w + 6, 950, PK[2], 5));
      torn(c, x, 86, w, 940, '#141414', 8); c.save(); c.beginPath(); c.rect(x, 86, w, 940); c.clip(); dots(c, x, 640, w, 390, '#2d2d2d', 22, (u, v) => v * 1.1 - (1 - u) * .35); c.restore();
      turned(c, x + w / 2, 128, -3, () => { torn(c, -w / 2 + 14, -64, w - 60, 138, PK[0], 12); dots(c, -w / 2 + 20, -58, w - 74, 126, '#f2b800', 15, u => u * 1.2 - .4); misprint(c, k.card.title, -22, 6, 88, w - 130); });
      cross(c, x + w - 44, 250, 17, PK[1], 9); zig(c, x + 330, 982, 190, PK[0], 8, 4);
    });
    let i = 0; column(k, x + 44, 246, w - 88, 700, m, { hc: '#101010', bc: '#f1efe9', hot: PK[0], headBox: (bx, by, bw, bh, n) => turned(c, bx + bw / 2, by + bh / 2, n % 2 ? 1.2 : -1.4, () => torn(c, -bw / 2 - 14, -bh / 2, bw + 30, bh, PK[(n + 2) % 3], n + 20, null)) }, null, .3);
  },
  wide(k) {
    const c = k.c, n = k.card.items.length;
    k.base(() => {
      c.fillStyle = 'rgba(17,17,17,.94)'; c.fillRect(0, 0, W, H); dots(c, 0, 0, W, H, '#262626', 30, (u, v) => .9 - Math.hypot(u - .1, v - 1) * .8);
      turned(c, 660, 190, -2.5, () => { torn(c, -580, -108, 1110, 220, PK[1], 31, null); torn(c, -560, -96, 1100, 200, PK[0], 32); dots(c, -550, -90, 1080, 190, '#f2b800', 22, u => u * 1.3 - .4); });
      turned(c, 640, 190, -2.5, () => misprint(c, k.card.title, 0, 6, 150, 980));
      scrawl(c, [[1330, 250], [1420, 120], [1450, 240], [1560, 100], [1590, 230], [1720, 90]], PK[2], 13); cross(c, 1800, 170, 34, PK[1], 15);
    });
    sheets(k, { top: 380, h: 600, g: 50, mx: 110, hs: [66, 54], bs: [46, 38], pad: 46, hf: s => F.sans(s, 900), bf: F.sans, s: i => ({ hc: '#101010', bc: '#2b2b2b', hot: '#e01f6b', headBox: (bx, by, bw, bh) => torn(c, bx - 12, by, bw + 28, bh, PK[(i + 2) % 3], i + 60, null) }),
      paper: (w, h, i) => { torn(c, 12, 14, w, h, PK[(i + 1) % 3], i + 70, null); torn(c, 0, 0, w, h, '#f4f1ea', i + 40, '#fff'); dots(c, 8, h * .55, w - 16, h * .45 - 8, '#dcd8cd', 18, (u, v) => u + v - .9); }, deg: [-1.6, 1.2, -.8, 1.5] });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', f = z => F.sans(z, 900), z = Math.min(1, 1360 / widthOf(c, t, f(190))), w = widthOf(c, t, f(190 * z)) + 150;
    k.base(() => turned(c, 960, r[1] ? 480 : 540, -3.5, () => {
      const R = rnd(9); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + R() * .2, q = 1 + R() * .12; scrawl(c, [[Math.cos(a) * (w / 2 + 50) * q, Math.sin(a) * 200 * q], [Math.cos(a) * (w / 2 + 130) * q, Math.sin(a) * 285 * q]], i % 3 ? '#fff' : PK[1], 11); }
      torn(c, -w / 2 + 16, -118, w, 262, PK[2], 81, null); torn(c, -w / 2 - 14, -146, w, 262, PK[1], 82, null); torn(c, -w / 2, -132, w, 262, PK[0], 83); dots(c, -w / 2 + 6, -126, w - 12, 250, '#f2b800', 24, u => u * 1.3 - .4);
      misprint(c, t, 0, 4, 190 * z, 1400); if (r[1]) turned(c, 60, 212, 2, () => { const q = Math.min(1200, widthOf(c, r[1], f(82))) + 70; torn(c, -q / 2, -62, q, 124, '#141414', 84); put(c, r[1], 0, 2, f, '#fff', { size: 82, max: 1200, align: 'center' }); });
    }));
  },
  bar(k) {
    const c = k.c, f = z => F.sans(z, 900), s = sub(k), w = Math.min(1200, widthOf(c, k.card.title, f(62))) + 90;
    k.base(() => turned(c, 90, H - 230, -2, () => { torn(c, 10, -46, w, 108, PK[1], 91, null); torn(c, -6, -58, w, 108, PK[2], 92, null); torn(c, 0, -52, w, 104, PK[0], 93); misprint(c, k.card.title, 42, 2, 62, 1200, 'left'); if (s) { const q = Math.min(1200, widthOf(c, s, F.sans(36))) + 56; torn(c, 30, 62, q, 60, '#141414', 94); put(c, s, 58, 93, F.sans, '#fff', { size: 36, max: 1200 }); } cross(c, w + 44, -20, 18, PK[1], 9); }));
  },
};
// 一張張紙卡的全螢幕排法（龐克、怪盜共用）
function sheets(k, o) {
  const n = k.card.items.length; if (!n) return;
  const cols = n < 4 ? n : Math.ceil(n / 2), rs = n < 4 ? 1 : 2, cw = (W - o.mx * 2 - o.g * (cols - 1)) / cols, m = { hf: o.hf, hs: o.hs[rs - 1], bf: o.bf, bs: o.bs[rs - 1], lh: 1.45, gap: 0, ic: 150, top: true, cols: true };
  const L = stack(k, cw - o.pad * 2, (o.h - o.g * (rs - 1)) / rs - o.pad * 2, m), bh = Math.max(L.total + o.pad * 2, rs > 1 ? 0 : 360), y0 = o.top + (o.h - bh * rs - o.g * (rs - 1)) / 2;
  L.list.forEach((b, i) => k.item(i, () => turned(k.c, o.mx + (i % cols) * (cw + o.g) + cw / 2, y0 + (i / cols | 0) * (bh + o.g) + bh / 2, o.deg[i % 4], () => { k.c.translate(-cw / 2, -bh / 2); o.paper(cw, bh, i); block(k, b, o.pad, (bh - b.h) / 2, m, o.s(i)); })));
}

// ── 油墨遠征：水墨暈染淡出、象牙白襯線字、細金屬線、零星花瓣 ──
const IVORY = '#efe8d9', INK = '13,13,16';
// 一片暈染：中間實、邊緣用柔軟的墨點化開，再刷掉幾道細細的飛白。fade 是四邊淡出的寬度 [左, 上, 右, 下]
function wash(c, x, y, w, h, fade, seed, a = .9) {
  const v = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = v.getContext('2d'), R = rnd(seed), [fl, ft, fr, fb] = fade;
  g.fillStyle = `rgb(${INK})`; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'destination-out';
  const soft = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 10; i++) { const p = i / 10; q.addColorStop(p, `rgba(0,0,0,${1 - p * p * (3 - 2 * p)})`); } g.fillStyle = q; if (y0 === y1) g.fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0), h); else g.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0)); };
  if (fl) soft(x, 0, x + fl, 0); if (fr) soft(x + w, 0, x + w - fr, 0); if (ft) soft(0, y, 0, y + ft); if (fb) soft(0, y + h, 0, y + h - fb);
  const dab = (px, py, r, k, op) => { g.globalCompositeOperation = op; const q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(${INK},${k})`); q.addColorStop(.6, `rgba(${INK},${k * .55})`); q.addColorStop(1, `rgba(${INK},0)`); g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); };
  for (const [on, at, d] of [[fl, x + fl * .62, -1], [fr, x + w - fr * .62, 1]]) if (on) {
    for (let i = 0; i < h / 26; i++) dab(at + (R() - .35) * on * .5 * d, y + (ft ? ft * .6 : 0) + R() * (h - (ft + fb) * .6), 40 + R() * Math.min(120, on * .45), .2 + R() * .3, 'source-over');
    for (let i = 0; i < h / 7; i++) { const l = on * (.25 + R() * .6), sx = at + (R() - .3) * on * .6 * d, sy = y + R() * h, q = g.createLinearGradient(sx - l / 2, 0, sx + l / 2, 0), k = .15 + R() * .4; q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, `rgba(0,0,0,${k})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = R() > .45 ? 'destination-out' : 'source-over'; g.fillStyle = q; g.fillRect(sx - l / 2, sy, l, 1 + R() * 2.4); }
  }
  c.save(); c.globalAlpha *= a; c.drawImage(v, 0, 0); c.restore();
}
function petals(c, list) { for (const [x, y, r, a] of list) turned(c, x, y, a, () => { const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#6d1620'); g.addColorStop(1, '#b63540'); c.fillStyle = g; c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * .5, -r * .7, r * .6, -r * .62, r, r * .08); c.bezierCurveTo(r * .4, r * .3, -r * .3, r * .5, -r, 0); c.fill(); c.strokeStyle = 'rgba(255,220,210,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * .8, 0); c.quadraticCurveTo(0, -r * .24, r * .85, r * .04); c.stroke(); }); }
function flourish(c, x, y, w, col = 'rgba(214,196,160,.85)') { // 新藝術風的捲線，線條由中間往外變細
  for (const s of [-1, 1]) {
    const g = c.createLinearGradient(x, 0, x + s * w / 2, 0); g.addColorStop(0, col); g.addColorStop(.7, col); g.addColorStop(1, 'rgba(214,196,160,0)'); c.strokeStyle = g; c.lineCap = 'round';
    c.lineWidth = 2; c.beginPath(); c.moveTo(x + s * 16, y); c.bezierCurveTo(x + s * w * .14, y - 12, x + s * w * .24, y + 10, x + s * w * .5, y); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + s * w * .12, y - 4); c.bezierCurveTo(x + s * w * .17, y - 24, x + s * w * .27, y - 22, x + s * w * .25, y - 10); c.bezierCurveTo(x + s * w * .24, y - 4, x + s * w * .2, y - 6, x + s * w * .21, y - 11); c.stroke();
    c.beginPath(); c.moveTo(x + s * w * .2, y + 5); c.bezierCurveTo(x + s * w * .26, y + 20, x + s * w * .34, y + 15, x + s * w * .32, y + 7); c.stroke();
  }
  gem(c, x, y, 7, null, col, 1.6); gem(c, x, y, 2.6, col);
}
const inkText = { hc: IVORY, bc: '#bdb7ab', hot: '#f1d9ae' };
const inkRule = (c, x, y, w) => { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(214,196,160,.55)'); g.addColorStop(1, 'rgba(214,196,160,0)'); c.fillStyle = g; c.fillRect(x + 14, y, w - 14, 1.2); gem(c, x + 4, y, 4, 'rgba(214,196,160,.8)'); };
STYLES.ink = {
  panel(k) {
    const c = k.c, w = 470, x = k.left ? 80 : W - w - 80, L = k.card.items.length ? stack(k, w, 640, INKP) : { total: 0 }, h = 170 + L.total, y = (H - h) / 2;
    k.base(() => {
      wash(c, k.left ? 0 : W - 820, 0, 820, H, k.left ? [0, 0, 420, 0] : [420, 0, 0, 0], 7, .86);
      put(c, k.card.title, x + w / 2, y + 44, F.serif, IVORY, { size: 64, max: w, align: 'center', track: .12 }); flourish(c, x + w / 2, y + 110, w * .94);
      petals(c, k.left ? [[x + w + 44, y + 8, 15, 35], [x + w + 86, y + 74, 9, 80]] : [[x - 44, y + 8, 15, 35], [x - 86, y + 74, 9, 80]]);
    });
    column(k, x, y + 160, w, L.total + 1, INKP, inkText, y => inkRule(c, x, y, w));
  },
  wide(k) {
    const c = k.c;
    k.base(() => {
      c.fillStyle = `rgba(${INK},.72)`; c.fillRect(0, 0, W, H); wash(c, 0, 0, W, H, [360, 0, 360, 0], 21, .8);
      const lit = c.createRadialGradient(960, 330, 0, 960, 330, 800); lit.addColorStop(0, 'rgba(150,132,104,.16)'); lit.addColorStop(1, 'rgba(150,132,104,0)'); c.fillStyle = lit; c.fillRect(0, 0, W, H);
      for (const [r, a, l] of [[430, .16, 1.5], [442, .1, 1], [500, .14, 1.5]]) ring(c, 960, 540, r, `rgba(214,196,160,${a})`, l);
      for (let i = 0; i < 120; i++) turned(c, 960, 540, i * 3, () => { c.fillStyle = 'rgba(214,196,160,.15)'; c.fillRect(-.7, -500, 1.4, i % 10 ? 10 : 34); }); for (let i = 0; i < 12; i++) turned(c, 960, 540, i * 30, () => gem(c, 0, -471, 5, 'rgba(214,196,160,.3)'));
      put(c, k.card.title, 960, 258, F.serif, IVORY, { size: 122, max: 1500, align: 'center', track: .16 }); flourish(c, 960, 372, 760);
      petals(c, [[300, 210, 20, 20], [372, 292, 11, 70], [1622, 846, 22, 40], [1548, 912, 11, 100]]);
    });
    grid(k, 190, 460, W - 380, 460, 120, { hf: F.serif, hs: 60, bf: thinSans, hotf: F.sans, bs: 43, lh: 1.55, gap: 0, ic: 170 }, { ...inkText, align: 'center' }, (x, y, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(214,196,160,0)'); g.addColorStop(.5, 'rgba(214,196,160,.4)'); g.addColorStop(1, 'rgba(214,196,160,0)'); c.fillStyle = g; c.fillRect(x, y, 1.4, h); gem(c, x + .7, y + h / 2, 6, 'rgba(214,196,160,.8)'); });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', z = Math.min(1, 1240 / (widthOf(c, t, F.serif(176)) * 1.1)), w = widthOf(c, t, F.serif(176 * z)) * 1.1, h = r[1] ? 470 : 340, y = 540 - h / 2;
    k.base(() => { wash(c, 960 - w / 2 - 330, y, w + 660, h, [400, 110, 400, 110], 33, .9); put(c, t, 960, y + (r[1] ? 176 : 156), F.serif, IVORY, { size: 176 * z, align: 'center', track: .1 }); flourish(c, 960, y + (r[1] ? 292 : 268), Math.min(760, w));
      if (r[1]) put(c, r[1], 960, y + 356, F.serif, '#cfc6b4', { size: 60, max: w + 60, align: 'center', track: .14 });
      petals(c, [[960 - w / 2 - 74, y + 96, 20, 25], [960 - w / 2 - 128, y + 160, 11, 80], [960 + w / 2 + 84, y + h - 110, 16, -35]]); });
  },
  bar(k) {
    const c = k.c, s = sub(k), w = Math.max(widthOf(c, k.card.title, F.serif(58)) * 1.08, widthOf(c, s, F.sans(35, 400)));
    k.base(() => { wash(c, 0, H - 370, Math.min(1500, w) + 560, 270, [0, 80, 420, 80], 41, .88); c.fillStyle = 'rgba(214,196,160,.8)'; c.fillRect(104, H - 288, 2, s ? 116 : 70); gem(c, 105, H - 296, 5, 'rgba(214,196,160,.9)'); put(c, k.card.title, 136, H - 254, F.serif, IVORY, { size: 58, max: 1400, track: .08 }); if (s) put(c, s, 137, H - 190, thinSans, '#c4bdb0', { size: 35, max: 1400 }); petals(c, [[w + 210, H - 276, 14, -30], [w + 262, H - 226, 8, 40]]); });
  },
};
const thinSans = z => F.sans(z, 400), INKP = { hf: F.serif, hs: 44, bf: thinSans, hotf: F.sans, bs: 33, lh: 1.5, gap: 46, ic: 100 };

// ── 怪盜紅黑：斜切色塊、剪報拼字、星星與網點 ──
const RED = '#d9141e', JET = '#0c0c0d';
function ransom(c, s, x, y, size, max, align = 'center') { // 每個字大小、角度、底色都不同
  const cs = chars(s), R = rnd(cs.length * 31 + (s.codePointAt(0) || 1)), f = z => F.sans(z, 900); let w = 0, last = -1;
  const box = cs.map(k => { let m = R() * 3 | 0; if (m === last) m = (m + 1) % 3; last = m; const z = size * (.86 + R() * .3); c.font = f(z); const cw = c.measureText(k.ch).width, q = { k, m, z, w: k.ch.trim() ? cw + size * .16 : size * .2, a: (R() - .5) * 13, dy: (R() - .5) * size * .14 }; w += q.w; return q; });
  const n = Math.min(1, max / w); c.save(); c.translate(x, y); c.scale(n, n); let px = align === 'center' ? -w / 2 : 0;
  for (const q of box) {
    if (q.k.ch.trim()) turned(c, px + q.w / 2, q.dy, q.a, () => {
      const hw = q.w / 2 + size * .02, hh = q.z * .62, bg = ['#ffffff', JET, RED][q.m];
      shape(c, [[-hw, -hh * .94], [hw * .96, -hh], [hw, hh * .95], [-hw * .95, hh]], bg, q.m === 1 ? '#fff' : JET, size * .045);
      const col = q.k.a.color ? COLORS[q.k.a.color] || q.k.a.color : q.m ? '#fff' : JET; c.font = f(q.z); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(q.k.ch, 0, q.z * .03);
    }); px += q.w;
  }
  c.restore(); return w * n;
}
STYLES.phantom = {
  panel(k) {
    const c = k.c, e = k.left ? 0 : W, d = k.left ? 1 : -1, X = v => e + d * v, x = k.left ? 60 : W - 600;
    k.base(() => {
      shape(c, [[X(0), 0], [X(760), 0], [X(660), 420], [X(730), 520], [X(640), H], [X(0), H]], RED); shape(c, [[X(0), 0], [X(715), 0], [X(630), 430], [X(690), 530], [X(604), H], [X(0), H]], '#fff'); shape(c, [[X(0), 0], [X(698), 0], [X(612), 430], [X(672), 530], [X(588), H], [X(0), H]], JET);
      c.save(); shape(c, [[X(0), 0], [X(698), 0], [X(612), 430], [X(672), 530], [X(588), H], [X(0), H]]); c.clip(); shape(c, [[X(0), 0], [X(700), 0], [X(660), 180], [X(0), 262]], RED); dots(c, k.left ? 0 : W - 700, 0, 700, 270, '#a50d15', 24, (u, v) => v * 1.1); star(c, X(70), 960, 170, '#1c1c1e'); star(c, X(70), 960, 105, JET); c.restore();
      turned(c, x + 270, 124, -5, () => ransom(c, k.card.title, 0, 0, 104, 540)); star(c, X(664), 300, 34, '#fff');
    });
    column(k, x + 14, 290, 520, 720, { hf: s => F.sans(s, 900), hs: 46, bf: F.sans, bs: 34, lh: 1.42, gap: 46, ic: 104 }, { hc: JET, bc: '#f2f2f2', hot: '#ff4d4d', headBox: (bx, by, bw, bh) => { shape(c, [[bx - 8, by + 9], [bx + bw + 30, by + 4], [bx + bw + 14, by + bh + 7], [bx - 20, by + bh + 8]], RED); shape(c, [[bx - 14, by + 2], [bx + bw + 22, by - 3], [bx + bw + 8, by + bh - 1], [bx - 24, by + bh]], '#fff'); } }, null, .25);
  },
  wide(k) {
    const c = k.c;
    k.base(() => {
      c.fillStyle = RED; c.fillRect(0, 0, W, H); dots(c, 0, 0, W, H, '#b00e17', 34, (u, v) => 1.15 - u * .7 - v * .5); shape(c, [[0, 720], [W, 420], [W, H], [0, H]], JET); shape(c, [[0, 700], [W, 400], [W, 414], [0, 716]], '#fff');
      star(c, 1660, 210, 230, JET); star(c, 1660, 210, 170, '#fff'); star(c, 1660, 210, 110, RED); turned(c, 700, 200, -4, () => ransom(c, k.card.title, 0, 0, 178, 1160));
    });
    sheets(k, { top: 370, h: 620, g: 56, mx: 110, hs: [66, 54], bs: [46, 38], pad: 48, hf: s => F.sans(s, 900), bf: F.sans, deg: [-2, 1.4, -1.2, 1.8], s: () => ({ hc: '#fff', bc: '#e9e9e9', hot: '#ff5555', headBox: (bx, by, bw, bh) => shape(c, [[bx - 14, by], [bx + bw + 24, by - 4], [bx + bw + 8, by + bh], [bx - 22, by + bh + 2]], RED) }),
      paper: (w, h) => { shape(c, [[-14, 12], [w + 6, -14], [w + 20, h + 4], [8, h + 18]], '#fff'); shape(c, [[-2, 20], [w - 6, -3], [w + 6, h - 6], [16, h + 6]], JET); } });
  },
  pop(k) {
    const c = k.c, r = rows2(k), t = r[0] || '', f = z => F.sans(z, 900), w = Math.min(1380, widthOf(c, t, f(200)) * 1.18);
    k.base(() => turned(c, 960, r[1] ? 490 : 540, -4, () => {
      const R = rnd(5), burst = q => { const p = []; const R = rnd(5); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, u = (i % 2 ? 1 : 1.28 + R() * .16) * q; p.push([Math.cos(a) * (w / 2 + 60) * u, Math.sin(a) * 180 * u]); } return p; };
      shape(c, burst(1.09), RED); shape(c, burst(1.03), '#fff'); shape(c, burst(1), JET); star(c, -w / 2 - 20, -150, 62, RED); star(c, w / 2 + 40, 140, 46, '#fff');
      ransom(c, t, 0, 0, 200, 1380); if (r[1]) { const q = Math.min(1200, widthOf(c, r[1], f(84))) + 90; turned(c, 70, 218, 1.5, () => { shape(c, [[-q / 2 + 14, -56], [q / 2 + 34, -62], [q / 2 + 10, 74], [-q / 2 - 12, 78]], RED); shape(c, [[-q / 2, -64], [q / 2 + 20, -70], [q / 2, 62], [-q / 2 - 24, 66]], '#fff'); put(c, r[1], 0, 2, f, JET, { size: 84, max: 1200, align: 'center' }); }); }
    }));
  },
  bar(k) {
    const c = k.c, s = sub(k), y = H - 250;
    k.base(() => { c.font = F.sans(72, 900); const w = Math.min(1200, widthOf(c, k.card.title, F.sans(72, 900)) * 1.2); shape(c, [[0, y - 66], [w + 200, y - 92], [w + 130, y + 72], [0, y + 88]], '#fff'); shape(c, [[0, y - 52], [w + 178, y - 77], [w + 118, y + 58], [0, y + 74]], RED); shape(c, [[0, y + 34], [w + 130, y + 14], [w + 118, y + 58], [0, y + 74]], '#a50d15');
      turned(c, 80, y - 4, -1.5, () => ransom(c, k.card.title, 0, 0, 72, 1200, 'left')); if (s) { const q = Math.min(1300, widthOf(c, s, F.sans(36))) + 130; shape(c, [[0, y + 84], [q + 16, y + 72], [q, y + 134], [0, y + 142]], JET); put(c, s, 84, y + 108, F.sans, '#fff', { size: 36, max: 1300 }); } });
  },
};
