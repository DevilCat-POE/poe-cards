// 字卡繪製。每張都畫在 1920×1080 的透明畫布上，丟進時間軸就在正確位置。
// STYLES[風格][卡片種類](畫筆) → 用 k.base(fn) 畫底、k.item(i, fn) 畫第 i 個重點，動態輸出才能一點一點出現。
const W = 1920, H = 1080;
const TAGS = { '直': 'panel', '橫': 'wide', '大字': 'pop', '條': 'bar' };
const NAMES = { panel: '側邊整理卡', wide: '全螢幕段落卡', pop: '綜藝大字', bar: '標題條' };
const STYLE_NAMES = { stone: '石板', item: '物品框', doc: '紀錄片', tape: '手作紙條', cat: '頻道色塊' };
const F = {
  sans: (s, w = 700) => `${w} ${s}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`,
  serif: s => `600 ${s}px "Noto Serif TC", serif`,
  round: s => `400 ${s}px "Huninn", "Microsoft JhengHei", sans-serif`,
};

function parseCards(text, def) {
  return text.replace(/\r/g, '').split(/\n\s*\n/).map(b => b.split('\n').map(s => s.trim()).filter(Boolean))
    .filter(b => b.length).map(lines => {
      let style = def;
      const m = lines[0].match(/^[\[［【](直|橫|大字|條)[\]］】]\s*/);
      if (m) { style = TAGS[m[1]]; lines[0] = lines[0].slice(m[0].length); if (!lines[0]) lines.shift(); }
      const [title = '', ...rest] = lines;
      return { style, title, lines: rest, items: rest.map(l => {
        const p = l.match(/^([^：:]{1,14})[：:]\s*(.+)$/);
        return p ? { head: p[1], body: p[2] } : { head: '', body: l };
      }) };
    });
}

// ── 文字 ──
const plain = s => s.replace(/\*/g, '');
const KEEP = /(火冰電|[一二三四五六七八九十兩幾]+(?:件事|[件個步點種招張次條顆]))/; // 斷詞器會切錯的詞
const seg = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
function tokens(s) { // *重點* → hot；照詞斷行，英數整串不拆，6 字內的重點也不拆
  const out = []; let hot = false;
  for (const t of s.split('*').flatMap((p, i, a) => i ? ['*', p] : [p])) {
    if (t === '*') { hot = !hot; continue; }
    if (hot && t.length <= 6) { out.push({ t, hot }); continue; }
    for (const q of t.match(/[A-Za-z0-9.,%+\-/&'×]+|\s|[^A-Za-z0-9.,%+\-/&'×\s]+/gu) || [])
      if (/^[A-Za-z0-9.,%+\-/&'×\s]/.test(q)) out.push({ t: q, hot }); else for (const u of q.split(KEEP)) if (KEEP.test(u)) out.push({ t: u, hot }); else for (const w of seg.segment(u)) out.push({ t: w.segment, hot });
  }
  return out;
}
const rowW = r => r.length ? r.at(-1).x + r.at(-1).w : 0;
function wrap(c, s, w) {
  const fill = max => {
    const rows = [[]]; let x = 0;
    for (const k of tokens(s)) {
      const kw = c.measureText(k.t).width;
      if (kw > w && k.t.length > 1) { for (const ch of k.t) { const z = c.measureText(ch).width; if (x + z > max && x) { rows.push([]); x = 0; } rows.at(-1).push({ t: ch, hot: k.hot, x, w: z }); x += z; } continue; }
      if (x + kw > max && rows.at(-1).length && !/^[，。、！？：；）」』…,.!?]$/.test(k.t)) { rows.push([]); x = 0; }
      if (!x && k.t === ' ') continue;
      rows.at(-1).push({ ...k, x, w: kw }); x += kw;
    }
    return rows;
  };
  const a = fill(w); if (a.length < 2) return a;
  // 各行盡量一樣長，不要最後掛一兩個字
  for (let m = w * .55; m < w; m += w * .03) { const b = fill(m); if (b.length === a.length) return b; }
  return a;
}
function put(c, s, x, y, font, color, o = {}) { // y = 文字中線；回傳寬度
  let size = o.size; c.font = font(size); let w = c.measureText(s).width;
  if (o.max && w > o.max) { size *= o.max / w; c.font = font(size); w = c.measureText(s).width; }
  c.textAlign = o.align || 'left'; c.textBaseline = 'middle'; c.fillStyle = color;
  if (o.stroke) { c.lineJoin = 'round'; c.strokeStyle = o.strokeColor || '#000'; c.lineWidth = o.stroke * size; c.strokeText(s, x, y); }
  c.fillText(s, x, y); return w;
}
const widthOf = (c, s, f) => { c.font = f; return c.measureText(s).width; };
function shadowed(c, blur, fn, col = 'rgba(0,0,0,.8)') { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetY = 2; fn(); c.restore(); }

// 量好每個重點的高度，太多字就整組縮小。m: {hf,hs,bf,bs,lh,gap,ic}
function stack(k, w, h, m) {
  const c = k.c;
  for (let z = 1; ; z -= .04) {
    const hs = m.hs * z, bs = m.bs * z, gap = m.gap * z;
    const list = k.card.items.map((it, i) => {
      const ic = k.icons[i] ? m.ic * z : 0, tw = w - (ic && !m.top ? ic + 26 * z : 0);
      c.font = m.bf(bs); const rows = wrap(c, it.body, tw), hh = it.head ? hs * 1.42 : 0, th = hh + rows.length * bs * m.lh;
      return { it, i, ic, tw, rows, hs, bs, hh, th, h: m.top && ic ? th + ic + 24 * z : Math.max(th, ic) };
    });
    const total = m.cols ? Math.max(...list.map(a => a.h)) : list.reduce((a, b) => a + b.h, 0) + gap * (list.length - 1);
    if (total <= h || z < .4) return { list, total, gap, z };
  }
}
// 畫一組「小標＋內文」。s: {hc,bc,hot,align,mark}
function block(k, b, x, y, m, s) {
  const c = k.c, mid = s.align === 'center'; let tx = x;
  if (b.ic) {
    const img = k.icons[b.i], z = Math.min(b.ic / img.width, b.ic / img.height), iw = img.width * z, ih = img.height * z;
    const ix = m.top ? (mid ? x + (b.tw - b.ic) / 2 : x) : x, iy = m.top ? y : y + (b.h - b.ic) / 2;
    c.drawImage(img, ix + (b.ic - iw) / 2, iy + (b.ic - ih) / 2, iw, ih);
    if (m.top) y += b.h - b.th; else { tx = x + b.ic + 26; y += (b.h - b.th) / 2; }
  }
  if (b.it.head) put(c, plain(b.it.head), mid ? tx + b.tw / 2 : tx, y + b.hs * .62, m.hf, s.hc, { size: b.hs, max: b.tw, align: mid ? 'center' : 'left' });
  y += b.hh; c.textAlign = 'left'; c.textBaseline = 'middle';
  b.rows.forEach((r, n) => {
    const ox = mid ? tx + (b.tw - rowW(r)) / 2 : tx, cy = y + b.bs * m.lh * (n + .5);
    for (const t of r) {
      if (t.hot && s.mark) { c.fillStyle = s.mark; c.fillRect(ox + t.x - 1, cy - b.bs * .12, t.w + 2, b.bs * .66); }
      c.font = (t.hot && m.hotf || m.bf)(b.bs); c.fillStyle = t.hot ? s.hot : s.bc; c.fillText(t.t, ox + t.x, cy);
    }
  });
}
// 直排：把重點由上往下排，between(x,y) 畫分隔
function column(k, x, y, w, h, m, s, between, valign = 0) {
  if (!k.card.items.length) return; const L = stack(k, w, h, m); let cy = y + (h - L.total) * valign;
  L.list.forEach((b, i) => { const top = cy; k.item(i, () => { if (i && between) between(top - L.gap / 2); block(k, b, x, top, m, s); }); cy += b.h + L.gap; });
}
// 橫排：1～3 個一列，4 個以上兩列
function grid(k, x, y, w, h, g, m, s, between) {
  const n = k.card.items.length; if (!n) return; const cols = n < 4 ? n : Math.ceil(n / 2), rows = n < 4 ? 1 : 2;
  const cw = (w - g * (cols - 1)) / cols, rh = (h - 60 * (rows - 1)) / rows, L = stack(k, cw, rh, { ...m, cols: true });
  L.list.forEach((b, i) => {
    const r = i / cols | 0, q = i % cols, bx = x + q * (cw + g), by = y + r * (rh + 60) + (s.top ? 0 : (rh - L.total) / 2);
    k.item(i, () => { if (q && between) between(bx - g / 2, y + r * (rh + 60), rh); block(k, b, bx, by, { ...m, top: true }, s); });
  });
}
const rows2 = k => [k.card.title, ...k.card.lines].map(plain).filter(Boolean);
const sub = k => plain(k.card.lines.join('　'));
function veil(c, left, w, solid, a) { // 邊緣壓暗：文字底下全暗，再慢慢淡掉
  const e = left ? 0 : W, g = c.createLinearGradient(e, 0, left ? w : W - w, 0); g.addColorStop(0, `rgba(8,8,9,${a})`);
  for (let i = 0; i <= 8; i++) { const p = i / 8; g.addColorStop(solid + (1 - solid) * p, `rgba(8,8,9,${a * (1 - p * p * (3 - 2 * p))})`); }
  c.fillStyle = g; c.fillRect(left ? 0 : W - w, 0, w, H);
}

const STYLES = {
  // 1 石板：你的底圖＋單色字，沒有任何發光
  stone: {
    panel(k) {
      const c = k.c, z = H / 2208, w = 1242 * z, x = k.left ? 0 : W - w;
      k.base(() => {
        c.drawImage(k.bg, x, 0, w, H); const g = c.createLinearGradient(0, 90, 0, 420); g.addColorStop(0, 'rgba(10,10,11,0)'); g.addColorStop(1, 'rgba(10,10,11,.45)'); c.fillStyle = g; c.fillRect(x, 0, w, H);
        put(c, plain(k.card.title), x + 632 * z, 192 * z, F.serif, '#d8d2c6', { size: 38, max: 270, align: 'center' });
      });
      column(k, x + 52, 232, w - 104, H - 290, { hf: F.sans, hs: 42, bf: s => F.sans(s, 400), hotf: F.sans, bs: 34, lh: 1.46, gap: 52, ic: 104 },
        { hc: '#efeae0', bc: '#b5afa4', hot: '#e8e2d6' }, y => { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 52, y, w - 104, 1); }, .35);
    },
    wide(k) {
      const c = k.c, s = .8, w = 1242 * s, x = (W - w) / 2, h = 2208 * s;
      k.base(() => {
        for (const m of [x, x + w]) { c.save(); c.translate(m, 0); c.scale(-1, 1); c.drawImage(k.bg, m === x ? 0 : -w, 0, w, h); c.restore(); }
        c.drawImage(k.bg, x, 0, w, h); c.fillStyle = 'rgba(10,10,11,.45)'; c.fillRect(0, 0, W, H);
        put(c, plain(k.card.title), x + 632 * s, 192 * s, F.serif, '#d8d2c6', { size: 60, max: 460, align: 'center' });
      });
      grid(k, 170, 400, W - 340, 540, 120, { hf: F.sans, hs: 64, bf: s => F.sans(s, 400), hotf: F.sans, bs: 46, lh: 1.5, gap: 0, ic: 180 },
        { hc: '#efeae0', bc: '#b5afa4', hot: '#efeae0' }, (x, y, h) => { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y + h * .12, 1, h * .76); });
    },
    pop(k) { // 白字黑邊，不加漸層
      const c = k.c, r = rows2(k); let y = 540 - (r.length - 1) * 95;
      k.base(() => r.forEach((t, i) => { put(c, t, 960, y, s => F.sans(s, 900), i ? '#cfc9bd' : '#f3efe6', { size: i ? 116 : 200, max: 1600, align: 'center', stroke: .16, strokeColor: '#0d0d0e' }); y += 190; }));
    },
    bar(k) {
      const c = k.c, t = plain(k.card.title), s = sub(k), w = Math.max(widthOf(c, t, F.serif(50)), widthOf(c, s, F.sans(32, 400))) + 96, h = s ? 150 : 100, y = H - 150 - h;
      k.base(() => {
        c.save(); c.beginPath(); c.rect(90, y, w, h); c.clip(); c.drawImage(k.bg, 60, 900, 1100, 1100 * h / w, 90, y, w, h); c.fillStyle = 'rgba(10,10,11,.5)'; c.fillRect(90, y, w, h); c.restore();
        c.strokeStyle = 'rgba(216,210,198,.35)'; c.lineWidth = 1; c.strokeRect(90.5, y + .5, w - 1, h - 1);
        put(c, t, 138, y + (s ? 52 : h / 2), F.serif, '#e4decf', { size: 50 }); if (s) put(c, s, 138, y + 108, z => F.sans(z, 400), '#b5afa4', { size: 32 });
      });
    },
  },

  // 2 物品框：玩家最熟的遊戲說明框，字色照物品詞綴
  item: {
    panel(k) {
      const c = k.c, w = 640, x = k.left ? 70 : W - w - 70, m = { hf: F.serif, hs: 33, bf: F.serif, bs: 35, lh: 1.45, gap: 40, ic: 100, top: true };
      const L = k.card.items.length ? stack(k, w - 80, 820, m) : { total: 0 }, h = L.total + 150, y = (H - h) / 2;
      k.base(() => frame(c, x, y, w, h, plain(k.card.title)));
      column(k, x + 40, y + 114, w - 80, L.total + 1, m, { hc: '#8f8a80', bc: '#8a8af5', hot: '#f2f2f2', align: 'center' }, y => rule(c, x + w / 2, y, 330));
    },
    wide(k) {
      const c = k.c;
      k.base(() => { c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(0, 0, W, H); frame(c, 130, 190, W - 260, 700, plain(k.card.title), 1.5); });
      grid(k, 200, 350, W - 400, 480, 90, { hf: F.serif, hs: 46, bf: F.serif, bs: 48, lh: 1.5, gap: 0, ic: 180 }, { hc: '#8f8a80', bc: '#8a8af5', hot: '#f2f2f2', align: 'center' });
    },
    pop(k) { // 像地上掉落物的標籤
      const c = k.c, r = rows2(k); let y = 540 - (r.length > 1 ? 175 : 95);
      k.base(() => r.forEach((t, i) => {
        const s = i ? 78 : 128, z = Math.min(1, 1500 / widthOf(c, t, F.serif(s))), w = widthOf(c, t, F.serif(s * z)) + 110, h = s * 1.5;
        c.fillStyle = i ? 'rgba(0,0,0,.86)' : '#5a2c10'; c.fillRect(960 - w / 2, y, w, h); c.strokeStyle = i ? '#6d6d6d' : '#d9834a'; c.lineWidth = 3; c.strokeRect(960 - w / 2, y, w, h);
        put(c, t, 960, y + h / 2, F.serif, i ? '#c8c8c8' : '#f4dcc8', { size: s * z, align: 'center' }); y += h + 14;
      }));
    },
    bar(k) {
      const c = k.c, t = plain(k.card.title), s = sub(k), w = Math.max(widthOf(c, t, F.serif(46)), widthOf(c, s, F.serif(32))) + 110, h = s ? 158 : 84, y = H - 150 - h;
      k.base(() => { frame(c, 90, y, w, h, t, 1); if (s) put(c, s, 90 + w / 2, y + 116, F.serif, '#8a8af5', { size: 32, align: 'center' }); });
    },
  },

  // 3 紀錄片：沒有框，畫面邊緣壓暗，只靠字級
  doc: {
    panel(k) {
      const c = k.c, w = 560, x = k.left ? 96 : W - w - 96;
      k.base(() => { veil(c, k.left, 1080, .62, .9); put(c, plain(k.card.title), x, 150, s => F.sans(s, 400), '#ffffff', { size: 34, max: w }); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 190, w, 1); });
      column(k, x, 240, w, 700, { hf: F.sans, hs: 54, bf: s => F.sans(s, 400), hotf: F.sans, bs: 36, lh: 1.5, gap: 50, ic: 110 }, { hc: '#ffffff', bc: '#d8dadc', hot: '#ffffff' });
    },
    wide(k) {
      const c = k.c, d = k.card.items.length < 4 ? 90 : 0; // 重點少時整組往下，放在畫面中間
      k.base(() => { c.fillStyle = 'rgba(9,9,10,.86)'; c.fillRect(0, 0, W, H); put(c, plain(k.card.title), 160, 270 + d, F.sans, '#ffffff', { size: 112, max: 1500 }); });
      const n = k.card.items.length, m = { hf: F.sans, hs: 50, bf: s => F.sans(s, 400), hotf: F.sans, bs: 42, lh: 1.55, gap: 0, ic: 160 };
      grid(k, 160, 440 + d, W - 320, n > 3 ? 560 : 450, 80, m, { hc: '#ffffff', bc: '#b9bbbe', hot: '#ffffff', top: true });
      if (n && n < 4) { const g = 80, cw = (W - 320 - g * (n - 1)) / n; k.base(() => { c.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < n; i++) c.fillRect(160 + i * (cw + g), 410 + d, cw, 1); }); }
    },
    pop(k) {
      const c = k.c, r = rows2(k); let y = H - 250 - (r.length - 1) * 100; // 底下留給字幕
      k.base(() => { const g = c.createLinearGradient(0, H, 0, 300); g.addColorStop(0, 'rgba(8,8,9,.88)'); g.addColorStop(.45, 'rgba(8,8,9,.66)'); g.addColorStop(1, 'rgba(8,8,9,0)'); c.fillStyle = g; c.fillRect(0, 300, W, H - 300);
        r.forEach((t, i) => { put(c, t, 120, i ? y + 30 : y - 40, s => F.sans(s, i ? 400 : 900), i ? '#d0d2d4' : '#fff', { size: i ? 60 : 168, max: 1680 }); y += 80; }); });
    },
    bar(k) {
      const c = k.c, s = sub(k), y = H - 230;
      k.base(() => { c.save(); c.translate(0, y + 20); c.scale(1, .3); const g = c.createRadialGradient(260, 0, 0, 260, 0, 900); g.addColorStop(0, 'rgba(8,8,9,.8)'); g.addColorStop(.5, 'rgba(8,8,9,.5)'); g.addColorStop(1, 'rgba(8,8,9,0)'); c.fillStyle = g; c.fillRect(0, -900, 1200, 1800); c.restore(); shadowed(c, 18, () => { c.fillStyle = '#fff'; c.fillRect(110, y - 36, 3, s ? 118 : 72); put(c, plain(k.card.title), 140, y, F.sans, '#fff', { size: 58, max: 1400 }); if (s) put(c, s, 140, y + 60, z => F.sans(z, 400), '#e2e3e4', { size: 36, max: 1400 }); }); });
    },
  },

  // 4 手作紙條：剪紙貼上去，重點用螢光筆
  tape: {
    panel(k) {
      const c = k.c, w = 600, x = k.left ? 70 : W - w - 70, m = { hf: F.round, hs: 44, bf: F.round, bs: 34, lh: 1.42, gap: 62, ic: 100 };
      const n = k.card.items.length, L = n ? stack(k, w - 70, 800 - n * 6, m) : { list: [], total: 0, gap: 0 }; let y = (H - L.total - 130) / 2;
      const t = plain(k.card.title), ts = Math.min(54, 54 * 480 / widthOf(c, t, F.round(54))), tw = widthOf(c, t, F.round(ts)) + 64;
      k.base(() => paper(c, x - 14, y - 6, tw, 84, '#1b1b1b', -1.6, 5, () => put(c, t, 32, 43, F.round, '#fff', { size: ts })));
      y += 124;
      L.list.forEach((b, i) => { const top = y; k.item(i, () => paper(c, x, top - 22, w, b.h + 40, '#f3f0e8', [.5, -.6, .35, -.4][i % 4], i + 11, () => block(k, b, 34, 20, m, { hc: '#171717', bc: '#3b3a38', hot: '#171717', mark: '#ffdf4a' }))); y += b.h + L.gap; });
    },
    wide(k) {
      const c = k.c, n = k.card.items.length, t = plain(k.card.title), ts = Math.min(104, 104 * 1300 / widthOf(c, t, F.round(104))), tw = widthOf(c, t, F.round(ts)) + 110;
      k.base(() => { c.fillStyle = 'rgba(16,16,17,.62)'; c.fillRect(0, 0, W, H); paper(c, 960 - tw / 2, 130, tw, 160, '#1b1b1b', -1.2, 3, () => put(c, t, 55, 82, F.round, '#fff', { size: ts })); });
      if (!n) return;
      const cols = n < 4 ? n : Math.ceil(n / 2), rs = n < 4 ? 1 : 2, g = 44, cw = (W - 260 - g * (cols - 1)) / cols, m = { hf: F.round, hs: rs > 1 ? 52 : 64, bf: F.round, bs: rs > 1 ? 38 : 46, lh: 1.45, gap: 0, ic: 150, top: true, cols: true };
      const L = stack(k, cw - 90, (640 - g * (rs - 1)) / rs - 90, m), bh = Math.max(L.total + 90, rs > 1 ? 0 : 340);
      L.list.forEach((b, i) => { const r = i / cols | 0, y = 350 + (640 - bh * rs - g * (rs - 1)) / 2 + r * (bh + g); k.item(i, () => paper(c, 130 + (i % cols) * (cw + g), y, cw, bh, '#f3f0e8', [-.8, .6, -.4, .7][i % 4], i + 21, () => block(k, b, 45, (bh - b.h) / 2, m, { hc: '#171717', bc: '#3b3a38', hot: '#171717', mark: '#ffdf4a' }))); });
    },
    pop(k) {
      const c = k.c, r = rows2(k); let y = 540 - (r.length > 1 ? 210 : 125);
      k.base(() => r.forEach((t, i) => {
        const s = i ? 100 : 180, z = Math.min(1, 1450 / widthOf(c, t, F.round(s))), w = widthOf(c, t, F.round(s * z)) + s * .7, h = s * 1.36, x = 960 - w / 2 + (i ? 90 : 0);
        paper(c, x, y, w, h, i ? '#1b1b1b' : '#ffdf4a', i ? .8 : -2, i + 7, () => put(c, t, w / 2, h * .52, F.round, i ? '#fff' : '#171717', { size: s * z, align: 'center', stroke: i ? 0 : .025, strokeColor: '#171717' })); y += h - 8;
      }));
    },
    bar(k) {
      const c = k.c, t = plain(k.card.title), s = sub(k), w = widthOf(c, t, F.round(58)) + 80, y = H - 290;
      k.base(() => { if (s) paper(c, 120, y + 84, widthOf(c, s, F.round(36)) + 64, 66, '#1b1b1b', .4, 9, () => put(c, s, 32, 34, F.round, '#fff', { size: 36 })); paper(c, 90, y, w, 94, '#f3f0e8', -1, 4, () => put(c, t, 40, 49, F.round, '#171717', { size: 58 })); });
    },
  },

  // 5 頻道色塊：你頻道橫幅的藍綠色，大塊平塗
  cat: {
    panel(k) {
      const c = k.c, w = 600, x = k.left ? 0 : W - w;
      k.base(() => { c.fillStyle = '#121415'; c.fillRect(x, 0, w, H); c.fillStyle = TEAL; c.fillRect(x, 0, w, 190); put(c, plain(k.card.title), x + 48, 122, s => F.sans(s, 900), '#0c1211', { size: 84, max: w - 96 }); });
      column(k, x + 48, 250, w - 96, H - 320, { hf: F.sans, hs: 46, bf: s => F.sans(s, 400), hotf: F.sans, bs: 34, lh: 1.46, gap: 54, ic: 104 }, { hc: '#ffffff', bc: '#a9b0b0', hot: '#3fc9bd' });
    },
    wide(k) {
      const c = k.c, w = 620;
      k.base(() => { c.fillStyle = '#121415'; c.fillRect(0, 0, W, H); c.fillStyle = TEAL; c.fillRect(0, 0, w, H);
        c.font = F.sans(124, 900); const r = wrap(c, plain(k.card.title), w - 130); r.forEach((q, i) => put(c, q.map(t => t.t).join(''), 70, H - 130 - (r.length - 1 - i) * 150, s => F.sans(s, 900), '#0c1211', { size: 124, max: w - 120 })); });
      column(k, w + 100, 110, W - w - 210, H - 220, { hf: F.sans, hs: 68, bf: s => F.sans(s, 400), hotf: F.sans, bs: 46, lh: 1.45, gap: 84, ic: 170 }, { hc: '#ffffff', bc: '#a9b0b0', hot: '#3fc9bd' }, y => { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(w + 100, y, W - w - 210, 2); }, .5);
    },
    pop(k) {
      const c = k.c, r = rows2(k); let y = 540 - (r.length > 1 ? 200 : 125);
      k.base(() => r.forEach((t, i) => {
        const s = i ? 92 : 176, f = z => F.sans(z, 900), z = Math.min(1, 1500 / widthOf(c, t, f(s))), w = widthOf(c, t, f(s * z)) + s * .5, h = s * 1.32;
        c.fillStyle = i ? '#121415' : TEAL; c.fillRect(960 - w / 2, y, w, h); put(c, t, 960, y + h * .51, f, i ? '#fff' : '#0c1211', { size: s * z, align: 'center' }); y += h;
      }));
    },
    bar(k) {
      const c = k.c, t = plain(k.card.title), s = sub(k), f = z => F.sans(z, 900), w = widthOf(c, t, f(54)) + 72, y = H - 270;
      k.base(() => { c.fillStyle = TEAL; c.fillRect(90, y, w, 86); put(c, t, 126, y + 44, f, '#0c1211', { size: 54 }); if (s) { const q = z => F.sans(z, 400); c.fillStyle = '#121415'; c.fillRect(90, y + 86, widthOf(c, s, q(34)) + 72, 62); put(c, s, 126, y + 118, q, '#fff', { size: 34 }); } });
    },
  },
};
const TEAL = '#1aa79c';

function rule(c, x, y, w) { c.fillStyle = '#4a4640'; c.fillRect(x - w / 2, y, w, 1); }
function frame(c, x, y, w, h, title, z = 1) { // 遊戲物品說明框
  c.fillStyle = 'rgba(5,5,6,.93)'; c.fillRect(x, y, w, h); c.strokeStyle = '#4a4640'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
  const hh = 82 * z; c.fillStyle = '#2b1a10'; c.fillRect(x + 1, y + 1, w - 2, hh); c.fillStyle = '#7a451f'; c.fillRect(x + 1, y + hh, w - 2, 2);
  put(c, title, x + w / 2, y + hh / 2 + 2, F.serif, '#d98a52', { size: 46 * z, max: w - 60, align: 'center' });
}
function paper(c, x, y, w, h, col, deg, seed, inside) { // 剪得不太直的紙
  let a = seed * 9301; const R = () => ((a = (a * 9301 + 49297) % 233280) / 233280 - .5) * 2;
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(deg * Math.PI / 180); c.translate(-w / 2, -h / 2);
  c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.fillStyle = col; c.beginPath();
  c.moveTo(R() * 4, R() * 4); c.lineTo(w * .4, R() * 3); c.lineTo(w + R() * 5, R() * 4); c.lineTo(w + R() * 5, h + R() * 4); c.lineTo(w * .62, h + R() * 3); c.lineTo(R() * 5, h + R() * 4); c.closePath(); c.fill(); c.restore();
  inside(); c.restore();
}

// opt: bg 底圖、look 風格、side 左右、icons 圖示、popFont 大字字型、part（null 全部｜'bg'｜第幾個重點）
async function drawCard(cv, card, opt) {
  const txt = plain([card.title, ...card.lines].join('')) || '字';
  await Promise.allSettled([F.serif(40), F.sans(40, 400), F.sans(40), F.sans(40, 900), F.round(40)].map(f => document.fonts.load(f, txt)));
  cv.width = W; cv.height = H; const c = cv.getContext('2d'), part = opt.part ?? null;
  const own = card.style === 'pop' && opt.popFont, keep = { ...F };
  if (own) for (const n of ['sans', 'serif', 'round']) F[n] = s => `900 ${s}px "${opt.popFont}", "Noto Sans TC", sans-serif`;
  const gate = (hit, fn) => { if (part === null || hit) { c.save(); fn(); c.restore(); } };
  try {
    (STYLES[opt.look] || STYLES.doc)[card.style]({ c, card, bg: opt.bg, icons: opt.icons || [], left: opt.side === 'left',
      base: fn => gate(part === 'bg', fn), item: (i, fn) => gate(part === i, fn) });
  } finally { if (own) Object.assign(F, keep); }
}
