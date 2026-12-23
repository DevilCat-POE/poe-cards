// 動態元件：數字跳動、前後對比、排行、倒數、章節進度、通知、訂閱、聚光燈。每一格現畫，配色跟著字卡的風格。
// 想法參考 GitHub 上的 remotion-templates、OpenCut、SwiftClip（都是 MIT 授權）；程式和圖形是這個專案自己寫的，沒有複製它們的程式碼。
const MOTIONS = { count: '數字跳動', versus: '前後對比', rank: '排行長條', timer: '倒數計時', steps: '章節進度', notice: '通知彈窗', subs: '訂閱提醒', spot: '聚光燈標註' };
Object.assign(TAGS, { 數字: 'count', 對比: 'versus', 排行: 'rank', 倒數: 'timer', 進度: 'steps', 通知: 'notice', 訂閱: 'subs', 聚光: 'spot' }); Object.assign(NAMES, MOTIONS);
const isMotion = s => s in MOTIONS, SPOTS = { light: '聚光燈（四周變暗）', circle: '手繪圈', rect: '方框', arrow: '箭頭' };
const MOTION_SAMPLE = {
  count: '平均傷害\n3000 萬 → 1.2 億\n只換一把武器', versus: '換武器前後\n換之前：3000 萬\n\n換之後：1.2 億', rank: '開荒速度排行\n暗影刺客：95\n\n女巫：82\n\n傭兵：76\n\n戰士：60',
  timer: '猜猜看是哪一把\n5\n答案揭曉', steps: '這支影片會講\n拿裝備\n\n*洗詞綴*\n\n比傷害\n\n結論', notice: '流亡黯道\n撿到了：崇高石 ×10\n\n隊友：分我一顆',
  subs: '頻道名稱\n訂閱', spot: '看這裡',
};
const MOTION_TIP = {
  count: '第一行是標題，第二行寫數字，第三行可省略。寫「3000 萬 → 1.2 億」會從前面跳到後面，只寫一個數字就從 0 開始。', versus: '第一行是標題，空一行分成前、後兩邊，寫成「換之前：3000 萬」。兩邊都是數字時會自動算差多少。', rank: '第一行是標題，每一名寫成「名稱：數值」，中間空一行。從最後一名開始公布。',
  timer: '第一行是標題，第二行寫秒數（最多 300），第三行是時間到要出現的字。', steps: '每一段中間空一行，現在講到的那一段用 *星號* 包起來。', notice: '第一行是通知來源，每一則中間空一行，會一則一則跳出來。寫成「誰：內容」。', subs: '第一行是頻道名稱，第二行是按鈕上的字。按「重點圖示」可以放你的頭像。', spot: '在預覽上拖曳框框、拉右下角改大小。文字會寫在框框旁邊，可以留空。',
};
// 每種風格的配色：[底, 字, 次要字, 主色, 沒重點的長條, 字型, 外框]
const TH = {
  doc: ['rgba(12,12,13,.8)', '#ffffff', '#c6c9cd', '#ffffff', '#63686f', 'sans', 'rect'], stone: ['rgba(20,18,16,.94)', '#ffffff', '#c4bba9', '#e3c88f', '#5b5347', 'round', 'double'], glass: ['rgba(38,44,56,.62)', '#ffffff', '#d5dbe6', '#9fd0ff', 'rgba(255,255,255,.26)', 'sans', 'round'],
  swiss: ['#f2f0ea', '#141414', '#55534e', '#d81e26', '#b9b5aa', 'sans', 'rect'], occult: ['rgba(18,26,24,.95)', '#f3e6c8', '#b9b397', '#e8993a', '#42544c', 'serif', 'cut'], item: ['rgba(10,9,8,.94)', '#ded6c6', '#a59a88', '#e0a366', '#4a3b2c', 'serif', 'double'],
  ink: ['', '#efe8d9', '#bfb6a4', '#e0626a', '#5c5348', 'serif', 'ink'], grace: ['rgba(14,12,8,.92)', '#f4ead0', '#b9ab86', '#e6c36a', '#51472f', 'serif', 'double'], souls: ['rgba(8,8,8,.9)', '#e9e3d6', '#a39c8e', '#d9695c', '#47403a', 'serif', 'fade'],
  joker: ['#24343a', '#ffffff', '#b8c9ce', '#ff6a5e', '#47616a', 'pixel', 'hard'], under: ['#000000', '#ffffff', '#c2c2c2', '#ffe94a', '#5a5a5a', 'pixel', 'white'], cabin: ['rgba(28,22,14,.96)', '#e9d9a8', '#b09c6c', '#e8a33c', '#574726', 'pixel', 'cut'],
  phantom: ['#0b0b0b', '#ffffff', '#d2d2d2', '#ff3b44', '#4a4a4a', 'sans', 'skew'], punk: ['#16131c', '#ffffff', '#cfc6dc', '#ff5a9d', '#4b4258', 'sans', 'skew'], cyber: ['#f6e11a', '#0d0d0d', '#3b3708', '#0d0d0d', '#b3a312', 'sans', 'cut'],
  brutal: ['#ffffff', '#111111', '#444444', '#2447e8', '#c4c4c4', 'sans', 'hard'], chrome: ['rgba(24,28,36,.92)', '#f3f6fb', '#aeb8c8', '#c9d6ea', '#465166', 'sans', 'round'], neon: ['rgba(14,8,26,.92)', '#ffffff', '#c7b6e6', '#ff6db3', '#46346a', 'round', 'neon'],
  comic: ['#ffffff', '#141414', '#444444', '#d92525', '#c9c9c9', 'round', 'hard'], arena: ['rgba(16,20,28,.95)', '#ffffff', '#aab4c4', '#c8f53c', '#3b475a', 'sans', 'skew'], hud: ['rgba(10,18,20,.84)', '#e9f4f2', '#93aaa8', '#ffa23e', '#365054', 'sans', 'brack'],
  chat: ['#ffffff', '#1c1e21', '#65676b', '#1a66e0', '#ccd0d5', 'sans', 'round'], receipt: ['#f7f5ef', '#222222', '#5a5852', '#222222', '#bcb8ac', 'pixel', 'paper'], sumi: ['#efe7d3', '#1d1a16', '#5d5546', '#a82a1f', '#bcb096', 'serif', 'paper'],
  tarot: ['rgba(20,22,52,.95)', '#f6ecd2', '#bdb7a8', '#eed9a0', '#474a7c', 'serif', 'double'], wanted: ['#dcc393', '#33200f', '#6a4e2c', '#8f2516', '#b0935c', 'serif', 'paper'], news: ['#efeade', '#171717', '#55524b', '#a8241c', '#bdb7a8', 'serif', 'paper'],
  vhs: ['#1b24a8', '#ffffff', '#c9cdf5', '#ffe45c', '#4a52cf', 'pixel', 'rect'], pixel: ['#1b2a6b', '#ffffff', '#b9c4f0', '#ffe066', '#40529e', 'pixel', 'pix'], blueprint: ['rgba(20,58,112,.95)', '#ffffff', '#bcd3f0', '#ffffff', '#4a7ab8', 'sans', 'brack'],
  tape: ['#f3f0e8', '#171717', '#55524c', '#b3372b', '#c5bfb0', 'round', 'paper'], cat: ['#121415', '#ffffff', '#a9b0b0', '#3fc9bd', '#3c4646', 'sans', 'rect'],
};
const themeOf = look => { const t = TH[look] || TH.doc; return { p: t[0], f: t[1], d: t[2], a: t[3], m: t[4], font: F[t[5]], heavy: s => t[5] === 'sans' ? F.sans(s, 900) : F[t[5]](s), box: t[6], lite: parseInt((t[0].match(/^#(..)/) || [0, '00'])[1], 16) > 180 }; };
const roundBox = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
function skin(c, th, x, y, w, h, k, small) { // 元件的底
  c.save(); c.fillStyle = th.p; const z = small ? .6 : 1;
  if (th.box === 'ink') { c.save(); c.translate(-100, -80); wash(c, x + 100 - 96 * z, y + 80 - 62 * z, w + 192 * z, h + 124 * z, [120 * z, 80 * z, 120 * z, 80 * z], 7 + (k.vs || 0) * 13, .93); c.restore(); c.fillStyle = GOLD(.5); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, GOLD(0)); g.addColorStop(.5, GOLD(.75)); g.addColorStop(1, GOLD(0)); c.fillStyle = g; c.fillRect(x, y, w, 1.5); c.fillRect(x, y + h - 1.5, w, 1.5); gem(c, x + w / 2, y, 6 * z, `rgb(${INK})`, GOLD(.9), 1.5); gem(c, x + w / 2, y + h, 4 * z, GOLD(.9));
    if (!small) { const R = rnd((k.vs || 0) * 37 + 9); for (let i = 0; i < 5; i++) R(); for (let i = 0; i < 7; i++) { const e = i % 2, t = R(); petal(c, e ? x + w - 18 + R() * 60 : x + 18 - R() * 60, y + h * (.08 + .84 * t), 9 + R() * 15, R() * 360, i === 6 ? 3 : 0, .75 + R() * .25); } } }
  else if (th.box === 'round') { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 6; roundBox(c, x, y, w, h, 26 * z); c.fill(); }
  else if (th.box === 'cut' || th.box === 'double') { const q = 24 * z, P = d => th.box === 'cut' ? [[x + q, y + d], [x + w - d, y + d], [x + w - d, y + h - q], [x + w - q, y + h - d], [x + d, y + h - d], [x + d, y + q]] : [[x + d, y + d], [x + w - d, y + d], [x + w - d, y + h - d], [x + d, y + h - d]]; shape(c, P(0), th.p, th.a, 2.5); if (th.box === 'double') { c.globalAlpha *= .45; shape(c, P(9 * z), null, th.a, 1.2); } }
  else if (th.box === 'skew') { const q = Math.min(26, h * .16) * z; shape(c, [[x + q + 12, y + 12], [x + w + q + 12, y + 12], [x + w - q + 12, y + h + 12], [x - q + 12, y + h + 12]], th.a); shape(c, [[x + q, y], [x + w + q, y], [x + w - q, y + h], [x - q, y + h]], th.p); }
  else if (th.box === 'hard') { c.fillStyle = '#111'; c.fillRect(x + 12 * z, y + 12 * z, w, h); c.fillStyle = th.p; c.fillRect(x, y, w, h); c.strokeStyle = '#111'; c.lineWidth = 6 * z; c.strokeRect(x, y, w, h); }
  else if (th.box === 'white') { c.fillRect(x, y, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8 * z; c.strokeRect(x + 4, y + 4, w - 8, h - 8); }
  else if (th.box === 'pix') pixbox(c, x, y, w, h, th.p, small ? 4 : 6);
  else if (th.box === 'paper') paper(c, x, y, w, h, th.p, small ? 0 : -.5, 7, () => { });
  else if (th.box === 'brack') { c.fillRect(x, y, w, h); c.strokeStyle = th.a; c.lineWidth = 3; const q = 30 * z; for (const [a, b, s, t] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.beginPath(); c.moveTo(a + s * q, b); c.lineTo(a, b); c.lineTo(a, b + t * q); c.stroke(); } }
  else if (th.box === 'neon') { c.shadowColor = th.a; c.shadowBlur = 30; roundBox(c, x, y, w, h, 20 * z); c.fill(); c.strokeStyle = th.a; c.lineWidth = 4; c.stroke(); }
  else if (th.box === 'fade') { const g = c.createLinearGradient(x - 60, 0, x + w + 60, 0); g.addColorStop(0, 'rgba(8,8,8,0)'); g.addColorStop(.16, th.p); g.addColorStop(.84, th.p); g.addColorStop(1, 'rgba(8,8,8,0)'); c.fillStyle = g; c.fillRect(x - 60, y, w + 120, h); }
  else c.fillRect(x, y, w, h);
  c.restore();
}
// ── 數字 ──
const UNIT = { 萬: 1e4, 億: 1e8, 兆: 1e12, K: 1e3, k: 1e3, M: 1e6, B: 1e9 };
function readNum(s) { // 「約 1.2 億 DPS」→ 前綴、數值、單位、後綴
  s = plain(s || '').trim(); const m = /^(\D*?)([+\-−]?)(\d[\d,]*)(\.\d+)?(\s*)(萬|億|兆|[KkMB](?![A-Za-z]))?([\s\S]*)$/.exec(s); if (!m) return null;
  const n = parseFloat(m[3].replace(/,/g, '') + (m[4] || '')); return { raw: s, pre: m[1] + m[2], n, v: n * (UNIT[m[6]] || 1) * (/[-−]/.test(m[2]) ? -1 : 1), dec: m[4] ? m[4].length - 1 : 0, comma: m[3].includes(','), sp: m[5] || '', u: m[6] || '', post: m[7] };
}
const showNum = (q, v) => { v = Math.abs(v) / (UNIT[q.u] || 1); const s = v.toFixed(q.dec); return q.pre + (q.comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s) + q.sp + q.u + q.post; };
function roll(a, b, p) { // 從 a 數到 b；單位不同時（萬→億），還沒到一億就先用萬
  if (p >= 1) return b.raw; if (p <= 0 && a) return a.raw; const v0 = a ? a.v : 0, v = v0 + (b.v - v0) * p, q = a && a.u !== b.u && Math.abs(v) < (UNIT[b.u] || 1) ? a : b; return showNum(q, v);
}
const pairOf = s => { const m = /^(.+?)\s*(?:→|->|=>|➜|⇒|變成|到)\s*(.+)$/.exec(plain(s || '')); if (!m) return null; const a = readNum(m[1].replace(/^從/, '')), b = readNum(m[2]); return a && b ? [a, b] : null; };
function gapOf(a, b) { // 差多少：同一種單位才比
  if (!a || !b || a.v <= 0 || b.v <= 0 || a.v === b.v || /[%％]/.test(a.post + b.post) || a.post.trim() !== b.post.trim()) return ''; const r = b.v / a.v, f = n => String(+n.toFixed(n < 10 ? 1 : 0)); return r >= 2 ? f(r) + ' 倍' : r > 1 ? '+' + f((r - 1) * 100) + '%' : '-' + f((1 - r) * 100) + '%';
}
function digits(c, s, x, y, f, size, col, o = {}) { // 數字用等寬排，跳動時才不會左右晃
  c.save(); c.font = f(size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const d = Math.max(...[...'0123456789'].map(q => c.measureText(q).width)), ws = [...s].map(q => /\d/.test(q) ? d : c.measureText(q).width), w = ws.reduce((a, b) => a + b, 0); let at = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
  [...s].forEach((q, i) => { if (o.stroke) { c.lineWidth = size * o.stroke; c.strokeStyle = o.strokeColor || '#000'; c.strokeText(q, at + ws[i] / 2, y); } c.fillStyle = col; c.fillText(q, at + ws[i] / 2, y); at += ws[i]; }); c.restore(); return w;
}
const numW = (c, s, f, size) => { c.font = f(size); const d = Math.max(...[...'0123456789'].map(q => c.measureText(q).width)); return [...s].reduce((a, q) => a + (/\d/.test(q) ? d : c.measureText(q).width), 0); };
const outQ = p => 1 - Math.pow(1 - clamp(p), 3), landing = p => p <= 0 || p >= 1 ? 1 : 1 + .16 * Math.pow(1 - p, 2) * Math.cos(p * 5);
const faded = (c, a, fn, dx = 0, dy = 0) => { if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a); c.translate(dx, dy); fn(); c.restore(); };
const zoomed = (c, x, y, z, fn) => { c.save(); c.translate(x, y); c.scale(z, z); c.translate(-x, -y); fn(); c.restore(); };
const pill = (c, th, s, x, y, size) => { const w = widthOf(c, s, th.heavy(size)) + size * 1.1, h = size * 1.6; c.fillStyle = th.a; if (['skew', 'cut', 'hard', 'pix', 'white', 'rect', 'brack', 'double'].includes(th.box)) c.fillRect(x - w / 2, y - h / 2, w, h); else { roundBox(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill(); } put(c, s, x, y + size * .03, th.heavy, lumOf(th.a) > .55 ? '#111' : '#fff', { size, align: 'center', paper: false }); };
const lumOf = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255; };

// ── 每種元件：回傳 { w, h, end 動完的秒數, beats [[秒, 音效, 收尾]], at 預設位置, draw(c, t) } ──
const MAKE = {
  count(c, k, th) {
    const [line = '0', note = ''] = k.card.lines, pr = pairOf(line), b = pr ? pr[1] : readNum(line), a = pr?.[0], fs = 168, end = b ? b.raw : plain(line), z = Math.min(1, 1300 / numW(c, end, th.heavy, fs)), size = fs * z, title = k.card.title.trim(), gap = pr ? gapOf(a, b) : '', T = 1.35, small = 58;
    const nw = Math.max(numW(c, end, th.heavy, size), a ? numW(c, a.raw, th.heavy, size) : 0), gw = gap ? widthOf(c, gap, th.heavy(46)) + 90 : 0, w = Math.max(nw + gw, Math.min(1300, widthOf(c, title, th.font(small))), Math.min(1300, widthOf(c, note, th.font(42)))) + 170, top = title ? 118 : 50, h = top + size * 1.16 + (note ? 76 : 0) + 44, ny = top + size * .56;
    return { w, h, at: [.5, .42], end: T + .4, beats: b ? [[.02, 'data-countup-medium', T], [T, 'data-number-land', 0]] : [], draw(x, t) {
      skin(x, th, 0, 0, w, h, k); if (title) put(x, k.card.title, w / 2, 74, th.font, th.d, { size: small, max: w - 90, align: 'center', paper: th.lite });
      const p = clamp(t / T), s = b ? roll(a, b, p === 1 ? 1 : 1 - Math.pow(1 - p, 4)) : end, cx = w / 2 - gw / 2; zoomed(x, cx, ny, landing((t - T) / .4), () => digits(x, s, cx, ny, th.heavy, size, th.a));
      if (gap) faded(x, (t - T) / .2, () => zoomed(x, w / 2 + nw / 2 + 8, ny, landing((t - T) / .4), () => pill(x, th, gap, w / 2 + nw / 2 + 18, ny, 46)));
      if (note) put(x, note, w / 2, h - 66, th.font, th.f, { size: 42, max: w - 90, align: 'center', paper: th.lite });
    } };
  },
  versus(c, k, th) {
    const it = k.card.items.slice(0, 2), title = k.card.title.trim(), sides = [0, 1].map(i => ({ head: plain(it[i]?.head || ['之前', '之後'][i]), body: plain(it[i]?.body || '') })), n = sides.map(s => readNum(s.body)), both = n[0] && n[1], gap = both ? gapOf(n[0], n[1]) : '', cw = 560, g = 150, w = cw * 2 + g, top = title ? 128 : 0, bh = 330, h = top + bh + (gap ? 74 : 0), T = [.05, .75], mx = both ? Math.max(Math.abs(n[0].v), Math.abs(n[1].v)) || 1 : 1;
    const fit = s => Math.min(104, 104 * (cw - 80) / numW(c, s, th.heavy, 104));
    return { w, h, at: [.5, .47], end: T[1] + 1.35, beats: [[T[0] + .1, 'pop-medium-in', 0], [T[1] - .2, 'whoosh-fast-soft', 0], [T[1] + (both ? .9 : .2), 'data-number-land', 0]], draw(x, t) {
      if (title) faded(x, 1, () => put(x, k.card.title, w / 2, 60, th.heavy, th.box === 'ink' || !th.lite ? th.f : '#fff', { size: 74, max: w, align: 'center', stroke: .2, strokeColor: '#0c0c0d', paper: false }));
      sides.forEach((s, i) => { const t0 = T[i], e = outQ((t - t0) / .45), bx = i * (cw + g); faded(x, e, () => {
        skin(x, th, bx, top, cw, bh, k, true); put(x, s.head, bx + cw / 2, top + 66, th.font, i ? th.f : th.d, { size: 50, max: cw - 70, align: 'center' });
        const p = clamp((t - t0) / .9), v = n[i] ? roll(null, n[i], p === 1 ? 1 : 1 - Math.pow(1 - p, 4)) : s.body; zoomed(x, bx + cw / 2, top + 178, i ? landing((t - t0 - .9) / .4) : 1, () => digits(x, v, bx + cw / 2, top + 178, th.heavy, fit(s.body), i ? th.a : th.f));
        if (both) { const bw = cw - 90, q = Math.abs(n[i].v) / mx; x.fillStyle = th.m; x.globalAlpha *= .45; x.fillRect(bx + 45, top + 266, bw, 18); x.globalAlpha /= .45; x.fillStyle = i ? th.a : th.d; x.fillRect(bx + 45, top + 266, bw * q * outQ((t - t0) / 1), 18); }
      }, (i ? 60 : -60) * (1 - e)); });
      const p = clamp((t - T[1] + .1) / .3), y = top + bh / 2, cx = w / 2; faded(x, p * 2, () => { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12; shape(x, [[-46, -13], [8, -13], [8, -42], [52, 0], [8, 42], [8, 13], [-46, 13]].map(([a, b]) => [cx + a, y + b]), lumOf(th.a) < .3 ? '#fff' : th.a); }, -40 * (1 - outQ(p)));
      if (gap) faded(x, (t - T[1] - .9) / .15, () => zoomed(x, w / 2, h - 34, landing((t - T[1] - .9) / .45), () => pill(x, th, gap, w / 2, h - 30, 56)));
    } };
  },
  rank(c, k, th) {
    const it = k.card.items.slice(0, 8), n = Math.max(1, it.length), rows = it.map(q => ({ head: plain(q.head || q.body), v: q.head ? readNum(q.body) : null, s: q.head ? plain(q.body) : '' })), mx = Math.max(...rows.map(r => Math.abs(r.v?.v || 0)), 0) || 1, best = rows.findIndex(r => r.v && Math.abs(r.v.v) === mx), rh = Math.min(104, 680 / n), fs = Math.min(46, rh * .5), hw = Math.min(520, Math.max(...rows.map(r => widthOf(c, r.head, th.font(fs))), 60)), vw = Math.max(...rows.map(r => r.s ? numW(c, r.s, th.heavy, fs) : 0), 0), bw = 640, title = k.card.title.trim(), top = title ? 138 : 44, w = 60 + 76 + hw + 30 + bw + 24 + vw + 50, h = top + n * rh + 40, D = .32, at = i => (n - 1 - i) * D;
    return { w, h, at: [.5, .5], end: at(0) + .9, beats: rows.map((_, i) => [at(i) + .04, i ? 'data-bar-grow' : 'notification-success-chime', 0]).reverse(), draw(x, t) {
      skin(x, th, 0, 0, w, h, k); if (title) put(x, k.card.title, 60, 78, th.heavy, th.f, { size: 62, max: w - 120, paper: th.lite });
      rows.forEach((r, i) => { const p = clamp((t - at(i)) / .6), e = outQ(p), y = top + (i + .5) * rh, hot = best < 0 ? i === 0 : i === best, bx = 136 + hw + 30, q = r.v ? Math.abs(r.v.v) / mx : 0; if (p <= 0) return; faded(x, p * 3, () => {
        digits(x, String(i + 1), 88, y, th.heavy, fs * 1.1, hot ? th.a : th.d); put(x, r.head, 136, y, th.font, th.f, { size: fs, max: hw, paper: th.lite }); if (!r.v && !r.s) return;
        const L = Math.max(6, bw * q * e); x.fillStyle = hot ? th.a : th.m; if (r.v) x.fillRect(bx, y - rh * .22, L, rh * .44); digits(x, r.v ? roll(null, r.v, e > .995 ? 1 : e) : r.s, bx + (r.v ? L + 22 : 0), y, th.heavy, fs, hot ? th.a : th.f, { align: 'left' });
      }, -24 * (1 - e)); });
    } };
  },
  timer(c, k, th) {
    const m = /(?:(\d+):)?(\d+)/.exec(plain(k.card.lines[0] || '')), secs = Math.max(1, Math.min(300, m ? +(m[1] || 0) * 60 + +m[2] : 5)), last = (k.card.lines[1] || '').trim(), title = k.card.title.trim(), d = 330, tw = title ? Math.min(1000, widthOf(c, title, th.font(54))) : 0, lw = last ? Math.min(1100, widthOf(c, last, th.heavy(110))) : 0, w = Math.max(d + 60, tw + 80, lw + 90), top = title ? 112 : 30, h = top + d + 40, cx = w / 2, cy = top + d / 2, fmt = s => secs >= 60 ? `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : String(s);
    return { w, h, at: [.5, .45], end: secs + (last ? .6 : .25), still0: secs, beats: [...Array(secs)].map((_, i) => [i + .01, i >= secs - 3 ? 'tone-ding-mid' : 'click-tap-firm', 0]).concat([[secs, last ? 'notification-success-ding-ding' : 'tone-ding-high', 0]]), draw(x, t) {
      skin(x, th, 0, 0, w, h, k); if (title) put(x, k.card.title, cx, 66, th.font, th.f, { size: 54, max: w - 60, align: 'center', paper: th.lite });
      if (t >= secs && last) return zoomed(x, cx, cy, landing((t - secs) / .45), () => put(x, k.card.lines[1], cx, cy, th.heavy, th.a, { size: 110, max: w - 70, align: 'center', paper: th.lite }));
      const left = Math.max(0, secs - t), s = Math.ceil(left - 1e-6), p = 1 - (left - Math.floor(left - 1e-6)) , r = d / 2 - 16; x.lineWidth = 16; x.strokeStyle = th.m; x.save(); x.globalAlpha *= .55; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.restore();
      if (left > 0) { x.strokeStyle = th.a; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * left / secs); x.stroke(); } zoomed(x, cx, cy, left > 0 ? 1 + .16 * Math.pow(1 - clamp(p / .35), 2) : 1, () => digits(x, fmt(s), cx, cy + 4, th.heavy, secs >= 60 ? 104 : 170, s <= 3 ? th.a : th.f));
    } };
  },
  steps(c, k, th) {
    const it = k.card.items.slice(0, 8), names = it.map(q => plain((q.head ? q.head + (q.body ? '：' + q.body : '') : q.body).split('\n')[0])), hot = Math.max(0, it.findIndex(q => /\*|\{重/.test(q.head + q.body))), n = Math.max(1, names.length), w = Math.min(1700, Math.max(900, n * 330)), title = k.card.title.trim(), top = title ? 92 : 26, h = top + 128, sx = i => n === 1 ? w / 2 : 110 + (w - 220) * i / (n - 1), y = top + 24, slot = (n === 1 ? w : (w - 220) / (n - 1)) - 24, T = .25 + hot * .28;
    return { w, h, at: [.5, .13], end: T + .55, beats: [...Array(hot + 1)].map((_, i) => [.25 + i * .28, i === hot ? 'notification-success-pluck' : 'data-tick', 0]), draw(x, t) {
      skin(x, th, 0, 0, w, h, k, true); if (title) put(x, k.card.title, w / 2, 50, th.font, th.d, { size: 40, max: w - 80, align: 'center', paper: th.lite });
      x.fillStyle = th.m; x.fillRect(sx(0), y - 3, sx(n - 1) - sx(0), 6); const at = hot * clamp((t - .25) / Math.max(.01, hot * .28)); x.fillStyle = th.a; if (n > 1) x.fillRect(sx(0), y - 3, (sx(1) - sx(0)) * at, 6);
      names.forEach((s, i) => { const on = i <= at + .001 && t > .2, now = i === hot && t >= T, r = now ? 17 * landing((t - T) / .45) : 11; x.fillStyle = on ? th.a : th.m; x.beginPath(); x.arc(sx(i), y, r, 0, 7); x.fill(); if (now) { x.save(); x.globalAlpha *= .35 + .65 * Math.pow(1 - clamp((t - T) / .5), 2); ring(x, sx(i), y, 27, th.a, 4); x.restore(); }
        put(x, s, sx(i), y + 60, now ? th.heavy : th.font, now ? th.a : i < hot ? th.f : th.d, { size: now ? 42 : 36, max: Math.min(slot, i === 0 || i === n - 1 ? 215 : slot), align: 'center', paper: th.lite }); });
    } };
  },
  notice(c, k, th) {
    const it = k.card.items.slice(0, 5), src = plain(k.card.title.trim()), n = Math.max(1, it.length), w = 660, rh = 150, g = 18, h = n * rh + (n - 1) * g, D = .75;
    return { w, h, at: [.8, .1 + h / 2160], end: (n - 1) * D + .5, quiet: true, beats: it.map((_, i) => [i * D + .1, 'notification-message-in-clear', 0]), draw(x, t) {
      it.forEach((q, i) => { const u = t - i * D; if (u <= 0) return; const e = back(u / .42, .9), y = i * (rh + g); x.save(); x.translate((1 - e) * (w + 320), 0); x.globalAlpha *= clamp(u * 8); skin(x, th, 0, y, w, rh, k, true);
        const im = k.icons[i % Math.max(1, k.icons.length)], z = 92, ix = 28, iy = y + (rh - z) / 2; x.save(); roundBox(x, ix, iy, z, z, 20); x.clip(); if (im) { const s = Math.max(z / im.width, z / im.height); x.drawImage(im, ix + (z - im.width * s) / 2, iy + (z - im.height * s) / 2, im.width * s, im.height * s); } else { x.fillStyle = th.a; x.fillRect(ix, iy, z, z); put(x, [...plain(q.head || src || q.body)][0] || '!', ix + z / 2, iy + z / 2 + 2, th.heavy, lumOf(th.a) > .55 ? '#111' : '#fff', { size: 54, align: 'center', paper: false }); } x.restore();
        const tx = ix + z + 26, tw = w - tx - 30; if (src) put(x, src, tx, y + 36, th.font, th.d, { size: 24, max: tw - 90 }); put(x, '現在', w - 30 - widthOf(x, '現在', th.font(22)), y + 36, th.font, th.d, { size: 22 }); const hd = q.head, body = q.body.split('\n').join(' '); if (hd) put(x, hd, tx, y + 74, th.heavy, th.f, { size: 36, max: tw, paper: th.lite }); put(x, body, tx, hd ? y + 116 : y + 92, hd ? th.font : th.heavy, hd ? th.d : th.f, { size: hd ? 30 : 38, max: tw, paper: th.lite }); x.restore(); });
    } };
  },
  subs(c, k, th) {
    const name = k.card.title.trim() || ' ', btn = plain(k.card.lines[0] || '訂閱'), done = plain(k.card.lines[1] || '已' + btn), ns = 52, nw = Math.min(620, widthOf(c, name, th.heavy(ns))), bw = Math.max(widthOf(c, btn, F.sans(42)), widthOf(c, done, F.sans(42))) + 78, h = 170, w = 36 + 110 + 28 + nw + 44 + bw + 24 + 84 + 26, T = 1.15, B = 1.95, bx = 36 + 110 + 28 + nw + 44, by = h / 2, kx = bx + bw + 24 + 42;
    return { w, h, at: [.26, .84], end: B + 1.1, beats: [[T, 'click-mouse-firm', 0], [B, 'props-shop-bell', .9]], draw(x, t) {
      skin(x, th, 0, 0, w, h, k, true); const im = k.icons[0], z = 110; x.save(); x.beginPath(); x.arc(36 + z / 2, by, z / 2, 0, 7); x.clip(); if (im) { const s = Math.max(z / im.width, z / im.height); x.drawImage(im, 36 + (z - im.width * s) / 2, by - im.height * s / 2, im.width * s, im.height * s); } else { x.fillStyle = th.a; x.fillRect(36, by - z / 2, z, z); put(x, [...plain(name)].find(q => q.trim()) || '!', 36 + z / 2, by + 3, th.heavy, lumOf(th.a) > .55 ? '#111' : '#fff', { size: 62, align: 'center', paper: false }); } x.restore();
      put(x, name, 36 + z + 28, by, th.heavy, th.f, { size: ns, max: nw, paper: th.lite });
      const on = t >= T, press = 1 - .08 * Math.max(0, 1 - Math.abs(t - T) / .1); zoomed(x, bx + bw / 2, by, press * (on ? landing((t - T - .1) / .35) : 1), () => { x.fillStyle = on ? '#8b8f96' : '#e02b34'; roundBox(x, bx, by - 42, bw, 84, 42); x.fill(); put(x, on ? done : btn, bx + bw / 2, by + 2, F.sans, '#fff', { size: 42, align: 'center', paper: false }); });
      const u = t - B, sw = u > 0 && u < .9 ? Math.sin(u * 24) * .38 * (1 - u / .9) : 0, bell = u > 0; x.save(); x.translate(kx, by - 28); x.rotate(sw); x.scale(1.15, 1.15); x.fillStyle = bell ? th.a : th.m; x.beginPath(); x.moveTo(-28, 38); x.quadraticCurveTo(-19, 28, -19, 10); x.bezierCurveTo(-19, -16, 19, -16, 19, 10); x.quadraticCurveTo(19, 28, 28, 38); x.closePath(); x.fill(); x.beginPath(); x.arc(0, 44, 8, 0, Math.PI); x.fill(); x.beginPath(); x.arc(0, -11, 5, 0, 7); x.fill(); x.restore();
      const go = (a, b, p) => a + (b - a) * inOut(p), cx = t < T + .3 ? go(w + 40, bx + bw / 2 + 24, (t - .35) / .7) : go(bx + bw / 2 + 24, kx + 10, (t - T - .3) / .45), cy = t < T + .3 ? go(h + 110, by + 16, (t - .35) / .7) : go(by + 16, by + 22, (t - T - .3) / .45), tap = 1 - .16 * Math.max(0, 1 - Math.abs(t - T) / .1, 1 - Math.abs(t - B) / .1);
      if (t > .35) faded(x, Math.min((t - .35) * 6, 1 - (t - B - .5) / .3), () => { x.translate(cx, cy); x.scale(1.9 * tap, 1.9 * tap); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; shape(x, [[0, 0], [0, 33], [8, 26], [14, 39], [20, 36], [14, 24], [24, 23]], '#fff'); x.shadowColor = 'transparent'; shape(x, [[0, 0], [0, 33], [8, 26], [14, 39], [20, 36], [14, 24], [24, 23]], null, '#111', 2.4); });
    } };
  },
};
const SPOT0 = { x: .34, y: .3, w: .3, h: .34 };
function spotPlan(c, k, th) { // 標出畫面的一塊：整張畫布都用得到，不套縮放
  const b = k.card.box || SPOT0, x = b.x * W, y = b.y * H, w = b.w * W, h = b.h * H, mode = SPOTS[k.card.opt] ? k.card.opt : 'light', text = [k.card.title, ...k.card.lines].filter(s => s.trim()), size = 64 * k.z2, col = lumOf(th.a) < .3 ? '#ffffff' : th.a, below = y + h + size * (text.length * 1.3 + .5) < H - 30, T = mode === 'light' ? .45 : .55;
  const lab = (c2, t) => text.slice(0, 2).forEach((s, i) => { const sz = i ? size * .72 : size, half = Math.min(1500, widthOf(c2, s, th.heavy(sz))) / 2, cx = Math.max(half + 40, Math.min(W - half - 40, x + w / 2)), up = mode === 'arrow' ? -size * 2.9 : 0, cy = below && mode !== 'arrow' ? y + h + size * (.95 + i * 1.12) : y - size * (.75 + (text.length - 1 - i) * 1.12) + up; faded(c2, (t - T) / .2, () => put(c2, s, cx, Math.max(sz * .7 + i * size * 1.1, cy), th.heavy, i ? '#fff' : col, { size: sz, max: 1500, align: 'center', stroke: .2, strokeColor: '#0d0d0f', paper: false }), 0, 14 * (1 - outQ((t - T) / .25))); });
  return { full: true, rect: [x, y, w, h], end: T + .35, quiet: true, beats: [[.05, mode === 'light' ? 'whoosh-medium-soft' : 'writing-marker-draw', mode === 'light' ? 0 : T], ...(text.length ? [[T, 'pop-medium-in', 0]] : [])], draw(c2, t) {
    const p = outQ(t / T);
    if (mode === 'light') { const m = 1 - p, gx = x - (x + 60) * m * .35, gy = y - (y + 60) * m * .35, gw = w + (W - w) * m * .35, gh = h + (H - h) * m * .35, r = 26; c2.save(); c2.globalAlpha *= clamp(t / .25); c2.fillStyle = 'rgba(4,5,8,.72)'; c2.beginPath(); c2.rect(0, 0, W, H); c2.roundRect(gx, gy, gw, gh, r); c2.fill('evenodd'); c2.strokeStyle = col; c2.lineWidth = 5; roundBox(c2, gx, gy, gw, gh, r); c2.stroke(); c2.restore(); }
    else { c2.save(); c2.lineCap = c2.lineJoin = 'round'; const line = (pts, lw, cc) => { c2.beginPath(); const n = Math.max(2, Math.ceil(pts.length * p)); pts.slice(0, n).forEach((q, i) => c2[i ? 'lineTo' : 'moveTo'](...q)); c2.lineWidth = lw; c2.strokeStyle = cc; c2.stroke(); }; let pts = [];
      if (mode === 'circle') for (let i = 0; i <= 90; i++) { const a = -2.2 + i / 90 * 6.9, r = 1.06 - i / 90 * .07; pts.push([x + w / 2 + Math.cos(a) * w / 2 * r * 1.12, y + h / 2 + Math.sin(a) * h / 2 * r * 1.12]); }
      else if (mode === 'rect') { const s = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 2]]; for (let i = 0; i < 4; i++) for (let j = 0; j <= 20; j++) pts.push([s[i][0] + (s[i + 1][0] - s[i][0]) * j / 20, s[i][1] + (s[i + 1][1] - s[i][1]) * j / 20]); }
      if (mode === 'arrow') { const L = size * 2.5, tip = [x + w / 2, y - 14], dy = -(1 - back(t / T, 1.6)) * 160 + Math.sin(Math.max(0, t - T) * 6) * 0; c2.globalAlpha *= clamp(t * 7); c2.translate(tip[0], tip[1] + dy); const a = [[0, 0], [-62, -66], [-24, -60], [-19, -L], [19, -L], [24, -60], [62, -66]]; shape(c2, a, null, '#0d0d0f', 20); shape(c2, a, col); }
      else if (p > 0) { line(pts, 22, 'rgba(12,12,14,.85)'); line(pts, 12, col); } c2.restore(); }
    if (text.length) lab(c2, t);
  } };
}
let mRuler; const motionPlans = new Map();
function planOf(card, opt) { // 量好大小和位置；字型要先載好
  mRuler = mRuler || newCanvas(8, 8).getContext('2d'); const th = themeOf(card.look || opt.look), k = { c: mRuler, card, vs: card.vs || 0, z2: card.z2 || 1, icons: opt.icons || [] }, was = paperLook; paperLook = false; let P;
  try { if (card.style === 'spot') P = spotPlan(mRuler, k, th); else { P = MAKE[card.style](mRuler, k, th); const z = Math.min(k.z2, (W - 40) / P.w, (H - 30) / P.h), w = P.w * z, h = P.h * z, [ax, ay] = card.box ? [card.box.x, card.box.y] : P.at, x = Math.max(20, Math.min(W - 20 - w, ax * W - w / 2)), y = Math.max(15, Math.min(H - 15 - h, ay * H - h / 2)); P.rect = [x, y, w, h]; P.z = z; } } finally { paperLook = was; }
  P.paint = (c, t) => { const a = paperLook, l = hotLog; paperLook = false; hotLog = null; c.save(); try { if (!P.full) { c.translate(P.rect[0], P.rect[1]); c.scale(P.z, P.z); } P.draw(c, Math.max(0, t)); } finally { c.restore(); paperLook = a; hotLog = l; } }; return P;
}
const MOTION_MOVE = { count: 'punch', versus: 'fade', rank: 'up', timer: 'grow', steps: 'fade', notice: 'none', subs: 'up', spot: 'none' }, MOTION_OUT = { notice: 'fade', spot: 'fade' };

// ── 綜藝橋段：鋪陳、反轉、反應排好的一組，換掉文字就能用 ──
const SKITS = {
  反轉打臉: ['先把期待堆高，停一拍，再反轉', [['bar', '這把應該穩了吧\n大家都這樣說', 3], ['stick', '點點點', 1.4], ['pop', '結果當場暴斃\n三秒躺平', 2.6, { sndIn: 'lib:cinematic-slam-big', moveIn: 'slam' }], ['stick', '三花傻眼\n蛤？', 1.8]]],
  答案揭曉: ['出題、倒數、公布', [['bar', '猜猜看多少傷害？\n留言先寫答案', 3], ['timer', '倒數開始\n3\n揭曉', 5], ['count', '實際傷害\n1.2 億', 4], ['stick', '驚呆\n真的假的', 1.6]]],
  換裝前後: ['先講痛點，再秀差距', [['pop', '這裝備不行\n打一隻要半分鐘', 2.6], ['versus', '只換一把武器\n換之前：3000 萬\n\n換之後：1.2 億', 5], ['stick', '耍帥\n輕鬆', 1.8]]],
  掉寶時刻: ['通知跳出來，畫面停在那件東西上', [['notice', '流亡黯道\n撿到了：崇高石 ×10', 3], ['spot', '就是這顆', 3], ['stick', '眼睛發光\n神裝！', 1.8], ['pop', '發了發了', 2.2]]],
  死亡回放: ['重看一次是怎麼死的', [['pop', '等一下\n倒帶重看', 2.2, { moveIn: 'crt' }], ['spot', '兇手在這', 3, { opt: 'circle' }], ['stick', '三花問號\n？？？', 1.6], ['bar', '死因：站太近\n下次先往旁邊滾', 3.5]]],
  數據吐槽: ['先看排行，再吐槽最後一名', [['rank', '這季誰最快\n第一名：95\n\n第二名：82\n\n我：12', 5], ['stick', '嫌棄\n……', 1.6], ['pop', '沒有人在意\n我自己在意', 2.4]]],
  段落開場: ['告訴觀眾現在講到哪', [['steps', '這支影片會講\n*第一段*\n\n第二段\n\n第三段', 4], ['bar', '第一段\n先講結論', 3]]],
  結尾收尾: ['整理重點，請觀眾訂閱', [['panel', '今天重點\n第一：說明\n\n第二：說明\n\n第三：說明', 6], ['subs', '頻道名稱\n訂閱', 4.5]]],
};
