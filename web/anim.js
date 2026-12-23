// 動態字卡：把字卡拆成「底＋每個重點」幾層，再依時間合成一格。1920×1080、透明底。
const VW = 1920, VH = 1080, STEP = .35;
const MOVES = { auto: '跟著風格', fade: '淡入淡出', left: '從左邊滑', right: '從右邊滑', up: '從下往上', down: '從上往下', grow: '由小變大', punch: '由大定格', wipe: '橫向抹開', none: '直接出現',
  glitch: '故障切片', rgb: '色偏分離', snow: '電視雜訊', mosaic: '馬賽克', crt: '電視開機', signal: '訊號斷續',
  slash: '斜切刀光', split: '上下對開', blinds: '百葉窗', iris: '圓形展開', dissolve: '顆粒溶解', flash: '閃白', slam: '重擊震動', spin: '旋轉甩入', stretch: '拉伸彈入' };
const MOVE_GROUPS = { 基本: ['auto', 'fade', 'left', 'right', 'up', 'down', 'grow', 'punch', 'wipe', 'none'], 故障: ['glitch', 'rgb', 'snow', 'mosaic', 'crt', 'signal'], 特效: ['slash', 'split', 'blinds', 'iris', 'dissolve', 'flash', 'slam', 'spin', 'stretch'] };
const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const clamp = v => Math.max(0, Math.min(1, v));
const ease = p => 1 - Math.pow(1 - clamp(p), 4);

async function makeAnim(card, opt) { // opt: drawCard 的選項 + dur, moveIn, moveOut, speed, blur, sweep
  const hots = [], layer = async part => { const v = newCanvas(VW, VH), l = []; await drawCard(v, card, { ...opt, part, images: [], hots: l }); hots.push(l); return v; };
  const split = card.style === 'panel' || card.style === 'wide', look = card.look || opt.look;
  const solid = ['stone', 'cat', 'phantom', 'vhs', 'sumi'].includes(look);
  const auto = { panel: solid ? 'side' : 'nudge', wide: 'fade', pop: 'punch', bar: 'wipe', image: 'fade', stick: 'punch', meme: 'punch', ...MOTION_MOVE }[card.style], free = ['image', 'stick', 'meme'].includes(card.style);
  const A = { left: opt.side === 'left', speed: opt.speed || .4, blur: opt.blur, flicker: opt.flicker, focus: { panel: [opt.side === 'left' ? 310 : 1610, 540], bar: [420, 900] }[card.style] || [960, 540], base: await layer(split ? 'bg' : null), items: [], images: opt.images || [],
    in: !opt.moveIn || opt.moveIn === 'auto' ? auto : opt.moveIn, out: !opt.moveOut || opt.moveOut === 'auto' ? MOTION_OUT[card.style] || auto : opt.moveOut };
  const M = isMotion(card.style) ? planOf(card, opt) : null; if (M) { const [mx, my, mw, mh] = M.rect; A.focus = A.pivot = [mx + mw / 2, my + mh / 2]; }
  if (split) for (let i = 0; i < card.items.length; i++) A.items.push(await layer(i));
  A.look = look; A.autoIn = !opt.moveIn || opt.moveIn === 'auto'; A.autoOut = !opt.moveOut || opt.moveOut === 'auto'; const sig = !free && !M?.quiet && card.style !== 'steps' && SIGNATURE[look]; if (free) A.look = 'stick'; if (M?.quiet) A.look = 'quiet'; if (sig) { if (A.autoIn) A.in = sig[0]; if (A.autoOut) A.out = sig[1]; }
  A.accent = ACCENT[look] || '#ffffff'; if (FX[A.in] || FX[A.out]) A.box = boxOf([A.base, ...A.items, ...A.images.map(m => { const v = newCanvas(VW, VH); v.getContext('2d').drawImage(m.img, m.x, m.y, m.w, m.w * m.img.height / m.img.width); return v; })]);
  if (VEILS.includes(look) && card.style !== 'wide' && !free && A.box) A.core = boxOf([A.base, ...A.items], 236);
  A.itemAt = i => (A.in === 'none' ? 0 : A.speed * .7) + i * STEP;
  if (FX[A.in] || FX[A.out]) A.speed *= 1.6; // 特效要多一點時間才看得清楚
  if (M) { A.t0 = A.in === 'none' ? 0 : A.speed * .6; A.live = (c, t) => M.paint(c, t - A.t0); A.beats = M.beats; A.liveEnd = A.t0 + M.end; }
  A.dur = Math.max(opt.dur, A.speed * 2 + A.items.length * STEP + 1, M ? A.liveEnd + .7 + A.speed : 0); // 重點多時至少留時間讀完
  if (opt.sweep && !split && !free && !M) A.tmp = newCanvas(VW, VH);
  A.hold = opt.hold; A.pops = [];
  if (opt.pulse && !M) hots.forEach((l, i) => { // 重點字：字卡定位、或那一點出現之後，依序跳一下
    const seen = new Set(), t0 = Math.max(A.speed + .06, i ? A.itemAt(i - 1) + .32 : 0);
    for (const h of l) { const k = [h.t, h.x, h.y, h.m.e, h.m.f].map(v => typeof v === 'number' ? Math.round(v / 8) : v).join(); if (!seen.has(k)) A.pops.push({ ...h, at: t0 + seen.size * .09 }); seen.add(k); }
  });
  // 這段時間每一格都一樣，輸出時不用重畫
  A.still = [Math.max(A.speed, A.liveEnd || 0, A.items.length ? A.itemAt(A.items.length - 1) + .4 : 0, A.images.some(m => m.at) ? A.itemAt(Math.max(0, A.items.length - 1)) + .4 : 0, A.tmp ? A.speed + 1.1 : 0, ...A.pops.map(h => h.at + POP)) + .02, A.dur - A.speed - .001];
  if (opt.flicker || ZOOM[opt.hold] || A.images.some(m => MO[m.mo])) A.still = [0, -1];
  return A;
}

// 把畫布擺到轉場中的位置；q 從 0（還沒出現）到 1（定位）
function place(c, move, q, A) {
  const z = 1 - q, [px, py] = A.pivot || [VW / 2, VH / 2], zoom = v => { c.translate(px, py); c.scale(v, v); c.translate(-px, -py); };
  if (move === 'fade') c.globalAlpha *= q;
  else if (move === 'nudge') { c.globalAlpha *= q; c.translate((A.left ? -36 : 36) * z, 0); }
  else if (move === 'side') c.translate((A.left ? -780 : 780) * z, 0);
  else if (move === 'left') c.translate(-VW * z, 0);
  else if (move === 'right') c.translate(VW * z, 0);
  else if (move === 'up') c.translate(0, VH * z);
  else if (move === 'down') c.translate(0, -VH * z);
  else if (move === 'grow') { c.globalAlpha *= clamp(q * 1.6); zoom(.4 + .6 * q); }
  else if (move === 'punch') { c.globalAlpha *= clamp(q * 1.6); zoom(1 + .35 * z); }
  else if (move === 'wipe') { c.beginPath(); c.rect(0, 0, VW * q, VH); c.clip(); }
}
const POP = .55, ZOOM = { in: [1, 1.04], out: [1.04, 1] };
const MOVING = ['side', 'left', 'right', 'up', 'down', 'grow', 'punch', 'split', 'spin', 'stretch'];

// ── 特效轉場：先把整張畫好（T），再加工。p 從 0 到 1（沒有緩動），q 是緩動後的值，f 是格號（決定亂數）──
const fxCv = {}, tmpCv = n => { const v = fxCv[n] || (fxCv[n] = newCanvas(VW, VH)), x = v.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = true; x.clearRect(0, 0, VW, VH); return [v, x]; };
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function tint(n, src, col) { const [v, x] = tmpCv(n); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, VW, VH); x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0); return v; }
function rgbSplit(c, T, dx, dy = 0) { const a = tint('r', T, '#ff0000'), b = tint('b', T, '#00ffff'); c.drawImage(a, -dx, -dy); c.globalCompositeOperation = 'lighter'; c.drawImage(b, dx, dy); c.globalCompositeOperation = 'source-over'; }
function slices(c, T, k, f, amp = 420) { // 切成高低不一的橫條，隨機左右錯位
  for (let y = 0, i = 0; y < VH; i++) { const h = Math.round(14 + hash(f * 31 + i) * 100), on = hash(f * 17 + i * 3) < .25 + k * .6, dx = on ? (hash(f * 7 + i * 5) - .5) * amp * k : 0; c.drawImage(T, 0, y, VW, h, dx, y, VW, h); y += h; }
}
function grain(cells, f) { const v = newCanvas(cells, Math.round(cells * 9 / 16)), x = v.getContext('2d'), d = x.createImageData(v.width, v.height); for (let i = 0; i < d.data.length; i += 4) { const n = hash(i * .37 + f) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return v; }
let grainField; // 溶解用的固定亂數
const FX = {
  glitch(c, T, p, q, f) { const k = 1 - q; if (p < .5 && hash(f * 3) < .28) return; const [v, x] = tmpCv('s'); slices(x, T, k, f); rgbSplit(c, v, 46 * k * (hash(f) > .5 ? 1 : -1), 4 * k); },
  rgb(c, T, p, q) { c.globalAlpha = clamp(p * 3); rgbSplit(c, T, 190 * (1 - q), 26 * (1 - q)); },
  snow(c, T, p, q, f) { const [v, x] = tmpCv('s'), k = 1 - p; slices(x, T, k * .5, f, 160); x.globalCompositeOperation = 'source-atop'; x.imageSmoothingEnabled = false; x.globalAlpha = clamp(k * 1.5); x.drawImage(grain(320, f), 0, 0, VW, VH); c.globalAlpha = clamp(p * 5); c.drawImage(v, 0, 0); },
  mosaic(c, T, p, q) { const s = Math.max(1, Math.round(110 * Math.pow(1 - p, 1.6))); c.globalAlpha = clamp(p * 4); if (s < 2) return c.drawImage(T, 0, 0); const [v, x] = tmpCv('s'), w = Math.ceil(VW / s), h = Math.ceil(VH / s); x.drawImage(T, 0, 0, w, h); c.imageSmoothingEnabled = false; c.drawImage(v, 0, 0, w, h, 0, 0, w * s, h * s); c.imageSmoothingEnabled = true; },
  crt(c, T, p) { const a = ease(p / .4), b = ease((p - .35) / .65), [v, x] = tmpCv('s'); x.drawImage(T, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(255,255,255,${1 - b})`; x.fillRect(0, 0, VW, VH); c.translate(VW / 2, VH / 2); c.scale(.08 + .92 * a, .008 + .992 * b); c.translate(-VW / 2, -VH / 2); c.drawImage(v, 0, 0); },
  signal(c, T, p, q, f) { const on = p > .82 || hash(f * 5 + 2) < .3 + p * .8; if (!on) return; const [v, x] = tmpCv('s'); slices(x, T, (1 - p) * .35, f, 260); c.globalAlpha = p > .82 ? 1 : .45 + hash(f) * .55; c.translate(0, p < .6 && hash(f * 9) > .72 ? (hash(f) - .5) * 170 : 0); rgbSplit(c, v, 14 * (1 - p)); },
  slash(c, T, p, q) { q = 1 - Math.pow(1 - p, 2); const e = -700 + q * (VW + 1400); c.save(); c.beginPath(); c.moveTo(-800, 0); c.lineTo(e + 300, 0); c.lineTo(e - 300, VH); c.lineTo(-800, VH); c.clip(); c.drawImage(T, 0, 0); c.restore(); if (q < .995) { const a = 1 - q; c.fillStyle = `rgba(255,255,255,${clamp(a * 3)})`; c.beginPath(); c.moveTo(e + 300, 0); c.lineTo(e + 300 + 60 * a + 6, 0); c.lineTo(e - 300 + 60 * a + 6, VH); c.lineTo(e - 300, VH); c.fill(); } },
  split(c, T, p, q) { const d = VW * (1 - q); c.drawImage(T, 0, 0, VW, VH / 2, -d, 0, VW, VH / 2); c.drawImage(T, 0, VH / 2, VW, VH / 2, d, VH / 2, VW, VH / 2); },
  blinds(c, T, p) { const n = 16, w = VW / n; for (let i = 0; i < n; i++) { const u = ease((p - i / n * .5) / .5), s = Math.min(w, Math.ceil(w * u)); if (s > 0) c.drawImage(T, i * w, 0, s, VH, i * w, 0, s, VH); } },
  iris(c, T, p, q, f, A) { q = p * p * (3 - 2 * p); const [x, y] = A.focus, r = Math.hypot(Math.max(x, VW - x), Math.max(y, VH - y)) * q; c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.drawImage(T, 0, 0); },
  dissolve(c, T, p) { if (!grainField) { grainField = newCanvas(240, 135); const x = grainField.getContext('2d'); grainField.data = x.createImageData(240, 135); grainField.n = [...Array(240 * 135)].map((_, i) => hash(i * 1.7) * .75 + hash((i / 960 | 0) * 9 + (i % 240 / 6 | 0)) * .25); } const x = grainField.getContext('2d'), d = grainField.data; for (let i = 0; i < grainField.n.length; i++) d.data[i * 4 + 3] = clamp((p * 1.25 - grainField.n[i]) * 9) * 255; x.putImageData(d, 0, 0); const [v, z] = tmpCv('s'); z.drawImage(T, 0, 0); z.globalCompositeOperation = 'destination-in'; z.imageSmoothingEnabled = false; z.drawImage(grainField, 0, 0, VW, VH); c.drawImage(v, 0, 0); },
  flash(c, T, p) { const [v, x] = tmpCv('s'); x.drawImage(T, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(255,255,255,${1 - ease(p)})`; x.fillRect(0, 0, VW, VH); c.globalAlpha = clamp(p * 8); c.drawImage(v, 0, 0); },
  slam(c, T, p, q, f) { const a = clamp(p / .3), z = 1 + 1.1 * Math.pow(1 - a, 2), k = a < 1 ? 0 : Math.pow(1 - p, 2) * 52; c.globalAlpha = clamp(p * 6); c.translate(VW / 2 + (hash(f) - .5) * k, VH / 2 + (hash(f + 9) - .5) * k); c.scale(z, z); c.translate(-VW / 2, -VH / 2); c.drawImage(T, 0, 0); },
  spin(c, T, p, q, f, A) { const [x, y] = A.focus; c.globalAlpha = clamp(q * 1.8); c.translate(x, y); c.rotate(-1.1 * (1 - q)); c.scale(.3 + .7 * q, .3 + .7 * q); c.translate(-x, -y); c.drawImage(T, 0, 0); },
  stretch(c, T, p, q, f, A) { const [x, y] = A.focus, b = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2); c.globalAlpha = clamp(p * 4); c.translate(x, y); c.scale(1 + 2.4 * (1 - q), Math.max(.02, b)); c.translate(-x, -y); c.drawImage(T, 0, 0); },
};

function drawSharp(c, A, t) {
  const leaving = t > A.dur - A.speed, raw = leaving ? (A.dur - t) / A.speed : t / A.speed, fx = raw < 1 && FX[leaving ? A.out : A.in], f = Math.floor(t * 24); // 故障每秒跳 24 次，不管輸出格率
  const mid = !fx && A.flicker && t > A.speed + .7 && t < A.dur - A.speed - .2 && (t - A.speed - .7) % 1.9 < .17;
  if (!fx && !mid || t < 0 || t > A.dur) { drawPlain(c, A, t); return leaving ? undefined : drawPops(c, A, t); }
  const [v, x] = tmpCv('T'); drawPlain(x, A, t, true);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VW, VH); c.save();
  const mv = leaving ? A.out : A.in;
  if (fx && A.core && BOXED.includes(mv)) {
    const [bx, by, bw, bh] = A.core, [u, z] = tmpCv('core'); c.save(); c.beginPath(); c.rect(0, 0, VW, VH); c.rect(bx, by, bw, bh); c.clip('evenodd'); c.globalAlpha = ease(raw); c.drawImage(v, 0, 0); c.restore();
    z.drawImage(v, bx, by, bw, bh, bx, by, bw, bh); fx(c, u, clamp(raw), ease(raw), f, { ...A, box: A.core, focus: [bx + bw / 2, by + bh / 2] });
  } else if (fx) fx(c, v, clamp(raw), ease(raw), f, A); else { const [s, z] = tmpCv('s'); slices(z, v, .22, f, 300); rgbSplit(c, s, 9); }
  c.restore();
}
function drawPops(c, A, t) { // 重點字往外擴散一圈淡掉
  for (const h of A.pops) {
    const p = (t - h.at) / POP; if (p <= 0 || p >= 1) continue; const e = 1 - Math.pow(1 - p, 3), z = 1 + e * Math.min(.45, h.size * .8 / h.w);
    c.save(); c.setTransform(h.m); c.translate(h.x + h.w / 2, h.y); c.scale(z, z); c.globalAlpha = .7 * Math.pow(1 - p, 1.6); c.font = h.font; c.letterSpacing = h.ls; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = h.col; c.fillText(h.t, -h.w / 2, 0); c.restore();
  }
}
function drawPlain(c, A, t, still) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VW, VH);
  if (t < 0 || t > A.dur) return;
  const leaving = t > A.dur - A.speed, raw = leaving ? (A.dur - t) / A.speed : t / A.speed, move = still ? 'none' : leaving ? A.out : A.in, q = move === 'none' ? 1 : ease(raw), t0 = A.itemAt(0);
  c.save(); place(c, move, q, A);
  const ga = c.globalAlpha; if (A.live) A.live(c, t); else c.drawImage(A.base, 0, 0);
  A.items.forEach((v, i) => { const p = ease((t - t0 - i * STEP) / .4); if (p > 0) { c.globalAlpha = ga * p; c.drawImage(v, 0, (1 - p) * 22); } });
  c.globalAlpha = ga;
  if (A.tmp) {
    const p = (t - A.speed - .3) / .8;
    if (p > 0 && p < 1) {
      const m = A.tmp.getContext('2d'), x = -200 + p * (VW + 400), g = m.createLinearGradient(x - 90, 0, x + 90, 50);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      m.globalCompositeOperation = 'copy'; m.drawImage(A.base, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = g; m.fillRect(0, 0, VW, VH);
      c.drawImage(A.tmp, 0, 0);
    }
  }
  c.restore();
  if (!A.images.length) return;
  c.save(); place(c, ['side', 'nudge'].includes(move) ? 'fade' : move, q, A); const gi = c.globalAlpha; // 自由擺放的圖片
  for (const m of A.images) {
    const p = m.at ? ease((t - t0 - (Math.min(m.at, A.items.length || 1) - 1) * STEP) / .4) : 1; if (p <= 0) continue;
    const h = m.w * m.img.height / m.img.width; c.globalAlpha = gi * p; if (!MO[m.mo]) { c.drawImage(m.img, m.x, m.y + (1 - p) * 22, m.w, h); continue; }
    const [dx, dy, rot, s] = MO[m.mo](Math.max(0, t - A.speed * .6)); c.save(); c.translate(m.x + m.w * (.5 + dx), m.y + h * (.5 + dy)); c.rotate(rot); c.scale(s, s); c.drawImage(m.img, -m.w / 2, -h / 2, m.w, h); c.restore(); // 貼圖自己的動態
  }
  c.restore();
}

// 動態模糊：快門打開期間取 16 個瞬間，兩兩平均（逐層平均才不會讓暗部掉色）
const pool = [];
function average(c, A, t, span, level) {
  if (!level) return drawSharp(c, A, t);
  const v = pool[level] || (pool[level] = newCanvas(VW, VH)), x = v.getContext('2d');
  average(x, A, t, span / 2, level - 1);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.globalAlpha = .5; c.drawImage(v, 0, 0);
  average(x, A, t + span / 2, span / 2, level - 1);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5; c.drawImage(v, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
function drawFrame(c, A, t) {
  const z = ZOOM[A.hold]; if (!z || t < 0 || t > A.dur) return drawMoment(c, A, t);
  const [v, x] = tmpCv('hold'), s = z[0] + (z[1] - z[0]) * t / A.dur, [fx, fy] = A.focus; drawMoment(x, A, t); // 整張慢慢推近或拉遠
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VW, VH); c.imageSmoothingQuality = 'high'; c.setTransform(s, 0, 0, s, fx * (1 - s), fy * (1 - s)); c.drawImage(v, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0);
}
function drawMoment(c, A, t) {
  const leaving = t > A.dur - A.speed, on = A.blur && (t < A.speed && MOVING.includes(A.in) || leaving && MOVING.includes(A.out));
  const near = (leaving ? (A.dur - t) : t) / A.speed; // 快停下來時就不用再算
  if (on && near < .75) average(c, A, t, A.blur, 4); else drawSharp(c, A, t);
}
