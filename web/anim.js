// 動態字卡：把字卡拆成「底＋每個重點」幾層，再依時間合成一格。1920×1080、透明底。
const VW = 1920, VH = 1080, STEP = .35;
const MOVES = { auto: '跟著風格', fade: '淡入淡出', left: '從左邊滑', right: '從右邊滑', up: '從下往上', down: '從上往下', grow: '由小變大', punch: '由大定格', wipe: '橫向抹開', none: '直接出現' };
const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const clamp = v => Math.max(0, Math.min(1, v));
const ease = p => 1 - Math.pow(1 - clamp(p), 4);

async function makeAnim(card, opt) { // opt: drawCard 的選項 + dur, moveIn, moveOut, speed, blur, sweep
  const layer = async part => { const v = newCanvas(VW, VH); await drawCard(v, card, { ...opt, part, images: [] }); return v; };
  const split = card.style === 'panel' || card.style === 'wide', look = card.look || opt.look;
  const solid = ['stone', 'cat', 'phantom', 'ink', 'vhs'].includes(look);
  const auto = { panel: solid ? 'side' : 'nudge', wide: 'fade', pop: 'punch', bar: 'wipe', image: 'fade' }[card.style];
  const A = { left: opt.side === 'left', speed: opt.speed || .4, blur: opt.blur, base: await layer(split ? 'bg' : null), items: [], images: opt.images || [],
    in: !opt.moveIn || opt.moveIn === 'auto' ? auto : opt.moveIn, out: !opt.moveOut || opt.moveOut === 'auto' ? auto : opt.moveOut };
  if (split) for (let i = 0; i < card.items.length; i++) A.items.push(await layer(i));
  A.dur = Math.max(opt.dur, A.speed * 2 + A.items.length * STEP + 1); // 重點多時至少留時間讀完
  if (opt.sweep && !split && card.style !== 'image') A.tmp = newCanvas(VW, VH);
  return A;
}

// 把畫布擺到轉場中的位置；q 從 0（還沒出現）到 1（定位）
function place(c, move, q, A) {
  const z = 1 - q, zoom = v => { c.translate(VW / 2, VH / 2); c.scale(v, v); c.translate(-VW / 2, -VH / 2); };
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
const MOVING = ['side', 'left', 'right', 'up', 'down', 'grow', 'punch'];

function drawSharp(c, A, t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VW, VH);
  if (t < 0 || t > A.dur) return;
  const leaving = t > A.dur - A.speed, raw = leaving ? (A.dur - t) / A.speed : t / A.speed, move = leaving ? A.out : A.in, q = move === 'none' ? 1 : ease(raw), t0 = A.in === 'none' ? 0 : A.speed * .7;
  c.save(); place(c, move, q, A);
  const ga = c.globalAlpha; c.drawImage(A.base, 0, 0);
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
    c.globalAlpha = gi * p; c.drawImage(m.img, m.x, m.y + (1 - p) * 22, m.w, m.w * m.img.height / m.img.width);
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
  const leaving = t > A.dur - A.speed, on = A.blur && (t < A.speed && MOVING.includes(A.in) || leaving && MOVING.includes(A.out));
  const near = (leaving ? (A.dur - t) : t) / A.speed; // 快停下來時就不用再算
  if (on && near < .75) average(c, A, t, A.blur, 4); else drawSharp(c, A, t);
}
