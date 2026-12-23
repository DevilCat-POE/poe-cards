// 綜藝貼圖：自己畫的符號＋微軟 Fluent Emoji（MIT 授權，授權全文在 emo/LICENSE.txt）
const EMOJI = {"生氣": "angry_face", "傻眼爆頭": "exploding_head", "笑到哭": "face_with_tears_of_joy", "笑翻": "rolling_on_the_floor_laughing", "大哭": "loudly_crying_face", "拜託": "pleading_face", "耍帥": "smiling_face_with_sunglasses", "思考": "thinking_face", "懷疑": "face_with_raised_eyebrow", "無言": "expressionless_face", "翻白眼": "face_with_rolling_eyes", "尷尬": "flushed_face", "嚇到": "face_screaming_in_fear", "罵髒話": "face_with_symbols_on_mouth", "想吐": "nauseated_face", "冷掉": "cold_face", "太熱": "hot_face", "得意": "smirking_face", "見錢眼開": "money_mouth_face", "眼睛發亮": "star_struck", "慶祝": "partying_face", "笑死": "skull", "小丑": "clown_face", "大便": "pile_of_poo", "幽靈": "ghost", "融化": "melting_face", "敬禮": "saluting_face", "閉嘴": "zipper_mouth_face", "睡著": "sleeping_face", "火": "fire", "爆炸": "collision", "一百分": "hundred_points", "錢袋": "money_bag", "錢飛走": "money_with_wings", "寶石": "gem_stone", "冠軍": "trophy", "皇冠": "crown", "警告": "warning", "心碎": "broken_heart", "愛心": "red_heart", "偷看": "eyes", "想到了": "light_bulb", "起飛": "rocket", "炸彈": "bomb", "對決": "crossed_swords", "防禦": "shield", "等待": "hourglass_not_done", "上漲": "chart_increasing", "下跌": "chart_decreasing", "看戲": "popcorn", "讚": "thumbs_up", "爛": "thumbs_down", "鼓掌": "clapping_hands", "感謝": "folded_hands", "指這裡": "backhand_index_pointing_right", "扶額": "person_facepalming", "聳肩": "person_shrugging"};
const MOTION = { '': '不動', shake: '抖動', bounce: '彈跳', pulse: '一縮一放', swing: '搖擺', float: '飄浮', spin: '旋轉', flick: '閃動' };
const MO = { shake: t => [Math.sin(t * 31) * .018, Math.cos(t * 27) * .012, Math.sin(t * 38) * .055, 1], bounce: t => [0, -Math.abs(Math.sin(t * 5.2)) * .13, 0, 1], pulse: t => [0, 0, 0, 1 + Math.sin(t * 7.5) * .07], swing: t => [0, 0, Math.sin(t * 4.2) * .16, 1], float: t => [0, Math.sin(t * 2.6) * .045, Math.sin(t * 1.7) * .03, 1], spin: t => [0, 0, t * 1.8, 1], flick: t => [0, 0, Math.floor(t * 12) % 2 * Math.PI, 1] };

const sBlob = (c, pts, col) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fillStyle = col; c.fill(); };
const sGlyph = (c, s, x, y, size, col, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = F.round(size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .09; c.strokeStyle = col; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
const sPen = (c, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; };
const S_RED = '#e8404a', S_YEL = '#ffd23c', S_BLU = '#5bb8ff';
// 名稱: [預設動態, 畫法, 整個畫面大小?]；畫在 512x512，最後自動加白邊
const SYMS = {
  問號: ['swing', c => { sGlyph(c, '?', 262, 262, 380, S_YEL); }],
  滿頭問號: ['float', c => { sGlyph(c, '?', 262, 290, 270, S_YEL, .04); sGlyph(c, '?', 108, 170, 170, S_BLU, -.3); sGlyph(c, '?', 412, 150, 190, '#ff9a5a', .28); }],
  驚嘆號: ['shake', c => { sBlob(c, [[196, 70], [316, 70], [292, 318], [220, 318]], S_RED); c.fillStyle = S_RED; c.beginPath(); c.arc(256, 398, 46, 0, 7); c.fill(); }],
  問號驚嘆號: ['shake', c => { sGlyph(c, '?', 178, 262, 330, S_YEL, -.1); sBlob(c, [[322, 84], [428, 100], [380, 322], [320, 314]], S_RED); c.fillStyle = S_RED; c.beginPath(); c.arc(338, 392, 40, 0, 7); c.fill(); }],
  生氣符號: ['pulse', c => { sPen(c, 40, S_RED); for (let i = 0; i < 4; i++) { c.save(); c.translate(256, 256); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(46, -176); c.quadraticCurveTo(50, -50, 176, -46); c.stroke(); c.restore(); } }],
  冷汗: ['float', c => { for (const [x, y, s] of [[190, 250, 1.25], [356, 176, .8], [366, 372, .62]]) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(.24); const g = c.createLinearGradient(0, -130, 0, 110); g.addColorStop(0, '#c9ecff'); g.addColorStop(1, S_BLU); c.fillStyle = g; c.beginPath(); c.moveTo(0, -136); c.bezierCurveTo(36, -50, 82, -8, 82, 42); c.arc(0, 42, 82, 0, Math.PI); c.bezierCurveTo(-82, -8, -36, -50, 0, -136); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-34, 46, 13, 30, .3, 0, 7); c.fill(); c.restore(); } }],
  無言黑線: ['', c => { const g = c.createLinearGradient(0, 60, 0, 460); g.addColorStop(0, '#20242f'); g.addColorStop(1, 'rgba(32,36,47,0)'); c.fillStyle = g; [330, 250, 390, 290, 360, 230, 310].forEach((h, i) => c.fillRect(62 + i * 60, 60, 24, h)); }, 0, 1],
  點點點: ['bounce', c => { c.fillStyle = '#2b2f3a'; for (const x of [116, 256, 396]) { c.beginPath(); c.arc(x, 270, 48, 0, 7); c.fill(); } }],
  閃亮: ['pulse', c => { for (const [x, y, r] of [[210, 290, 190], [396, 130, 100], [408, 398, 70]]) { c.fillStyle = S_YEL; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2, b = a + Math.PI / 2; if (!i) c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.quadraticCurveTo(x, y, x + Math.cos(b) * r, y + Math.sin(b) * r); } c.fill(); } }],
  打叉: ['shake', c => { sPen(c, 84, S_RED); c.beginPath(); c.moveTo(112, 112); c.lineTo(400, 400); c.moveTo(400, 112); c.lineTo(112, 400); c.stroke(); }],
  打勾: ['pulse', c => { sPen(c, 84, '#37c871'); c.beginPath(); c.moveTo(96, 276); c.lineTo(212, 392); c.lineTo(420, 128); c.stroke(); }],
  紅圈: ['pulse', c => { sPen(c, 26, S_RED); c.beginPath(); for (let i = 0; i <= 80; i++) { const a = -2 + i / 80 * 6.9, r = 1 - i / 80 * .07; c[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * 206 * r, 256 + Math.sin(a) * 182 * r); } c.stroke(); }],
  紅箭頭: ['bounce', c => { sBlob(c, [[204, 60], [308, 60], [300, 270], [404, 262], [256, 456], [108, 262], [212, 270]], S_RED); }],
  爆炸框: ['pulse', c => { const star = (r, k, col) => { const p = []; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, q = i % 2 ? r * k : r * (.86 + (i * 37 % 11) / 70); p.push([256 + Math.cos(a) * q, 256 + Math.sin(a) * q]); } sBlob(c, p, col); }; star(236, .68, S_RED); star(186, .68, S_YEL); star(120, .7, '#fff'); }],
  手指按讚: ['bounce', c => { c.fillStyle = S_YEL; c.beginPath(); c.roundRect(176, 214, 232, 208, 44); c.fill(); c.beginPath(); c.moveTo(186, 262); c.quadraticCurveTo(256, 190, 250, 88); c.quadraticCurveTo(334, 70, 322, 232); c.lineTo(322, 300); c.lineTo(186, 320); c.fill(); c.fillStyle = S_BLU; c.beginPath(); c.roundRect(92, 226, 76, 190, 20); c.fill(); sPen(c, 9, 'rgba(90,60,0,.45)'); for (const y of [276, 328, 378]) { c.beginPath(); c.moveTo(318, y); c.lineTo(402, y); c.stroke(); } }],
  集中線: ['flick', c => { let a = 7; const R = () => (a = (a * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 150; i++) { const t = i / 150 * 6.2832 + R() * .03, r = .62 + R() * .34, w = .004 + R() * .014, P = (q, d) => [960 + Math.cos(t + d) * 960 * q * 1.05, 540 + Math.sin(t + d) * 540 * q * 1.05]; sBlob(c, [P(r, 0), P(1.6, -w), P(1.6, w)], 'rgba(12,12,16,.94)'); } }, 1],
  閃光線: ['flick', c => { let a = 19; const R = () => (a = (a * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 110; i++) { const t = i / 110 * 6.2832 + R() * .03, r = .66 + R() * .3, w = .004 + R() * .013, P = (q, d) => [960 + Math.cos(t + d) * 960 * q * 1.05, 540 + Math.sin(t + d) * 540 * q * 1.05]; sBlob(c, [P(r, 0), P(1.6, -w), P(1.6, w)], '#ffffff'); } }, 1],
  低落陰影: ['', c => { const g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(38,34,92,.86)'); g.addColorStop(1, 'rgba(38,34,92,0)'); c.fillStyle = g; c.fillRect(0, 0, 1920, 620); let a = 5; const R = () => (a = (a * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 46; i++) { const x = i * 42 + R() * 14, h = 160 + R() * 330, q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(14,12,40,.9)'); q.addColorStop(1, 'rgba(14,12,40,0)'); c.fillStyle = q; c.fillRect(x, 0, 5 + R() * 8, h); } }, 1],
};
const symCache = new Map();
async function stickerArt(name) { // → { src, w, h, mo, full }；符號畫好加白邊和陰影，表情直接用圖
  if (symCache.has(name)) return symCache.get(name); let out;
  if (SYMS[name]) {
    const [mo, draw, full, bare] = SYMS[name], w = full ? 1920 : 512, h = full ? 1080 : 512, a = newCanvas(w, h), c = a.getContext('2d'); await document.fonts.load(F.round(100), '?'); draw(c);
    let v = a; if (!full && !bare) { v = newCanvas(568, 568); const x = v.getContext('2d'), m = newCanvas(512, 512), q = m.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, 512, 512); const e = newCanvas(568, 568), y = e.getContext('2d'); for (let i = 0; i < 24; i++) y.drawImage(m, 28 + Math.cos(i / 24 * 6.2832) * 15, 28 + Math.sin(i / 24 * 6.2832) * 15); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 14; x.shadowOffsetY = 6; x.drawImage(e, 0, 0); x.shadowColor = 'transparent'; x.drawImage(a, 28, 28); }
    out = { src: v.toDataURL('image/png'), w: v.width, h: v.height, mo, full: !!full };
  } else if (EMOJI[name]) { const b = await (await fetch('emo/' + EMOJI[name] + '.png')).blob(), src = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); out = { src, w: 256, h: 256, mo: 'bounce', full: false }; }
  else return null;
  symCache.set(name, out); return out;
}
const findSticker = s => { s = s.trim(); const all = [...Object.keys(SYMS), ...Object.keys(EMOJI)]; return all.find(n => n === s) || all.find(n => n.includes(s) || s.includes(n)); };

// 貼圖和迷因底下的字：白字黑邊，跟著圖走，超出畫面就放到上面
function caption(c, card) {
  const l = [card.title, ...card.lines].filter(s => s && s.trim()).slice(0, 2); if (!l.length) return; const m = card.im?.find(q => q.w < 1700) || card.im?.[0], size = [104, 66].map(s => s * (card.z2 || 1)), tall = size[0] * 1.15 + (l[1] ? size[1] * 1.25 : 0);
  let x = 960, y = 860; if (m && m.w < 1700) { const h = m.w * m.r; x = m.x + m.w / 2; y = m.y + h + size[0] * .62 + 8; if (y + tall - size[0] * .5 > 1050) y = Math.max(size[0] * .7, m.y - tall + size[0] * .4); }
  const wide = Math.max(...l.map((s, i) => Math.min(1500, widthOf(c, s, F.round(size[i]))))); x = Math.max(wide / 2 + 50, Math.min(1870 - wide / 2, x));
  l.forEach((s, i) => { put(c, s, x, y, F.round, i ? S_YEL : '#ffffff', { size: size[i], max: 1500, align: 'center', stroke: .26, strokeColor: '#111', fat: .03, paper: false }); y += size[0] * .62 + size[1] * .62; });
}

// ── 迷因影片的即時去背預覽（公式跟輸出時一樣） ──
const keyCv = newCanvas(8, 8), keyCx = keyCv.getContext('2d', { willReadFrequently: true });
function keyed(video, d, sim, size = 440) { // 畫出去背、裁好的一格，回傳畫布
  const [bx, by, bw, bh] = d.box, vw = video.videoWidth, vh = video.videoHeight, w = Math.max(8, Math.min(size, vw * bw) | 0), h = Math.max(8, w * (vh * bh) / (vw * bw) | 0); if (keyCv.width !== w || keyCv.height !== h) { keyCv.width = w; keyCv.height = h; }
  keyCx.clearRect(0, 0, w, h); keyCx.drawImage(video, bx * vw, by * vh, bw * vw, bh * vh, 0, 0, w, h); if (!d.key) return keyCv;
  const I = keyCx.getImageData(0, 0, w, h), p = I.data, k = [0, 2, 4].map(i => parseInt(d.key.substr(i, 2), 16)), blue = k[2] > k[1], U = (r, g, b) => -.169 * r - .331 * g + .5 * b, V = (r, g, b) => .5 * r - .419 * g - .081 * b, ku = U(...k), kv = V(...k);
  for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2], q = Math.hypot(U(r, g, b) - ku, V(r, g, b) - kv) / 360.6, a = (q - sim) / .07; p[i + 3] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255; if (blue) { const s = b - (r + g) / 2; if (s > 0) p[i + 2] = b - s; } else if (g > r) p[i + 1] = r; }
  keyCx.putImageData(I, 0, 0); return keyCv;
}
function memePose(m, len, t, x, y, w, h) { // 進退場的位置和大小，跟輸出的算式一致
  const T = .24, a = Math.min(1, t / T), z = Math.max(0, Math.min(1, (len - t) / T)); let s = 1, dx = 0, dy = 0, o = 1; const cx = x + w / 2, cy = y + h / 2;
  if (m.in === 'pop' && a < 1) s = Math.max(.02, 1 + 2.7 * (a - 1) ** 3 + 1.7 * (a - 1) ** 2); if (m.out === 'pop' && z < 1) s = Math.max(.02, z * (2 - z));
  for (const [how, e] of [[m.in, (1 - a) ** 3], [m.out, (1 - z) ** 3]]) { if (how === 'up') dy += (1080 - cy + h / 2) * e; if (how === 'side') dx += (cx > 960 ? 1920 - cx + w / 2 : -(cx + w / 2)) * e; }
  if (m.in === 'fade') o = Math.min(o, t / .2); if (m.out === 'fade') o = Math.min(o, (len - t) / .2); return { x: cx + dx - w * s / 2, y: cy + dy - h * s / 2, w: w * s, h: h * s, o: Math.max(0, Math.min(1, o)) };
}

// 講到什麼配什麼：[字幕裡的話, 貼圖, 迷因檔名裡的字]。規則版用；AI 版自己挑
const MOODS = [
  [/為什麼呢|怎麼回事|什麼情況|搞不懂|聽不懂|發生什麼/, '滿頭問號', /question|are you sure|\?\?/i], [/一定要.{0,6}嗎|真的要.{0,6}嗎|覺得有強嗎|確定嗎/, '懷疑', /are you sure|vince/i], [/秒殺|炸了|爆炸|灰飛煙滅/, '爆炸', /damage|explosion|tnt/i],
  [/超級強|太強|很屌|超強|無敵|不得了/, '傻眼爆頭', /wow|yeah boy|damage/i], [/漂亮|舒服|完美|很爽|太爽/, '耍帥', /nice|pretty good|glasses|noice/i], [/死了|死掉|暴斃|被秒/, '笑死', /you died|be right back|to be continued/i], [/很虧|浪費錢|好貴|太貴|漲價|賠錢/, '錢飛走', /crying|not my wallet/i],
  [/賺了|賺到|發財|便宜/, '見錢眼開', /yeah boy|wow/i], [/無腦|白痴|耍白痴|傻逼|傻眼|很扯|誇張/, '扶額', /stop|vince|bald guy/i], [/不要再|不用管|沒必要|不需要/, '打叉', /stop|cross/i], [/抱歉|不好意思/, '感謝', /crying/i], [/又來|又要|再來一次/, '翻白眼', /here we go/i],
  [/BUG|bug/, '驚嘆號', /error|triggered|glitch/i], [/等一下|等等|載入/, '等待', /loading/i], [/結束|掰掰|到這邊/, '敬禮', /to be continued|shutdown/i], [/給你看|注意看|看到嗎/, '偷看', /zoom/i],
];
