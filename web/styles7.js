// 油墨遠征的六個版本：同一套墨染＋象牙白襯線字＋細金線，換裝飾和構圖。圖形全部自己畫，沒有使用任何遊戲素材。
// k.va = 版本（0～5），k.vs = 花瓣擺法（0 是原本的位置，其他數字各是一種）
const INK_VARS = ['落花', '鐘面', '枝蔓', '飛灰', '畫框', '月輪'];
const GOLD = a => `rgba(214,196,160,${a})`;
const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
function quill(c, p, wide, col, end = false) { // 沾水筆的線：中間粗、兩頭收尖；end = 只有尾巴收尖
  const n = 36, a = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = bez(p, t), [x2, y2] = bez(p, Math.min(1, t + .01)), [x1, y1] = bez(p, Math.max(0, t - .01)), l = Math.hypot(x2 - x1, y2 - y1) || 1, q = wide / 2 * (end ? Math.pow(1 - t, .8) + .06 : Math.pow(Math.sin(Math.PI * t), .8) + .05), nx = -(y2 - y1) / l * q, ny = (x2 - x1) / l * q; a.push([x + nx, y + ny]); b.unshift([x - nx, y - ny]); }
  shape(c, [...a, ...b], col);
}
function petal(c, x, y, r, a, blur = 0, dim = 1) { // 花瓣：底深尖亮、對折的陰影、細脈
  c.save(); c.globalAlpha *= dim; if (blur) c.filter = `blur(${blur}px)`; c.translate(x, y); c.rotate(a * Math.PI / 180);
  const body = () => { c.beginPath(); c.moveTo(-r, r * .06); c.bezierCurveTo(-r * .62, -r * .62, r * .42, -r * .78, r * .96, -r * .16); c.quadraticCurveTo(r * .84, -r * .02, r, r * .14); c.bezierCurveTo(r * .5, r * .5, -r * .4, r * .52, -r, r * .06); c.closePath(); };
  if (!blur) { c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = r * .5; c.shadowOffsetY = r * .28; body(); c.fillStyle = '#5a0f1a'; c.fill(); c.restore(); }
  const g = c.createLinearGradient(-r, 0, r, -r * .3); g.addColorStop(0, '#4c0c16'); g.addColorStop(.45, '#9c2431'); g.addColorStop(.85, '#cf4a52'); g.addColorStop(1, '#e58a83'); body(); c.fillStyle = g; c.fill(); c.clip();
  c.beginPath(); c.moveTo(-r, r * .06); c.bezierCurveTo(-r * .3, -r * .16, r * .4, -r * .14, r, r * .12); c.lineTo(r, r); c.lineTo(-r, r); c.closePath(); c.fillStyle = 'rgba(60,6,16,.42)'; c.fill();
  c.strokeStyle = 'rgba(255,214,200,.3)'; c.lineWidth = Math.max(.6, r * .035); for (const q of [-.46, -.26, -.06]) { c.beginPath(); c.moveTo(-r * .86, r * .03); c.quadraticCurveTo(0, r * q * 1.25, r * .86, r * q * .6); c.stroke(); }
  c.restore();
}
function scatter(c, k, old, spot, n) { // 擺花瓣：遠的小而暗、近的大而糊
  if (!k.va && !k.vs) return old.forEach(([x, y, r, a]) => petal(c, x, y, r * 1.12, a));
  const R = rnd(k.vs * 37 + k.va * 11 + 5); for (let i = 0; i < 6; i++) R();
  for (let i = 0; i < n; i++) { const [x, y] = spot(R, i), far = R(); if (i === n - 1) petal(c, x, y, 30 + R() * 10, R() * 360, 5, .5); else petal(c, x, y, 7 + far * far * 17, R() * 360, far < .3 ? 1.2 : 0, .55 + far * .45); }
}
function blossom(c, x, y, r, a) { for (let i = 0; i < 5; i++) turned(c, x, y, a + i * 72, () => petal(c, r * .62, 0, r * .6, 0)); c.fillStyle = '#e9cf92'; for (let i = 0; i < 7; i++) { const t = i / 7 * 6.28; c.beginPath(); c.arc(x + Math.cos(t) * r * .2, y + Math.sin(t) * r * .2, r * .055, 0, 7); c.fill(); } }
function leaf(c, x, y, l, a, col) { turned(c, x, y, a, () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .45, -l * .3, l, 0); c.quadraticCurveTo(l * .45, l * .2, 0, 0); c.fillStyle = col; c.fill(); }); }
function branch(c, x, y, sx, sy, len, R) { // 從角落伸出來的枝；sx、sy 是方向 ±1
  const at = (u, v) => [x + sx * u * len, y + sy * v * len], main = [at(0, 0), at(.3, .02), at(.55, .3), at(1, .24)], col = GOLD(.62);
  quill(c, main, len * .02, col, true); const tips = [];
  for (const [t, u, v, w] of [[.22, .16, -.13, .6], [.4, .2, .2, .7], [.58, .2, -.16, .6], [.74, .13, .15, .5]]) { const [px, py] = bez(main, t), e = [px + sx * u * len, py + sy * v * len]; quill(c, [[px, py], [px + sx * u * len * .3, py + sy * v * len * .15], [px + sx * u * len * .7, py + sy * v * len * .5], e], len * .012 * w, col, true); tips.push(e); const d = Math.atan2(sy * v, sx * u) * 57.3; leaf(c, (px + e[0]) / 2, (py + e[1]) / 2, len * .06, d - 48, GOLD(.34)); leaf(c, (px + e[0]) / 2, (py + e[1]) / 2, len * .05, d + 46, GOLD(.26)); }
  tips.push(bez(main, 1), bez(main, .5)); tips.forEach(([px, py], i) => { const r = len * (.03 + R() * .028); if (i % 3 === 1) petal(c, px, py, r * .7, R() * 360); else blossom(c, px, py, r, R() * 72); });
}
function dial(c, x, y, r, a, nums) { // 鐘面：刻度、羅馬數字、指針、齒輪
  for (const [q, l] of [[1, 2], [.965, 1], [.8, 1.2], [.5, 1], [.47, .8]]) ring(c, x, y, r * q, GOLD(a), l);
  for (let i = 0; i < 60; i++) turned(c, x, y, i * 6, () => { c.fillStyle = GOLD(a); c.fillRect(-(i % 5 ? .6 : 1.4), -r * .965, i % 5 ? 1.2 : 2.8, r * (i % 5 ? .04 : .08)); });
  if (nums) 'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((s, i) => turned(c, x, y, i * 30, () => put(c, s, 0, -r * .845 + r * .02, F.serif, GOLD(a * 1.15), { size: r * .085, align: 'center' })));
  c.beginPath(); for (let i = 0; i <= 96; i++) { const q = i % 4 < 2 ? .4 : .365, t = i / 96 * 6.2832; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r * q, y + Math.sin(t) * r * q); } c.strokeStyle = GOLD(a * .8); c.lineWidth = 1; c.stroke();
  for (let i = 0; i < 6; i++) turned(c, x, y, i * 60 + 12, () => quill(c, [[0, -r * .06], [r * .05, -r * .15], [-r * .05, -r * .24], [0, -r * .35]], r * .016, GOLD(a * .8)));
  for (const [d, l, w] of [[-52, .6, .03], [38, .42, .042]]) turned(c, x, y, d, () => { shape(c, [[-r * w * .35, r * .1], [0, r * .12], [r * w * .35, r * .1], [r * w * .22, -r * l * .7], [0, -r * l], [-r * w * .22, -r * l * .7]], GOLD(a * 1.4)); ring(c, 0, -r * l * .72, r * .026, GOLD(a * 1.4), 1.4); });
  c.fillStyle = GOLD(a * 1.5); c.beginPath(); c.arc(x, y, r * .022, 0, 7); c.fill();
}
function ash(c, x, y, w, h, dir, R, n = 240) { // 飛灰：從 x 往 dir 方向越飄越散
  for (let i = 0; i < n; i++) { const t = Math.pow(R(), 1.7), s = (1 - t) * 9 * R() + 1.4, px = x + dir * (t * w + (R() - .5) * 110 * (1 - t)), py = y + (R() + R() + R()) / 3 * h * 1.3 - h * .15 - t * t * h * .22; turned(c, px, py, R() * 90, () => { c.fillStyle = R() < .16 ? `rgba(186,52,64,${.85 - t * .6})` : R() < .5 ? GOLD(.85 - t * .7) : `rgba(239,232,217,${.6 - t * .5})`; c.beginPath(); c.moveTo(-s / 2, -s * .3); c.lineTo(s * .4, -s / 2); c.lineTo(s / 2, s * .35); c.lineTo(-s * .3, s / 2); c.fill(); }); }
}
function nouveau(c, x, y, w, h, z = 1) { // 新藝術風細框：四角捲草、上緣小扇
  const col = GOLD(.72), r = 74 * z; c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); for (const [a, b, d, e] of [[x + r, y, x + w - r, y], [x + r, y + h, x + w - r, y + h], [x, y + r, x, y + h - r], [x + w, y + r, x + w, y + h - r]]) { c.moveTo(a, b); c.lineTo(d, e); } c.stroke();
  c.strokeStyle = GOLD(.28); c.lineWidth = 1; c.strokeRect(x + 10 * z, y + 10 * z, w - 20 * z, h - 20 * z);
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { const P = (u, v) => [px + sx * u * r, py + sy * v * r];
    quill(c, [P(1.05, 0), P(.5, -.02), P(.02, .3), P(.3, .52)], 5 * z, col); quill(c, [P(0, 1.05), P(-.02, .5), P(.3, .02), P(.52, .3)], 5 * z, col); quill(c, [P(.3, .52), P(.5, .6), P(.6, .42), P(.44, .36)], 3 * z, col); gem(c, ...P(.16, .16), 5 * z, col); leaf(c, ...P(.52, .3), r * .34, Math.atan2(sy * .5, sx) * 57.3, GOLD(.5)); leaf(c, ...P(.3, .52), r * .34, Math.atan2(sy, sx * .5) * 57.3, GOLD(.5)); }
}
function halfMoon(c, x, y, r, a, orbit) { // 月輪：弦月、暈光、軌道
  const g = c.createRadialGradient(x, y, r * .5, x, y, r * 1.7); g.addColorStop(0, `rgba(226,208,170,${a * .34})`); g.addColorStop(1, 'rgba(226,208,170,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.7, 0, 7); c.fill();
  c.save(); turned(c, x, y, -28, () => { const m = c.createLinearGradient(-r, 0, r * .2, 0); m.addColorStop(0, `rgba(239,226,196,${Math.min(1, a * 1.7)})`); m.addColorStop(1, `rgba(214,196,160,${a * .5})`); c.fillStyle = m; c.beginPath(); c.arc(0, 0, r, Math.PI * .5, Math.PI * 1.5); c.bezierCurveTo(-r * .72, -r * .6, -r * .72, r * .6, 0, r); c.fill(); }); c.restore(); ring(c, x, y, r, GOLD(a * .7), 1.2);
  if (!orbit) return; for (const [q, d] of [[1.22, 0], [1.5, 24]]) { ring(c, x, y, r * q, GOLD(a * .9), 1); for (let i = 0; i < 4; i++) turned(c, x, y, d + i * 90 + 20, () => i % 2 ? gem(c, 0, -r * q, 5, GOLD(a * 3)) : star(c, 0, -r * q, 11, GOLD(a * 3.4), 4, .22)); }
}
function inkLine(c, v, x, y, w) { // 標題下的裝飾線，每版不同
  const col = GOLD(.85), both = fn => { for (const s of [-1, 1]) fn(s); };
  const base = l => { const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, GOLD(0)); g.addColorStop(.22, col); g.addColorStop(.78, col); g.addColorStop(1, GOLD(0)); c.fillStyle = g; c.fillRect(x - w / 2, y - l / 2, w, l); };
  if (v === 1) { base(1.4); both(s => { for (let i = 1; i < 9; i++) { c.fillStyle = GOLD(.8 - i * .08); c.fillRect(x + s * (18 + i * w * .042) - .6, y - (i % 4 ? 4 : 8), 1.2, i % 4 ? 8 : 16); } }); c.fillStyle = `rgb(${INK})`; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); ring(c, x, y, 11, col, 1.6); c.fillStyle = col; c.fillRect(x - .8, y - 7, 1.6, 7); c.fillRect(x, y - .8, 5, 1.6); }
  else if (v === 2) { both(s => { quill(c, [[x + s * 10, y], [x + s * w * .16, y - 10], [x + s * w * .3, y + 8], [x + s * w * .5, y - 1]], 3, col, true); for (let i = 1; i < 6; i++) { const px = x + s * w * .07 * i, up = i % 2 ? -1 : 1; leaf(c, px, y - 1, 21 - i * 1.6, (s > 0 ? 0 : 180) + s * up * 38, GOLD(.75 - i * .07)); } }); blossom(c, x, y, 11, 18); }
  else if (v === 3) { quill(c, [[x - w * .5, y + 2], [x - w * .2, y - 5], [x + w * .2, y + 5], [x + w * .5, y - 2]], 7, GOLD(.75)); c.save(); c.globalCompositeOperation = 'source-atop'; const R = rnd(8); for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(${INK},.55)`; c.fillRect(x - w * .1 + R() * w * .6, y - 5 + R() * 9, 20 + R() * 50, 1); } c.restore(); }
  else if (v === 4) { base(1.4); both(s => { c.fillStyle = GOLD(.4); c.fillRect(s > 0 ? x + 40 : x - 40 - w * .24, y + 6, w * .24, 1); }); for (let i = -3; i <= 3; i++) turned(c, x, y + 3, i * 24, () => shape(c, [[-2.4, -7], [0, -23 + Math.abs(i) * 2], [2.4, -7]], col)); gem(c, x, y + 2, 5, col); }
  else if (v === 5) { base(1.2); [-2, -1, 0, 1, 2].forEach(i => { const px = x + i * 30, r = i ? 6.5 - Math.abs(i) * .8 : 9; c.fillStyle = `rgb(${INK})`; c.beginPath(); c.arc(px, y, r + 4, 0, 7); c.fill(); ring(c, px, y, r, col, 1.2); c.fillStyle = col; c.beginPath(); if (!i) c.arc(px, y, r, 0, 7); else { const s = Math.sign(i); c.arc(px, y, r, -Math.PI / 2, Math.PI / 2, s < 0); c.ellipse(px, y, r * (Math.abs(i) > 1 ? .55 : .1), r, 0, Math.PI / 2, -Math.PI / 2, s > 0); } c.fill(); }); }
  else { both(s => { quill(c, [[x + s * 14, y], [x + s * w * .15, y - 14], [x + s * w * .25, y + 11], [x + s * w * .5, y]], 3.4, col); quill(c, [[x + s * w * .11, y - 5], [x + s * w * .16, y - 27], [x + s * w * .28, y - 23], [x + s * w * .245, y - 10]], 2.6, col); quill(c, [[x + s * w * .245, y - 10], [x + s * w * .23, y - 3], [x + s * w * .19, y - 7], [x + s * w * .208, y - 13]], 2, col); quill(c, [[x + s * w * .2, y + 4], [x + s * w * .26, y + 22], [x + s * w * .35, y + 16], [x + s * w * .32, y + 6]], 2.4, col); leaf(c, x + s * w * .33, y + 1, 15, s > 0 ? -24 : 204, GOLD(.6)); }); gem(c, x, y, 8, null, col, 1.5); gem(c, x, y, 3, col); }
}
const inkSeed = (k, n) => n + k.vs * 13;
STYLES.ink = {
  panel(k) {
    const c = k.c, v = k.va, w = 470, x = k.left ? 80 : W - w - 80, L = k.card.items.length ? stack(k, w, 640, INKP) : { total: 0 }, h = 170 + L.total, y = (H - h) / 2, cx = x + w / 2, s = k.left ? 1 : -1, out = k.left ? 0 : W, inner = k.left ? x + w : x;
    k.base(() => {
      wash(c, k.left ? 0 : W - 820, 0, 820, H, k.left ? [0, 0, 420, 0] : [420, 0, 0, 0], inkSeed(k, 7), .86); const R = rnd(inkSeed(k, 3));
      if (v === 1) { dial(c, out + s * 40, H - 30, 330, .3, true); dial(c, inner + s * 60, y - 6, 62, .42); }
      if (v === 2) { if (y > 170) branch(c, out - s * 10, Math.min(70, y - 200), s, 1, 470, R); if (y > 90) branch(c, out - s * 10, H - 40, s, -1, 420, R); }
      if (v === 3) ash(c, inner + s * 64, y - 60, 460, h + 120, s, R, 300);
      if (v === 4) nouveau(c, x - 46, y - 48, w + 92, h + 100);
      if (v === 5) halfMoon(c, cx, y + 34, 176, .15, true);
      put(c, k.card.title, cx, y + 44, F.serif, IVORY, { size: 64, max: w, align: 'center', track: .12 }); inkLine(c, v, cx, y + 110, w * .94);
      scatter(c, k, k.left ? [[x + w + 44, y + 8, 15, 35], [x + w + 86, y + 74, 9, 80]] : [[x - 44, y + 8, 15, 35], [x - 86, y + 74, 9, 80]], R => [inner + s * ((v === 4 ? 74 : 34) + R() * 210), 90 + R() * (H - 200)], [7, 4, 5, 5, 5, 5][v]);
    });
    column(k, x, y + 160, w, L.total + 1, INKP, inkText, y => inkRule(c, x, y, w));
  },
  wide(k) {
    const c = k.c, v = k.va;
    k.base(() => {
      c.fillStyle = `rgba(${INK},.72)`; c.fillRect(0, 0, W, H); wash(c, 0, 0, W, H, [360, 0, 360, 0], inkSeed(k, 21), .8); const R = rnd(inkSeed(k, 9));
      const lit = c.createRadialGradient(960, 330, 0, 960, 330, 800); lit.addColorStop(0, 'rgba(150,132,104,.2)'); lit.addColorStop(1, 'rgba(150,132,104,0)'); c.fillStyle = lit; c.fillRect(0, 0, W, H);
      if (v === 0) { for (const [r, a, l] of [[430, .16, 1.5], [442, .1, 1], [500, .14, 1.5]]) ring(c, 960, 540, r, GOLD(a), l); for (let i = 0; i < 120; i++) turned(c, 960, 540, i * 3, () => { c.fillStyle = GOLD(.15); c.fillRect(-.7, -500, 1.4, i % 10 ? 10 : 34); }); for (let i = 0; i < 12; i++) turned(c, 960, 540, i * 30, () => gem(c, 0, -471, 5, GOLD(.3))); }
      if (v === 1) { dial(c, 960, 560, 620, .13, true); dial(c, 120, 150, 210, .2, true); dial(c, 1830, 960, 260, .2, true); }
      if (v === 2) { branch(c, -10, 40, 1, 1, 560, R); branch(c, W + 10, 40, -1, 1, 560, R); branch(c, W + 10, H - 40, -1, -1, 460, R); branch(c, -10, H - 40, 1, -1, 460, R); }
      if (v === 3) { ash(c, 0, 120, 620, 840, 1, R, 300); ash(c, W, 120, 620, 840, -1, R, 300); }
      if (v === 4) nouveau(c, 64, 60, W - 128, H - 120, 2);
      if (v === 5) { halfMoon(c, 960, 262, 214, .17, true); for (const r of [520, 760, 1000]) ring(c, 960, 262, r, GOLD(.1), 1.2); for (let i = 0; i < 46; i++) star(c, R() * W, R() * H, 2 + R() * 6, GOLD(.15 + R() * .35), 4, .24); }
      put(c, k.card.title, 960, 258, F.serif, IVORY, { size: 122, max: 1500, align: 'center', track: .16 }); inkLine(c, v, 960, 372, 760);
      scatter(c, k, [[300, 210, 20, 20], [372, 292, 11, 70], [1622, 846, 22, 40], [1548, 912, 11, 100]], (R, i) => i % 3 === 2 ? [260 + R() * 1400, R() < .5 ? 60 + R() * 60 : 990 + R() * 40] : [(i % 2 ? 70 : 1700) + R() * 150, 120 + R() * 820], 9);
    });
    grid(k, 190, 460, W - 380, 460, 120, { hf: F.serif, hs: 60, bf: thinSans, hotf: F.sans, bs: 43, lh: 1.55, gap: 0, ic: 170 }, { ...inkText, align: 'center' }, (x, y, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, GOLD(0)); g.addColorStop(.5, GOLD(.4)); g.addColorStop(1, GOLD(0)); c.fillStyle = g; c.fillRect(x, y, 1.4, h); gem(c, x + .7, y + h / 2, 6, GOLD(.8)); });
  },
  pop(k) {
    const c = k.c, v = k.va, r = rows2(k), t = r[0] || '', z = Math.min(1, 1240 / (widthOf(c, t, F.serif(176)) * 1.1)), w0 = widthOf(c, t, F.serif(176 * z)) * 1.1, b = two(k, r[1], F.serif, 60, w0 + 60, .14), w = Math.max(w0, b.w - 60), h = r[1] ? 470 + b.e : 340, y = 540 - h / 2;
    k.base(() => {
      wash(c, 960 - w / 2 - 330, y, w + 660, h, [400, 110, 400, 110], inkSeed(k, 33), .9); const R = rnd(inkSeed(k, 6)), e = w / 2 + 70;
      if (v === 1) dial(c, 960, 540, h * .56, .26, true);
      if (v === 2) { branch(c, 960 - e - 330, y + 70, 1, 1, 330, R); branch(c, 960 + e + 330, y + h - 60, -1, -1, 330, R); }
      if (v === 3) { ash(c, 960 - w / 2 - 74, y + 60, 400, h - 110, -1, R, 200); ash(c, 960 + w / 2 + 74, y + 60, 400, h - 110, 1, R, 200); }
      if (v === 4) nouveau(c, 960 - e - 20, y + 24, e * 2 + 40, h - 48, 1.2);
      if (v === 5) halfMoon(c, 960, y + h * .42, h * .42, .15, true);
      put(c, t, 960, y + (r[1] ? 176 : 156), F.serif, IVORY, { size: 176 * z, align: 'center', track: .1 }); inkLine(c, v, 960, y + (r[1] ? 292 : 268), Math.min(760, w));
      if (r[1]) put(c, r[1], 960, y + 356 + b.e / 2, F.serif, '#cfc6b4', { size: b.size, align: 'center', track: .14 });
      scatter(c, k, [[960 - w / 2 - 74, y + 96, 20, 25], [960 - w / 2 - 128, y + 160, 11, 80], [960 + w / 2 + 84, y + h - 110, 16, -35]], (R, i) => [960 + (i % 2 ? 1 : -1) * (w / 2 + (v === 4 ? 120 : 50) + R() * 190), y + 30 + R() * (h - 60)], [8, 5, 5, 5, 6, 6][v]);
    });
  },
  bar(k) {
    const c = k.c, v = k.va, s = sub(k), b = two(k, s, thinSans, 35, 1400), w = Math.max(widthOf(c, k.card.title, F.serif(58)) * 1.08, b.w), B = H - b.e, x = v === 1 || v === 5 ? 208 : v === 4 ? 150 : 136, m = s ? B - 230 + b.e / 2 : B - 254;
    k.base(() => {
      wash(c, 0, B - 370, Math.min(1500, w) + 560, 270 + b.e, [0, 80, 420, 80], inkSeed(k, 41), .88); const R = rnd(inkSeed(k, 4));
      if (v === 1) dial(c, 118, m, 66, .75); else if (v === 5) halfMoon(c, 122, m, 48, .62); else if (v === 4) nouveau(c, 96, B - 314, w + 112, (s ? 176 : 118) + b.e, .55); else { quill(c, [[105, B - 292], [103, B - 260], [107, B - 230], [105, B - (s ? 170 : 212) + b.e]], v === 3 ? 7 : 3, GOLD(.85)); gem(c, 105, B - 298, 5, GOLD(.9)); }
      if (v === 2) branch(c, x + w + 300, B - 320, -1, 1, 250, R); if (v === 3) ash(c, x + w + 90, B - 320, 380, 170 + b.e, 1, R, 170);
      put(c, k.card.title, x, B - 254, F.serif, IVORY, { size: 58, max: 1400, track: .08 }); if (s) put(c, s, x + 1, H - 190 - b.e / 2, thinSans, '#d0cabd', { size: b.size });
      scatter(c, k, [[w + 210, B - 276, 14, -30], [w + 262, B - 226, 8, 40]], R => [x + w + (v === 4 ? 110 : 50) + R() * 260, B - 330 + R() * (170 + b.e)], [5, 4, 3, 4, 4, 4][v]);
    });
  },
};
