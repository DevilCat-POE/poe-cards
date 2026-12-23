// 第八批風格：黑白漫畫、底片、機密檔案、黑板粉筆、終端機、熔岩、彩繪玻璃、貓掌。圖形全部自己畫。
Object.assign(STYLE_NAMES, { manga: '黑白漫畫', film: '電影底片', dossier: '機密檔案', chalk: '黑板粉筆', terminal: '終端機', lava: '熔岩裂紋', stained: '彩繪玻璃', neko: '貓掌' });
// 四種版型共用的骨架；每種風格給：f 標題字型、b 內文字型、col 顏色、sheet 畫底、title 畫標題（可省略）
function kit(o) {
  const s = { hc: o.col.h, bc: o.col.b, hot: o.col.hot, mark: o.col.mark, fat: o.fat }, bf = o.b || F.sans, head = (k, t, x, y, size, max, align, kind) => (o.title || ((c, t, x, y, size, max, align) => put(c, t, x, y, o.f, o.col.t, { size, max, align, paper: o.lite })))(k.c, t, x, y, size, max, align, kind, k);
  const m = q => ({ hf: o.hf || o.f, hs: 46, bf: o.thin ? z => bf(z, 400) : bf, hotf: bf, bs: 34, lh: 1.46, gap: 42, ic: 104, ...q });
  return {
    panel(k) {
      const w = 610, x = k.left ? 64 : W - w - 64, p = 52, M = m(), L = k.card.items.length ? stack(k, w - p * 2, 690, M) : { total: 0 }, th = 158, h = th + L.total + p, y = (H - h) / 2;
      k.base(() => { o.sheet(k.c, x, y, w, h, 'panel', k); head(k, k.card.title, x + p, y + 78, 60, w - p * 2, 'left', 'panel'); }); column(k, x + p, y + th, w - p * 2, L.total + 2, M, s, o.rule && (ly => o.rule(k.c, x + p, ly, w - p * 2)));
    },
    wide(k) {
      const c = k.c, n = k.card.items.length; k.base(() => { c.fillStyle = 'rgba(6,6,8,.66)'; c.fillRect(0, 0, W, H); o.sheet(c, 110, 90, W - 220, H - 180, 'wide', k); head(k, k.card.title, 960, 218, 108, 1450, 'center', 'wide'); });
      grid(k, 200, 325, W - 400, 550, 70, m({ hs: n > 3 ? 50 : 62, bs: n > 3 ? 36 : 44, gap: 0, ic: 150 }), { ...s, align: 'center' });
    },
    pop(k) {
      const c = k.c, [t = '', u] = rows2(k), z = Math.min(1, 1420 / (widthOf(c, t, o.f(168)) + 168 * (o.extra || 0))) * 168, b = two(k, u, bf, 78, 1380), w = Math.max(widthOf(c, t, o.f(z)) + z * (o.extra || 0), b.w) + 190, h = 270 + (u ? 118 + b.e : 0), x = 960 - w / 2, y = 500 - h / 2;
      k.base(() => { o.sheet(c, x, y, w, h, 'pop', k); head(k, t, 960, y + 140, z, 1500, 'center', 'pop'); if (u) put(c, u, 960, y + 288 + b.e / 2, bf, o.col.s || o.col.b, { size: b.size, align: 'center', paper: o.lite }); });
    },
    bar(k) {
      const c = k.c, t = k.card.title, u = sub(k), z = Math.min(1, 1200 / widthOf(c, t, o.f(60))) * 60, b = two(k, u, bf, 36, 1300), w = Math.max(widthOf(c, t, o.f(z)) + z * (o.extra || 0), b.w) + 116, h = 108 + (u ? 62 + b.e : 0), x = 90, y = H - 130 - h;
      k.base(() => { o.sheet(c, x, y, w, h, 'bar', k); head(k, t, x + 56, y + 58, z, 1200, 'left', 'bar'); if (u) put(c, u, x + 56, y + 122 + b.e / 2, bf, o.col.s || o.col.b, { size: b.size, paper: o.lite }); });
    },
  };
}
const clipTo = (c, x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };
const inkStroke = (c, pts, lw, col) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); };

STYLES.manga = kit({ f: s => F.sans(s, 900), col: { t: '#101010', h: '#101010', b: '#2c2c2c', hot: '#101010', mark: '#d2d2d2', s: '#101010' }, lite: true,
  sheet(c, x, y, w, h, kind) {
    const q = kind === 'bar' ? 10 : 22, P = [[x, y + q], [x + w, y], [x + w - q * .4, y + h], [x + q * .6, y + h - q * .5]]; shape(c, P.map(([a, b]) => [a + 10, b + 12]), 'rgba(0,0,0,.5)'); shape(c, P, '#fdfdfb'); c.save(); c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.clip();
    for (let j = 0; j * 13 < h; j++) for (let i = 0; i * 13 < w; i++) { const d = clamp((i * 13 / w + j * 13 / h - (kind === 'bar' ? 1.25 : 1.2)) * 1.5), r = d * 6; if (r > .5) { c.fillStyle = '#1a1a1a'; c.globalAlpha = .45; c.beginPath(); c.arc(x + i * 13 + (j % 2) * 6.5, y + j * 13, r, 0, 7); c.fill(); c.globalAlpha = 1; } }
    if (kind === 'pop' || kind === 'wide') { const R = rnd(5), cx = x + w / 2, cy = y + h * (kind === 'pop' ? .5 : .16), far = Math.hypot(w, h); for (let i = 0; i < 110; i++) { const a = i / 110 * 6.2832 + R() * .04, sx = Math.cos(a), sy = Math.sin(a), edge = Math.min(w / 2 / Math.abs(sx || .001), h / 2 / Math.abs(sy || .001)), r = edge * (kind === 'pop' ? .84 + R() * .12 : .96 + R() * .03); if (kind === 'wide' && sy > .1) continue; shape(c, [[cx + sx * r, cy + sy * r], [cx + Math.cos(a - .012) * far, cy + Math.sin(a - .012) * far], [cx + Math.cos(a + .012) * far, cy + Math.sin(a + .012) * far]], '#141414'); } }
    c.restore(); shape(c, P, null, '#101010', kind === 'bar' ? 6 : 9);
  },
  title(c, t, x, y, size, max, align, kind) { if (kind === 'panel') { const w = Math.min(max, widthOf(c, t, F.sans(size, 900))) + 44; shape(c, [[x - 24, y - 44], [x + w - 16, y - 50], [x + w - 26, y + 40], [x - 18, y + 44]], '#101010'); put(c, t, x, y, s => F.sans(s, 900), '#fff', { size, max, paper: false }); } else put(c, t, x, y, s => F.sans(s, 900), '#101010', { size, max, align, slant: kind === 'pop' ? .12 : 0, stroke: .2, strokeColor: '#fff', paper: true }); },
});

STYLES.film = kit({ f: s => F.sans(s, 900), thin: true, col: { t: '#f6efe2', h: '#f2b45a', b: '#d9d2c5', hot: '#ffffff', s: '#e8b065' },
  sheet(c, x, y, w, h, kind) { // 上下兩排齒孔、邊碼
    const e = { panel: 0, wide: 54, pop: 44, bar: 26 }[kind], side = kind === 'panel' ? 44 : 0; c.fillStyle = 'rgba(14,11,9,.96)'; c.fillRect(x - side, y - e, w + side * 2, h + e * 2);
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(150,84,30,.26)'); g.addColorStop(.5, 'rgba(60,40,24,.08)'); g.addColorStop(1, 'rgba(150,60,24,.22)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; if (side) for (const hx of [x - 34, x + w + 10]) for (let i = 0; hx && y + 22 + i * 56 < y + h - 30; i++) { roundBox(c, hx, y + 22 + i * 56, 24, 34, 6); c.fill(); } else { const s = e / 54, step = 62 * s; for (const hy of [y - e + 11 * s, y + h + e - 43 * s]) for (let i = 0; x + 20 + i * step < x + w - 40 * s; i++) { roundBox(c, x + 20 + i * step, hy, 34 * s, 32 * s, 6 * s); c.fill(); } } c.restore();
    c.strokeStyle = 'rgba(242,180,90,.5)'; c.lineWidth = 2; c.strokeRect(x + 12, y + 12, w - 24, h - 24); if (kind !== 'bar') put(c, '24A ▸ 25', x + w - 130, y + h - 28, s => F.sans(s, 700), 'rgba(242,180,90,.75)', { size: 20 });
  }, rule: (c, x, y, w) => { c.fillStyle = 'rgba(242,180,90,.3)'; c.fillRect(x, y, w, 1.5); } });

STYLES.dossier = kit({ f: F.serif, b: F.sans, thin: true, col: { t: '#2b2015', h: '#2b2015', b: '#4a3b28', hot: '#8c1c13', mark: 'rgba(140,28,19,.16)', s: '#4a3b28' }, lite: true,
  sheet(c, x, y, w, h, kind, k) { // 牛皮紙夾＋打字紙＋紅章
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 22; c.shadowOffsetY = 9; const tab = kind === 'bar' ? 14 : 34; shape(c, [[x - 14, y - tab], [x + w * .3, y - tab], [x + w * .3 + tab, y], [x + w + 14, y], [x + w + 14, y + h + 14], [x - 14, y + h + 14]], '#c9a36a'); c.restore();
    clipTo(c, x - 14, y - tab, w + 28, h + tab + 14, () => { const R = rnd(4); for (let i = 0; i < w * h / 900; i++) { c.fillStyle = `rgba(90,60,20,${R() * .13})`; c.fillRect(x - 14 + R() * (w + 28), y - tab + R() * (h + tab + 14), 2 + R() * 9, 1); } });
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 9; c.shadowOffsetY = 3; c.fillStyle = '#f5efdf'; c.fillRect(x, y + (kind === 'bar' ? 0 : 6), w, h - (kind === 'bar' ? 0 : 6)); c.restore();
    if (kind === 'bar') return; const st = '機密', sz = kind === 'panel' ? 44 : 62, sx = x + w - sz * 1.9, sy = kind === 'wide' ? y + h - sz * 1.35 : y + h - 4; c.save(); c.translate(sx, sy); c.rotate(-.2); c.globalAlpha *= .62; c.strokeStyle = '#a8241a'; c.lineWidth = 5; c.strokeRect(-sz * 1.3, -sz * .78, sz * 2.6, sz * 1.56); c.lineWidth = 2; c.strokeRect(-sz * 1.18, -sz * .67, sz * 2.36, sz * 1.34); put(c, st, 0, 2, s => F.sans(s, 900), '#a8241a', { size: sz, align: 'center', track: .12, paper: false }); c.restore();
    c.strokeStyle = '#8d9096'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); const cx = x + (kind === 'panel' ? w - 70 : 90), cy = y - 26; c.moveTo(cx, cy + 66); c.lineTo(cx, cy + 8); c.arc(cx + 13, cy + 8, 13, Math.PI, 0); c.lineTo(cx + 26, cy + 84); c.arc(cx + 7, cy + 84, 19, 0, Math.PI); c.lineTo(cx - 12, cy + 24); c.stroke();
  },
  title(c, t, x, y, size, max, align, kind) { const w = put(c, t, x, y, F.serif, '#2b2015', { size, max, align, paper: true }); if (kind === 'panel' || kind === 'wide') { c.fillStyle = '#2b2015'; const a = align === 'center' ? x - w / 2 : x; c.fillRect(a, y + size * .72, w, 3); c.fillRect(a, y + size * .72 + 7, w, 1.5); } },
});

const chalky = (c, x, y, w, h, seed) => { const R = rnd(seed); c.save(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h / 42; i++) { c.fillStyle = `rgba(0,0,0,${R() * .55})`; c.fillRect(x + R() * w, y + R() * h, 1 + R() * 2.4, 1); } c.restore(); };
function chalkLayer(c, fn, x, y, w, h, seed) { const v = newCanvas(W, H), q = v.getContext('2d'); fn(q); chalky(q, x, y, w, h, seed); c.drawImage(v, 0, 0); }
STYLES.chalk = kit({ f: F.round, b: F.round, fat: .02, col: { t: '#fbfaf2', h: '#ffe48a', b: '#e7ece6', hot: '#ff9f9f', s: '#bfe3f5' },
  sheet(c, x, y, w, h, kind) {
    const e = kind === 'bar' ? 9 : 18; c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 18; c.shadowOffsetY = 8; const g = c.createLinearGradient(0, y - e, 0, y + h + e); g.addColorStop(0, '#a9763f'); g.addColorStop(1, '#7a5029'); c.fillStyle = g; c.fillRect(x - e, y - e, w + e * 2, h + e * 2); c.restore(); c.fillStyle = '#24473a'; c.fillRect(x, y, w, h);
    clipTo(c, x, y, w, h, () => { const R = rnd(9); for (let i = 0; i < 16; i++) { const a = x + R() * w, b = y + R() * h, l = 120 + R() * 380, q = c.createLinearGradient(a, b, a + l, b - l * .2); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, `rgba(255,255,255,${.02 + R() * .045})`); q.addColorStop(1, 'rgba(255,255,255,0)'); inkStroke(c, [[a, b], [a + l, b - l * .2]], 30 + R() * 60, q); } });
    if (kind === 'panel' || kind === 'wide') { c.fillStyle = '#f4f3ea'; roundBox(c, x + w - 150, y + h + e - 12, 62, 13, 5); c.fill(); c.fillStyle = '#ffb3a8'; roundBox(c, x + w - 76, y + h + e - 12, 40, 13, 5); c.fill(); }
  },
  title(c, t, x, y, size, max, align, kind) { const w = Math.min(max, widthOf(c, t, F.round(size))), a = align === 'center' ? x - w / 2 : x; const m = c.getTransform(); chalkLayer(c, q => { q.setTransform(m); put(q, t, x, y, F.round, '#fbfaf2', { size, max, align, fat: .03, paper: false }); if (kind === 'panel' || kind === 'wide') { const R = rnd(6); for (let j = 0; j < 2; j++) { const p = []; for (let i = 0; i <= 20; i++) p.push([a + w * i / 20, y + size * .74 + j * 7 + (R() - .5) * 4]); inkStroke(q, p, 4, '#ffe48a'); } } }, a - 20, y - size, w + 40, size * 2, 3); },
});

STYLES.terminal = kit({ extra: 1.75, f: F.pixel, b: F.pixel, col: { t: '#c9ffd8', h: '#7dffa6', b: '#a9dcb8', hot: '#fff3a3', s: '#7dffa6' },
  sheet(c, x, y, w, h, kind) {
    const e = kind === 'bar' ? 0 : 40; c.save(); c.shadowColor = 'rgba(70,255,140,.35)'; c.shadowBlur = 26; c.fillStyle = 'rgba(5,14,9,.95)'; roundBox(c, x, y - e, w, h + e, 12); c.fill(); c.restore(); if (e) { c.fillStyle = '#123021'; c.beginPath(); c.roundRect(x, y - e, w, e, [12, 12, 0, 0]); c.fill(); ['#ff6b5e', '#ffcf4a', '#54d66b'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(x + 26 + i * 26, y - e / 2, 7.5, 0, 7); c.fill(); }); put(c, 'exile@wraeclast:~', x + w / 2, y - e / 2 + 1, F.pixel, '#6fae86', { size: 22, align: 'center' }); }
    c.save(); roundBox(c, x, y - e, w, h + e, 12); c.clip(); c.fillStyle = 'rgba(120,255,170,.045)'; for (let i = y; i < y + h; i += 5) c.fillRect(x, i, w, 2); c.restore(); c.strokeStyle = 'rgba(125,255,166,.45)'; c.lineWidth = 2; roundBox(c, x, y - e, w, h + e, 12); c.stroke();
  },
  title(c, t, x, y, size, max, align, kind) { const pre = '> ', pw = widthOf(c, pre, F.pixel(size)), w = Math.min(max - pw - size * .7, widthOf(c, t, F.pixel(size))), a = align === 'center' ? x - (w + pw + size * .6) / 2 : x; c.save(); c.shadowColor = 'rgba(90,255,150,.65)'; c.shadowBlur = 14; put(c, pre, a, y, F.pixel, '#4fd07a', { size, paper: false }); put(c, t, a + pw, y, F.pixel, '#c9ffd8', { size, max: w + 1, paper: false }); c.fillStyle = '#7dffa6'; c.fillRect(a + pw + w + size * .12, y - size * .42, size * .46, size * .84); c.restore(); },
});

function cracks(c, x, y, w, h, seed, n) { // 岩石裂縫：由粗到細分岔，外暈橘紅、中間亮黃
  const R = rnd(seed), L = []; for (let i = 0; i < 6; i++) R(); const go = (px, py, a, len, lw) => { const p = [[px, py]]; for (let i = 0; i < len; i++) { a += (R() - .5) * 1.1; px += Math.cos(a) * (14 + R() * 16); py += Math.sin(a) * (14 + R() * 16); p.push([px, py]); if (R() < .2 && lw > 1.4) go(px, py, a + (R() < .5 ? 1 : -1) * (.6 + R() * .6), len * .5, lw * .6); } L.push([p, lw]); };
  for (let i = 0; i < n; i++) { const s = Math.floor(R() * 4), t = R(); go(s === 0 ? x : s === 1 ? x + w : x + w * t, s === 2 ? y : s === 3 ? y + h : y + h * t, [0, Math.PI, Math.PI / 2, -Math.PI / 2][s], 5 + R() * 7, 2.6 + R() * 2.6); }
  for (const [m, col, blur] of [[4.2, 'rgba(255,70,10,.28)', 18], [2, '#ff5a14', 8], [.8, '#ffd98a', 0]]) { c.save(); c.shadowColor = '#ff4a08'; c.shadowBlur = blur; L.forEach(([p, lw]) => inkStroke(c, p, lw * m, col)); c.restore(); }
}
STYLES.lava = kit({ f: s => F.sans(s, 900), thin: true, col: { t: '#fff0d8', h: '#ffb066', b: '#dcd2c8', hot: '#ffd27a', s: '#ffb066' },
  sheet(c, x, y, w, h, kind, k) {
    const R = rnd(12), n = Math.round((w + h) / 60), P = []; const edge = (x0, y0, x1, y1, m) => { for (let i = 0; i < m; i++) { const t = i / m; P.push([x0 + (x1 - x0) * t + (R() - .5) * 13, y0 + (y1 - y0) * t + (R() - .5) * 13]); } }; edge(x, y, x + w, y, n); edge(x + w, y, x + w, y + h, n >> 1); edge(x + w, y + h, x, y + h, n); edge(x, y + h, x, y, n >> 1);
    c.save(); c.shadowColor = 'rgba(255,80,20,.55)'; c.shadowBlur = 30; shape(c, P, '#17110f'); c.restore(); c.save(); c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.clip(); for (let i = 0; i < w * h / 5200; i++) { const a = x + R() * w, b = y + R() * h, r = 16 + R() * 44, g = 18 + R() * 22; shape(c, [0, 1, 2, 3, 4].map(j => [a + Math.cos(j * 1.257 + R()) * r, b + Math.sin(j * 1.257 + R()) * r]), `rgba(${g + 8},${g},${g - 3},.55)`); }
    cracks(c, x, y, w, h, 21 + (k.vs || 0), kind === 'bar' ? 5 : kind === 'panel' ? 11 : 15); const g = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * .58); g.addColorStop(0, 'rgba(18,12,10,.93)'); g.addColorStop(.68, 'rgba(18,12,10,.8)'); g.addColorStop(1, 'rgba(18,12,10,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
  },
  title(c, t, x, y, size, max, align) { c.save(); c.shadowColor = '#ff5414'; c.shadowBlur = size * .3; put(c, t, x, y, s => F.sans(s, 900), '#fff0d8', { size, max, align, paper: false }); c.restore(); },
});

STYLES.stained = kit({ f: F.serif, b: F.sans, thin: true, col: { t: '#fdf6e3', h: '#ffd98f', b: '#dfe3ec', hot: '#ffffff', s: '#ffd98f' },
  sheet(c, x, y, w, h, kind, k) { // 四周一圈彩色玻璃，中間深色放字
    const b = { panel: 34, wide: 92, pop: 54, bar: 20 }[kind], X = x - b * .55, Y = y - b * .55, w2 = w + b * 1.1, h2 = h + b * 1.1, R = rnd(31 + (k.vs || 0)), cols = ['#8f1d2c', '#c2542a', '#d9a13a', '#2d7a5f', '#1f5f94', '#4a3a8c', '#7a2a6a', '#2c93a0']; for (let i = 0; i < 5; i++) R();
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 20; c.fillStyle = '#0d0f16'; c.fillRect(X, Y, w2, h2); c.restore(); const cell = b * 1.25;
    clipTo(c, X, Y, w2, h2, () => { const nx = Math.ceil(w2 / cell), ny = Math.ceil(h2 / cell), pt = (i, j) => [X + i * w2 / nx + (i && i < nx ? (hash(i * 7.1 + j * 3.3 + (k.vs || 0)) - .5) * cell * .62 : 0), Y + j * h2 / ny + (j && j < ny ? (hash(i * 2.9 + j * 8.7 + (k.vs || 0)) - .5) * cell * .62 : 0)];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2; if (cx > x + b * .9 && cx < x + w - b * .9 && cy > y + b * .9 && cy < y + h - b * .9) continue; for (const tri of R() < .5 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const p = tri.map(n => q[n]), g = c.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]), col = cols[Math.floor(R() * cols.length)]; g.addColorStop(0, col); g.addColorStop(1, col + 'b0'); shape(c, p, g, '#0a0b10', kind === 'bar' ? 3 : 5); c.fillStyle = `rgba(255,255,255,${R() * .16})`; c.beginPath(); p.forEach((z, n) => c[n ? 'lineTo' : 'moveTo'](...z)); c.fill(); } } });
    c.fillStyle = 'rgba(14,16,26,.95)'; c.fillRect(x + b * .45, y + b * .45, w - b * .9, h - b * .9); c.strokeStyle = '#0a0b10'; c.lineWidth = 7; c.strokeRect(x + b * .45, y + b * .45, w - b * .9, h - b * .9); c.strokeStyle = 'rgba(255,217,143,.55)'; c.lineWidth = 1.5; c.strokeRect(x + b * .45 + 8, y + b * .45 + 8, w - b * .9 - 16, h - b * .9 - 16); c.strokeStyle = '#0a0b10'; c.lineWidth = 6; c.strokeRect(X, Y, w2, h2);
  } });

function paw(c, x, y, r, a, col) { turned(c, x, y, a, () => { c.fillStyle = col; c.beginPath(); c.moveTo(-r * .62, r * .5); c.bezierCurveTo(-r * .72, r * .06, -r * .28, -r * .16, 0, -r * .16); c.bezierCurveTo(r * .28, -r * .16, r * .72, r * .06, r * .62, r * .5); c.bezierCurveTo(r * .5, r * .84, r * .2, r * .62, 0, r * .62); c.bezierCurveTo(-r * .2, r * .62, -r * .5, r * .84, -r * .62, r * .5); c.fill(); for (const [px, py, q] of [[-.72, -.22, -.4], [-.28, -.66, -.12], [.28, -.66, .12], [.72, -.22, .4]]) { c.beginPath(); c.ellipse(px * r, py * r, r * .2, r * .28, q, 0, 7); c.fill(); } }); }
STYLES.neko = kit({ f: F.round, b: F.round, fat: .03, col: { t: '#4a2c17', h: '#c4581a', b: '#5c4433', hot: '#d1452f', mark: '#ffe2b0', s: '#c4581a' }, lite: true,
  sheet(c, x, y, w, h, kind, k) { // 奶油色卡片＋兩隻耳朵（左橘白、右三花）
    const r = { panel: 46, wide: 60, pop: 60, bar: 34 }[kind], e = { panel: 74, wide: 110, pop: 96, bar: 38 }[kind], ear = (ex, s, col, inn) => { shape(c, [[ex - e * .62, y + 14], [ex - s * e * .06, y - e * .82], [ex + e * .62, y + 14]], col, '#4a2c17', kind === 'bar' ? 5 : 8); shape(c, [[ex - e * .3, y + 8], [ex - s * e * .05, y - e * .46], [ex + e * .3, y + 8]], inn); };
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 16; c.shadowOffsetY = 8; ear(x + e * .95, 1, '#e8954a', '#f7c3ad'); ear(x + w - e * .95, -1, '#2f2723', '#d99b86'); c.fillStyle = '#fff7ea'; roundBox(c, x, y, w, h, r); c.fill(); c.restore(); c.save(); roundBox(c, x, y, w, h, r); c.clip(); const R = rnd(8 + (k.vs || 0)); for (let i = 0; i < 4; i++) R();
    c.fillStyle = '#f0a65e'; c.beginPath(); c.ellipse(x, y, e * 1.9, e * .62, 0, 0, 7); c.fill(); c.fillStyle = '#3a302b'; c.beginPath(); c.ellipse(x + w, y, e * 1.8, e * .6, 0, 0, 7); c.fill(); c.fillStyle = '#e59a52'; c.beginPath(); c.ellipse(x + w - e * 1.7, y, e * .8, e * .34, 0, 0, 7); c.fill();
    if (kind !== 'bar') for (let i = 0; i < 4; i++) paw(c, x + w - 60 - i * 64, y + h - 20 - (i % 2) * 24, 17, 60 + (i % 2) * 14, 'rgba(228,150,86,.38)'); c.restore(); c.strokeStyle = '#4a2c17'; c.lineWidth = kind === 'bar' ? 5 : 8; roundBox(c, x, y, w, h, r); c.stroke();
  },
  title(c, t, x, y, size, max, align, kind) { put(c, t, x, y + (kind === 'panel' ? 8 : 0), F.round, '#4a2c17', { size, max, align, fat: .05, paper: true }); },
});
Object.assign(SIGNATURE, { manga: ['slam', 'slash'], film: ['blinds', 'fade'], dossier: ['slam', 'down'], chalk: ['wipe', 'dissolve'], terminal: ['signal', 'crt'], lava: ['shatter', 'dissolve'], stained: ['shatter', 'shatter'], neko: ['stretch', 'grow'] });
Object.assign(ACCENT, { manga: '#101010', film: '#f2b45a', dossier: '#8c1c13', chalk: '#ffe48a', terminal: '#7dffa6', lava: '#ff6a1e', stained: '#d9a13a', neko: '#e8954a' });
Object.assign(LOOK_AUTO, { manga: [[['impact-light-hard', .3]], 'writing-marker-tick'], film: [[['mechanical-shutter-heavy', .05]], 'mechanical-ratchet-light'], dossier: [[['foley-paper-slide', .1], ['impact-medium-firm', .5]], 'foley-paper-touch'], chalk: [[['writing-chalk-draw', 0]], 'writing-chalk-tick', [['writing-eraser', 0]]], terminal: [[['digital-power-up', 0]], 'keyboard-letter-medium', [['digital-power-down', 0]]], lava: [[['boom-hit-medium', .3]], 'impact-light-soft'], stained: [[['foley-glass-slide', 0], ['foley-glass-touch', .75]], 'foley-glass-touch'], neko: [, 'pop-small-bubble'] });
Object.assign(TH, { manga: ['#fdfdfb', '#101010', '#444444', '#101010', '#c4c4c4', 'sans', 'hard'], film: ['rgba(14,11,9,.96)', '#f6efe2', '#cfc5b4', '#f2b45a', '#574a38', 'sans', 'rect'], dossier: ['#f5efdf', '#2b2015', '#5e4c34', '#9c2015', '#c9b894', 'serif', 'paper'], chalk: ['#24473a', '#fbfaf2', '#cfe0d6', '#ffe48a', '#4d7565', 'round', 'rect'], terminal: ['rgba(5,14,9,.95)', '#c9ffd8', '#8fc7a2', '#7dffa6', '#2a5a3c', 'pixel', 'round'], lava: ['rgba(20,14,12,.95)', '#fff0d8', '#d1c2b4', '#ff9a4a', '#5a4136', 'sans', 'neon'], stained: ['rgba(14,16,26,.95)', '#fdf6e3', '#c3c8d6', '#ffd98f', '#474c64', 'serif', 'double'], neko: ['#fff7ea', '#4a2c17', '#7d5f49', '#c4581a', '#e6cdb0', 'round', 'round'] });
PAPERS.push('manga', 'dossier', 'neko');
