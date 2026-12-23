// 字卡繪製。每張都畫在 1920×1080 的透明畫布上，丟進時間軸就在正確位置。
// STYLES[風格][卡片種類](畫筆) → 用 k.base(fn) 畫底、k.item(i, fn) 畫第 i 個重點，動態輸出才能一點一點出現。
const W = 1920, H = 1080;
const TAGS = { '直': 'panel', '橫': 'wide', '大字': 'pop', '條': 'bar', '圖': 'image', '貼圖': 'stick', '迷因': 'meme' };
const NAMES = { panel: '側邊整理卡', wide: '全螢幕段落卡', pop: '綜藝大字', bar: '標題條', image: '只放圖片', stick: "綜藝貼圖", meme: "迷因影片" };
const STYLE_NAMES = { stone: '流亡黯道', item: '物品框', doc: '紀錄片', tape: '手作紙條', cat: '頻道色塊', punk: '龐克拼貼', ink: '油墨遠征', phantom: '怪盜紅黑', arena: '電競轉播', news: '報紙頭條', pixel: '像素冒險', vhs: '錄影帶' };
const F = {
  sans: (s, w = 700) => `${w} ${s}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`,
  serif: s => `600 ${s}px "Noto Serif TC", serif`,
  round: s => `400 ${s}px "Huninn", "Microsoft JhengHei", sans-serif`,
};

// 一張字卡的文字：第一行是標題。空一行（按兩次 Enter）才是下一個重點，只按一次 Enter 是同一個重點裡換行
function readCard(text) {
  const all = text.replace(/\r/g, '').trim().split('\n').map(s => s.trim()), [title = '', ...rest] = all;
  return { title, lines: rest.filter(Boolean), items: rest.join('\n').trim().split(/\n{2,}/).filter(Boolean).map(p => {
    const [first, ...more] = p.split('\n'), cs = chars(first), at = cs.findIndex(k => k.ch === '：' || k.ch === ':'), body = cs.slice(at + 1);
    return at > 0 && at < 15 && (body.some(k => k.ch.trim()) || more.length) ? { head: rich(cs.slice(0, at)), body: [rich(body).trim(), ...more].filter(Boolean).join('\n') } : { head: '', body: p };
  }) };
}
const isList = style => ['panel', 'wide', 'versus', 'rank', 'steps', 'notice'].includes(style); // 空一行分一項的種類
const eachLine = (style, text) => { const [t = '', ...l] = text.split('\n').map(s => s.trim()).filter(Boolean); return !l.length ? t : t + '\n' + l.join(isList(style) ? '\n\n' : '\n'); }; // 舊寫法：一行一個重點
function parseCards(text, def) { // 一次貼上：[直] 這類標記開始新的一張。卡裡面沒有空行的話，就當一行一個重點
  text = text.replace(/\r/g, ''); const TAG = new RegExp(`^\\s*[\\[［【](${Object.keys(TAGS).join('|')})(?:\\s*@?((?:\\d+:)?\\d{1,2}:\\d{2}))?[\\]］】][ \\t]*`); text = text.replace(/^```.*$/gm, '');
  if (!text.split('\n').some(l => TAG.test(l))) return text.split(/\n\s*\n/).filter(b => b.trim()).map(b => { const t = eachLine(def, b); return { style: def, text: t, ...readCard(t) }; });
  const out = []; for (const l of text.split('\n')) { const m = TAG.exec(l); if (m) out.push({ style: TAGS[m[1]], t: m[2] ? m[2].split(':').reduce((a, b) => a * 60 + +b, 0) : null, raw: [l.slice(m[0].length)] }); else if (out.length) out.at(-1).raw.push(l); else if (l.trim()) out.push({ style: def, raw: [l] }); }
  return out.map(({ style, raw, t: at }) => { let t = raw.map(s => s.trim()).join('\n').trim().replace(/\n{3,}/g, '\n\n'); t = isList(style) && /\n\n/.test(t) ? t.replace(/\n+/, '\n') : eachLine(style, t); return { style, t: at ?? null, text: t, ...readCard(t) }; });
}

// ── 文字 ──
// 標記：*重點*、{紅|字}、{粗|字}、{線|字}（底線）、{螢|字}（螢光筆），可以疊：{紅粗線|字}、{#ff8800|字}
const COLORS = { 白: '#ffffff', 灰: '#9c9a96', 紅: '#e5564b', 橙: '#dd8a4e', 黃: '#f2d95c', 綠: '#74c47c', 藍: '#8a9bf5', 紫: '#ba90ea' };
const ON_PAPER = { 黃: '#b07d00', 白: '#7d786e', 灰: '#7d786e', 紅: '#c22d22', 橙: '#b85a18', 綠: '#2f8140', 藍: '#3a4fc4', 紫: '#7b45b5' }; // 淺色紙底改用深一點的顏色
const PAPERS = ['tape', 'news'];
let paperLook = false, hotLog = null; // hotLog：動態輸出時記下每個重點字畫在哪裡
const colorOf = n => paperLook && ON_PAPER[n] || COLORS[n] || n;
function flags(s) {
  const a = {};
  for (const f of s.match(/#[0-9a-fA-F]{6}|./gu)) {
    if (f in COLORS) a.color = f; else if (f.length === 7) a.color = f; else if (f === '粗') a.bold = true; else if (f === '線') a.line = true; else if (f === '螢') a.mark = true; else if (f === '重') a.hot = true; else return null;
  }
  return a;
}
function chars(s) { // 每個字一筆：{ ch, a 樣式, i 在原文的位置 }
  const out = []; let hot = false, i = 0;
  while (i < s.length) {
    const m = s[i] === '{' && /^\{([^{}|\n]{1,24})\|([^{}\n]*)\}/.exec(s.slice(i)), a = m && flags(m[1]);
    if (a) { let p = i + m[1].length + 2; for (const ch of m[2]) { out.push({ ch, i: p, a: { ...a, hot: a.hot || hot } }); p += ch.length; } i += m[0].length; continue; }
    if (s[i] === '*') { hot = !hot; i++; continue; }
    const ch = String.fromCodePoint(s.codePointAt(i)); out.push({ ch, i, a: { hot } }); i += ch.length;
  }
  return out;
}
const flagText = a => (a.hot ? '重' : '') + (a.color || '') + (a.bold ? '粗' : '') + (a.line ? '線' : '') + (a.mark ? '螢' : '');
function runs(cs) { const out = []; for (const k of cs) { const f = flagText(k.a), l = out.at(-1); if (l && l.f === f) l.t += k.ch; else out.push({ f, t: k.ch, ...k.a }); } return out; }
const rich = cs => runs(cs).map(q => !q.f ? q.t : q.f === '重' ? `*${q.t}*` : `{${q.f}|${q.t}}`).join('');
const plain = s => chars(s).map(k => k.ch).join('');
const KEEP = /(火冰電|[一二三四五六七八九十兩幾]+(?:件事|[件個步點種招張次條顆]))/; // 斷詞器會切錯的詞
const seg = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
function tokens(s) { // 照詞斷行，英數整串不拆，6 字內的重點也不拆
  const out = [];
  for (const { t, f, ...a } of runs(chars(s))) {
    if (f && t.length <= 6) { out.push({ t, ...a }); continue; }
    for (const q of t.match(/[A-Za-z0-9.,%+\-/&'×]+|\s|[^A-Za-z0-9.,%+\-/&'×\s]+/gu) || [])
      if (/^[A-Za-z0-9.,%+\-/&'×\s]/.test(q)) out.push({ t: q, ...a });
      else for (const u of q.split(KEEP)) if (KEEP.test(u)) out.push({ t: u, ...a }); else for (const w of seg.segment(u)) out.push({ t: w.segment, ...a });
  }
  return out;
}
const rowW = r => r.length ? r.at(-1).x + r.at(-1).w : 0;
function wrap(c, s, w) {
  if (s.includes('\n')) return s.split('\n').flatMap(l => wrap(c, l, w));
  const fill = max => {
    const rows = [[]]; let x = 0;
    for (const k of tokens(s)) {
      const kw = c.measureText(k.t).width;
      if (kw > w && k.t.length > 1) { for (const ch of k.t) { const z = c.measureText(ch).width; if (x + z > max && x) { rows.push([]); x = 0; } rows.at(-1).push({ ...k, t: ch, x, w: z }); x += z; } continue; }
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
const heavier = f => f.replace(/^\d+/, w => +w >= 600 ? 900 : 700);
function drawRun(c, q, x, y, size, color) { // 畫一段同樣式的字；c.font 要先設好
  if (q.mark) { c.fillStyle = '#ffdf4a'; c.fillRect(x - size * .06, y - size * .6, q.w + size * .12, size * 1.18); }
  const col = q.color ? colorOf(q.color) : q.mark ? '#171717' : color;
  c.fillStyle = col; c.fillText(q.t, x, y);
  if (hotLog && (q.hot || q.mark || q.color)) hotLog.push({ t: q.t, x, y, w: q.w, size, col, font: c.font, ls: c.letterSpacing, m: c.getTransform() });
  if (q.line) c.fillRect(x, y + size * .56, q.w, Math.max(2, size * .07));
}
function put(c, s, x, y, font, color, o = {}) { // y = 文字中線；回傳寬度
  if (o.paper !== undefined && o.paper !== paperLook) { const was = paperLook; paperLook = o.paper; try { return put(c, s, x, y, font, color, o); } finally { paperLook = was; } } // 這塊底的深淺跟整張不同
  let size = o.size; const qs = runs(chars(s)), set = q => { c.font = q.bold ? heavier(font(size)) : font(size); };
  const measure = () => { let w = 0; for (const q of qs) { set(q); q.x = w; q.w = c.measureText(q.t).width; w += q.w; } return w; };
  if (o.track) c.letterSpacing = o.track * size + 'px';
  let w = measure(); if (o.max && w > o.max) { size *= o.max / w; w = measure(); }
  c.save(); c.translate(x, y); if (o.slant) c.transform(1, 0, -o.slant, 1, 0, 0);
  c.translate(o.align === 'center' ? -w / 2 : 0, 0); c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const outline = (lw, col) => { c.lineWidth = lw * size; for (const q of qs) { set(q); c.strokeStyle = col || (q.color ? colorOf(q.color) : color); c.strokeText(q.t, q.x, 0); } };
  if (o.stroke) outline(o.stroke, o.strokeColor || '#000'); c.shadowColor = 'transparent';
  if (o.fat) outline(o.fat); // 把圓體加粗
  if (o.edge) for (const q of qs) if (q.color && !q.mark) { set(q); c.lineWidth = o.edge * size; c.strokeStyle = '#111'; c.strokeText(q.t, q.x, 0); } // 彩色底上的彩色字加黑邊才看得清楚
  for (const q of qs) { set(q); drawRun(c, q, q.x, 0, size, color); }
  c.restore(); c.letterSpacing = '0px'; return w;
}
const widthOf = (c, s, f) => { c.font = f; return c.measureText(plain(s)).width; };
function shadowed(c, blur, fn, col = 'rgba(0,0,0,.8)') { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetY = 2; fn(); c.restore(); }

// 量好每個重點的高度，太多字就整組縮小。m: {hf,hs,bf,bs,lh,gap,ic}
function stack(k, w, h, m) {
  const c = k.c;
  for (let z = 1; ; z -= .04) {
    const hs = m.hs * z * k.z2, bs = m.bs * z * k.z2, gap = m.gap * z;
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
  if (b.it.head && s.headBox) s.headBox(tx, y - b.hs * .04, Math.min(b.tw, widthOf(c, b.it.head, m.hf(b.hs))), b.hs * 1.3, b.i);
  if (b.it.head) put(c, b.it.head, mid ? tx + b.tw / 2 : tx, y + b.hs * .62, m.hf, s.hc, { size: b.hs, max: b.tw, align: mid ? 'center' : 'left', fat: s.fat });
  y += b.hh; c.textAlign = 'left'; c.textBaseline = 'middle';
  b.rows.forEach((r, n) => {
    const ox = mid ? tx + (b.tw - rowW(r)) / 2 : tx, cy = y + b.bs * m.lh * (n + .5);
    for (const t of r) {
      if (t.hot && s.mark) { c.fillStyle = s.mark; c.fillRect(ox + t.x - 1, cy - b.bs * .12, t.w + 2, b.bs * .66); }
      const f = (t.hot && m.hotf || m.bf)(b.bs); c.font = t.bold ? heavier(f) : f; drawRun(c, t, ox + t.x, cy, b.bs, t.hot ? s.hot : s.bc);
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
const rows2 = k => [k.card.title, ...k.card.lines].filter(Boolean);
const sub = k => k.card.lines.join('　');
function two(k, s, f, size, max, track = 0, cap = 1560) { // 第二行：照「第二行大小」放大，回傳字級、寬度、比原本多出來的高度
  if (!s) return { size, w: 0, e: 0 }; const n = widthOf(k.c, s, f(size)) + track * size * [...plain(s)].length, fit = size * Math.min(1, max / n), z = Math.max(Math.min(fit, fit * k.z2), Math.min(fit * k.z2, cap / n * size));
  return { size: z, w: n / size * z, e: (z - fit) * 1.25 };
}
function veil(c, left, w, solid, a) { // 邊緣壓暗：文字底下全暗，再慢慢淡掉
  const e = left ? 0 : W, g = c.createLinearGradient(e, 0, left ? w : W - w, 0); g.addColorStop(0, `rgba(8,8,9,${a})`);
  for (let i = 0; i <= 8; i++) { const p = i / 8; g.addColorStop(solid + (1 - solid) * p, `rgba(8,8,9,${a * (1 - p * p * (3 - 2 * p))})`); }
  c.fillStyle = g; c.fillRect(left ? 0 : W - w, 0, w, H);
}

const STYLES = {
  // 1 流亡黯道：石雕門楣＋石紋，斜體粗圓字
  stone: {
    panel(k) {
      const c = k.c, w = 620, x = k.left ? 0 : W - w;
      k.base(() => {
        c.save(); c.beginPath(); c.rect(x, 0, w, H); c.clip(); stoneFill(k, x, 0, w, H, .3); lintel(k, x + w / 2, 0, .56, x, x + w); c.restore();
        c.fillStyle = '#0b0a09'; c.fillRect(k.left ? w - 3 : x, 0, 3, H);
        titleText(c, k.card.title, x + w / 2, 135, 74, 420);
      });
      column(k, x + 54, 316, w - 108, H - 376, { hf: F.round, hs: 50, bf: F.sans, bs: 34, lh: 1.44, gap: 46, ic: 108 },
        { fat: .035, hc: '#ffffff', bc: '#cdc8be', hot: '#ffffff' }, y => { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 54, y, w - 108, 2); }, .3);
    },
    wide(k) {
      const c = k.c;
      k.base(() => { stoneFill(k, 0, 0, W, H, .3); lintel(k, 960, 0, .8, 0, W); titleText(c, k.card.title, 960, 193, 108, 600); });
      grid(k, 150, 440, W - 300, 540, 120, { hf: F.round, hs: 72, bf: F.sans, bs: 46, lh: 1.48, gap: 0, ic: 180 },
        { fat: .035, hc: '#ffffff', bc: '#cdc8be', hot: '#ffffff', align: 'center' }, (x, y, h) => { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y + h * .12, 2, h * .76); });
    },
    pop(k) { // 石雕牌匾
      const c = k.c, r = rows2(k), b = two(k, r[1], F.round, 104, 1500), y = (r.length > 1 ? 210 : 270) - b.e / 2;
      k.base(() => { c.drawImage(plaque(k), 960 - 765, y, 1530, 450); r.slice(0, 2).forEach((t, i) => i ? titleText(c, t, 960, y + 540 + b.e / 2, b.size, 1800) : titleText(c, t, 960, y + 360, 176, 1120)); });
    },
    bar(k) {
      const c = k.c, s = sub(k), b = two(k, s, F.sans, 36, 720), y = H - 420 - b.e;
      k.base(() => { c.drawImage(plaque(k), 40, y, 748, 220); titleText(c, k.card.title, 414, y + 176, 72, 540); if (s) put(c, s, Math.max(414, b.w / 2 + 60), y + 262 + b.e / 2, F.sans, '#e9e5dc', { size: b.size, align: 'center', stroke: .2, strokeColor: '#0c0b0a' }); });
    },
  },

  // 物品框在 styles2.js

  // 3 紀錄片：沒有框，畫面邊緣壓暗，只靠字級
  doc: {
    panel(k) {
      const c = k.c, w = 560, x = k.left ? 96 : W - w - 96;
      k.base(() => { veil(c, k.left, 1080, .62, .9); put(c, k.card.title, x, 150, s => F.sans(s, 400), '#ffffff', { size: 34, max: w }); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 190, w, 1); });
      column(k, x, 240, w, 700, { hf: F.sans, hs: 54, bf: s => F.sans(s, 400), hotf: F.sans, bs: 36, lh: 1.5, gap: 50, ic: 110 }, { hc: '#ffffff', bc: '#d8dadc', hot: '#ffffff' });
    },
    wide(k) {
      const c = k.c, d = k.card.items.length < 4 ? 90 : 0; // 重點少時整組往下，放在畫面中間
      k.base(() => { c.fillStyle = 'rgba(9,9,10,.86)'; c.fillRect(0, 0, W, H); put(c, k.card.title, 160, 270 + d, F.sans, '#ffffff', { size: 112, max: 1500 }); });
      const n = k.card.items.length, m = { hf: F.sans, hs: 50, bf: s => F.sans(s, 400), hotf: F.sans, bs: 42, lh: 1.55, gap: 0, ic: 160 };
      grid(k, 160, 440 + d, W - 320, n > 3 ? 560 : 450, 80, m, { hc: '#ffffff', bc: '#b9bbbe', hot: '#ffffff', top: true });
      if (n && n < 4) { const g = 80, cw = (W - 320 - g * (n - 1)) / n; k.base(() => { c.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < n; i++) c.fillRect(160 + i * (cw + g), 410 + d, cw, 1); }); }
    },
    pop(k) {
      const c = k.c, r = rows2(k), b = r.map(t => two(k, t, z => F.sans(z, 400), 60, 1680)), e = Math.max(...b.map(q => q.e)); let y = H - 250 - (r.length - 1) * (100 + e); // 底下留給字幕
      k.base(() => { const g = c.createLinearGradient(0, H, 0, 300); g.addColorStop(0, 'rgba(8,8,9,.88)'); g.addColorStop(.45, 'rgba(8,8,9,.66)'); g.addColorStop(1, 'rgba(8,8,9,0)'); c.fillStyle = g; c.fillRect(0, 300, W, H - 300);
        r.forEach((t, i) => { put(c, t, 120, i ? y + 30 + e / 2 : y - 40, s => F.sans(s, i ? 400 : 900), i ? '#d0d2d4' : '#fff', { size: i ? b[i].size : 168, max: 1680 }); y += i ? 80 + e : 80; }); });
    },
    bar(k) {
      const c = k.c, s = sub(k), b = two(k, s, z => F.sans(z, 400), 36, 1400), y = H - 230 - b.e;
      k.base(() => { c.save(); c.translate(0, y + 20); c.scale(1, .3); const g = c.createRadialGradient(260, 0, 0, 260, 0, 900); g.addColorStop(0, 'rgba(8,8,9,.8)'); g.addColorStop(.5, 'rgba(8,8,9,.5)'); g.addColorStop(1, 'rgba(8,8,9,0)'); c.fillStyle = g; c.fillRect(0, -900, 1200, 1800); c.restore(); shadowed(c, 18, () => { c.fillStyle = '#fff'; c.fillRect(110, y - 36, 3, s ? 118 + b.e : 72); put(c, k.card.title, 140, y, F.sans, '#fff', { size: 58, max: 1400 }); if (s) put(c, s, 140, y + 60 + b.e / 2, z => F.sans(z, 400), '#e2e3e4', { size: b.size }); }); });
    },
  },

  // 4 手作紙條：剪紙貼上去，重點用螢光筆
  tape: {
    panel(k) {
      const c = k.c, w = 600, x = k.left ? 70 : W - w - 70, m = { hf: F.round, hs: 44, bf: F.round, bs: 34, lh: 1.42, gap: 62, ic: 100 };
      const n = k.card.items.length, L = n ? stack(k, w - 70, 800 - n * 6, m) : { list: [], total: 0, gap: 0 }; let y = (H - L.total - 130) / 2;
      const t = k.card.title, ts = Math.min(54, 54 * 480 / widthOf(c, t, F.round(54))), tw = widthOf(c, t, F.round(ts)) + 64;
      k.base(() => paper(c, x - 14, y - 6, tw, 84, '#1b1b1b', -1.6, 5, () => put(c, t, 32, 43, F.round, '#fff', { size: ts })));
      y += 124;
      L.list.forEach((b, i) => { const top = y; k.item(i, () => paper(c, x, top - 22, w, b.h + 40, '#f3f0e8', [.5, -.6, .35, -.4][i % 4], i + 11, () => block(k, b, 34, 20, m, { hc: '#171717', bc: '#3b3a38', hot: '#171717', mark: '#ffdf4a' }))); y += b.h + L.gap; });
    },
    wide(k) {
      const c = k.c, n = k.card.items.length, t = k.card.title, ts = Math.min(104, 104 * 1300 / widthOf(c, t, F.round(104))), tw = widthOf(c, t, F.round(ts)) + 110;
      k.base(() => { c.fillStyle = 'rgba(16,16,17,.62)'; c.fillRect(0, 0, W, H); paper(c, 960 - tw / 2, 130, tw, 160, '#1b1b1b', -1.2, 3, () => put(c, t, 55, 82, F.round, '#fff', { size: ts })); });
      if (!n) return;
      const cols = n < 4 ? n : Math.ceil(n / 2), rs = n < 4 ? 1 : 2, g = 44, cw = (W - 260 - g * (cols - 1)) / cols, m = { hf: F.round, hs: rs > 1 ? 52 : 64, bf: F.round, bs: rs > 1 ? 38 : 46, lh: 1.45, gap: 0, ic: 150, top: true, cols: true };
      const L = stack(k, cw - 90, (640 - g * (rs - 1)) / rs - 90, m), bh = Math.max(L.total + 90, rs > 1 ? 0 : 340);
      L.list.forEach((b, i) => { const r = i / cols | 0, y = 350 + (640 - bh * rs - g * (rs - 1)) / 2 + r * (bh + g); k.item(i, () => paper(c, 130 + (i % cols) * (cw + g), y, cw, bh, '#f3f0e8', [-.8, .6, -.4, .7][i % 4], i + 21, () => block(k, b, 45, (bh - b.h) / 2, m, { hc: '#171717', bc: '#3b3a38', hot: '#171717', mark: '#ffdf4a' }))); });
    },
    pop(k) {
      const c = k.c, r = rows2(k), b = two(k, r[1], F.round, 100, 1450); let y = 540 - (r.length > 1 ? 210 : 125) - b.e / 2;
      k.base(() => r.forEach((t, i) => {
        const s = i ? b.size : 180, z = Math.min(1, (i ? 1700 : 1450) / widthOf(c, t, F.round(s))), w = widthOf(c, t, F.round(s * z)) + (i ? 70 : 126), h = i ? 136 + b.e : 245, x = 960 - w / 2 + (i ? 90 : 0);
        paper(c, x, y, w, h, i ? '#1b1b1b' : '#ffdf4a', i ? .8 : -2, i + 7, () => put(c, t, w / 2, h * .52, F.round, i ? '#fff' : '#171717', { size: s * z, align: 'center', stroke: i ? 0 : .025, strokeColor: '#171717' })); y += h - 8;
      }));
    },
    bar(k) {
      const c = k.c, t = k.card.title, s = sub(k), w = widthOf(c, t, F.round(58)) + 80, b = two(k, s, F.round, 36, 1500), d = w * .0088 + 8, y = H - 290 - b.e - d;
      k.base(() => { if (s) paper(c, 120, y + 84 + d, b.w + 64, 66 + b.e, '#1b1b1b', .4, 9, () => put(c, s, 32, 34 + b.e / 2, F.round, '#fff', { size: b.size })); paper(c, 90, y, w, 94, '#f3f0e8', -1, 4, () => put(c, t, 40, 49, F.round, '#171717', { size: 58 })); });
    },
  },

  // 5 頻道色塊：你頻道橫幅的藍綠色，大塊平塗
  cat: {
    panel(k) {
      const c = k.c, w = 600, x = k.left ? 0 : W - w;
      k.base(() => { c.fillStyle = '#121415'; c.fillRect(x, 0, w, H); c.fillStyle = TEAL; c.fillRect(x, 0, w, 190); put(c, k.card.title, x + 48, 122, s => F.sans(s, 900), '#0c1211', { size: 84, max: w - 96 }); });
      column(k, x + 48, 250, w - 96, H - 320, { hf: F.sans, hs: 46, bf: s => F.sans(s, 400), hotf: F.sans, bs: 34, lh: 1.46, gap: 54, ic: 104 }, { hc: '#ffffff', bc: '#a9b0b0', hot: '#3fc9bd' });
    },
    wide(k) {
      const c = k.c, w = 620;
      k.base(() => { c.fillStyle = '#121415'; c.fillRect(0, 0, W, H); c.fillStyle = TEAL; c.fillRect(0, 0, w, H);
        c.font = F.sans(124, 900); const r = wrap(c, k.card.title, w - 130); r.forEach((q, i) => put(c, rich(q.map(t => ({ ch: t.t, a: t }))), 70, H - 130 - (r.length - 1 - i) * 150, s => F.sans(s, 900), '#0c1211', { size: 124, max: w - 120 })); });
      column(k, w + 100, 110, W - w - 210, H - 220, { hf: F.sans, hs: 68, bf: s => F.sans(s, 400), hotf: F.sans, bs: 46, lh: 1.45, gap: 84, ic: 170 }, { hc: '#ffffff', bc: '#a9b0b0', hot: '#3fc9bd' }, y => { c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(w + 100, y, W - w - 210, 2); }, .5);
    },
    pop(k) {
      const c = k.c, r = rows2(k), b = two(k, r[1], z => F.sans(z, 900), 92, 1500); let y = 540 - (r.length > 1 ? 200 : 125) - b.e / 2;
      k.base(() => r.forEach((t, i) => {
        const s = i ? b.size : 176, f = z => F.sans(z, 900), z = Math.min(1, (i ? 1700 : 1500) / widthOf(c, t, f(s))), w = widthOf(c, t, f(s * z)) + (i ? 46 : 88), h = i ? 121 + b.e : 232;
        c.fillStyle = i ? '#121415' : TEAL; c.fillRect(960 - w / 2, y, w, h); put(c, t, 960, y + h * .51, f, i ? '#fff' : '#0c1211', { size: s * z, align: 'center' }); y += h;
      }));
    },
    bar(k) {
      const c = k.c, t = k.card.title, s = sub(k), f = z => F.sans(z, 900), w = widthOf(c, t, f(54)) + 72, b = two(k, s, z => F.sans(z, 400), 34, 1500), y = H - 270 - b.e;
      k.base(() => { c.fillStyle = TEAL; c.fillRect(90, y, w, 86); put(c, t, 126, y + 44, f, '#0c1211', { size: 54 }); if (s) { const q = z => F.sans(z, 400); c.fillStyle = '#121415'; c.fillRect(90, y + 86, b.w + 72, 62 + b.e); put(c, s, 126, y + 118 + b.e / 2, q, '#fff', { size: b.size }); } });
    },
  },
};
const TEAL = '#1aa79c';

// 石雕門楣：牌面中心在圖的 (1108, 240)；左右不夠寬就鏡射接下去
function lintel(k, cx, y, s, x0, x1) {
  const c = k.c, w = k.head.width * s, h = k.head.height * s, x = cx - 1108 * s;
  const flip = at => { c.save(); c.translate(at, 0); c.scale(-1, 1); c.drawImage(k.head, at === x ? 0 : -w, y, w, h); c.restore(); };
  if (x > x0) flip(x); if (x + w < x1) flip(x + w); c.drawImage(k.head, x, y, w, h);
}
function stoneFill(k, x, y, w, h, dim) {
  const c = k.c, b = k.bg, z = Math.max(w / b.width, h / b.height), sw = w / z, sh = h / z;
  c.drawImage(b, (b.width - sw) / 2, (b.height - sh) / 2, sw, sh, x, y, w, h); c.fillStyle = `rgba(8,8,9,${dim})`; c.fillRect(x, y, w, h);
}
let plaqueCv;
function plaque(k) { // 只取中間的牌匾，左右淡出、下緣切在石框上
  if (plaqueCv) return plaqueCv;
  const v = plaqueCv = Object.assign(document.createElement('canvas'), { width: 1020, height: 300 }), c = v.getContext('2d');
  c.drawImage(k.head, 598, 0, 1020, 300, 0, 0, 1020, 300); c.globalCompositeOperation = 'destination-in';
  const g = c.createLinearGradient(0, 0, 1020, 0); g.addColorStop(0, 'transparent'); g.addColorStop(.1, '#000'); g.addColorStop(.9, '#000'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, 1020, 300);
  return v;
}
const titleText = (c, s, x, y, size, max) => put(c, s, x, y, F.round, '#ffffff', { size, max, align: 'center', slant: .16, stroke: .24, strokeColor: '#0d0c0b', fat: .055 });
function paper(c, x, y, w, h, col, deg, seed, inside) { // 剪得不太直的紙
  let a = seed * 9301; const R = () => ((a = (a * 9301 + 49297) % 233280) / 233280 - .5) * 2;
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(deg * Math.PI / 180); c.translate(-w / 2, -h / 2);
  c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.fillStyle = col; c.beginPath();
  c.moveTo(R() * 4, R() * 4); c.lineTo(w * .4, R() * 3); c.lineTo(w + R() * 5, R() * 4); c.lineTo(w + R() * 5, h + R() * 4); c.lineTo(w * .62, h + R() * 3); c.lineTo(R() * 5, h + R() * 4); c.closePath(); c.fill(); c.restore();
  inside(); c.restore();
}

// opt: bg 石紋、head 門楣、images 自由擺放的圖片、look 風格、side 左右、icons 圖示、popFont 大字字型、part（null 全部｜'bg'｜第幾個重點）
async function drawCard(cv, card, opt) {
  const txt = plain([card.title, ...card.lines].join('')) || '字';
  await Promise.allSettled([F.serif(40), F.sans(40, 400), F.sans(40), F.sans(40, 900), F.round(40), F.pixel(40)].map(f => document.fonts.load(f, txt + 'PLAYSP0123456789:.,%+-×倍萬億現在已之前後')));
  cv.width = W; cv.height = H; const c = cv.getContext('2d'), part = opt.part ?? null;
  paperLook = PAPERS.includes(card.look || opt.look); hotLog = opt.hots || null;
  const own = card.style === 'pop' && opt.popFont, keep = { ...F };
  if (own) for (const n of ['sans', 'serif', 'round', 'pixel']) F[n] = s => `900 ${s}px "${opt.popFont}", "Noto Sans TC", sans-serif`;
  const gate = (hit, fn) => { if (part === null || hit) { c.save(); fn(); c.restore(); } };
  try {
    if (isMotion(card.style)) gate(part === 'bg', () => planOf(card, opt).paint(c, 1e6));
    else if (card.style === 'stick' || card.style === 'meme') gate(part === 'bg', () => caption(c, card));
    else if (card.style !== 'image') (STYLES[card.look || opt.look] || STYLES.doc)[card.style]({ c, card, z2: card.z2 || 1, va: card.va || 0, vs: card.vs || 0, bg: opt.bg, head: opt.head, icons: opt.icons || [], left: opt.side === 'left',
      base: fn => gate(part === 'bg', fn), item: (i, fn) => gate(part === i, fn) });
    if (part === null) for (const m of opt.images || []) c.drawImage(m.img, m.x, m.y, m.w, m.w * m.img.height / m.img.width);
  } finally { hotLog = null; if (own) Object.assign(F, keep); }
}
