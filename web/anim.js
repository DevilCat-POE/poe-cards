// 動態字卡：把字卡拆成「底＋每個重點」幾層，再依時間合成一格。1920×1080、透明底。
const VW = 1920, VH = 1080, IN = .4, OUT = .3, STEP = .35;
const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const clamp = v => Math.max(0, Math.min(1, v));
const ease = p => 1 - Math.pow(1 - clamp(p), 4);

async function makeAnim(card, opt) { // opt: drawCard 的選項 + dur, sweep
  const layer = async part => { const v = newCanvas(VW, VH); await drawCard(v, card, { ...opt, part }); return v; };
  const split = card.style === 'panel' || card.style === 'wide';
  const A = { kind: card.style, look: opt.look, left: opt.side === 'left', dur: opt.dur, base: await layer(split ? 'bg' : null), items: [] };
  if (split) for (let i = 0; i < card.items.length; i++) A.items.push(await layer(i));
  A.dur = Math.max(A.dur, IN + A.items.length * STEP + 1.2); // 重點多時至少留時間讀完
  if (opt.sweep && !split) A.tmp = newCanvas(VW, VH);
  return A;
}

function drawFrame(c, A, t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, VW, VH);
  const p = ease(t / IN), bye = ease((A.dur - t) / OUT), on = p * bye; c.save();
  if (A.kind === 'panel') {
    const solid = A.look === 'stone' || A.look === 'cat'; // 貼邊的整塊滑進來，浮在畫面上的淡入
    c.translate((A.left ? -1 : 1) * (solid ? 640 : 36) * (1 - on), 0); if (!solid) c.globalAlpha = on;
  } else if (A.kind === 'wide') c.globalAlpha = on;
  else if (A.kind === 'pop') { // 快速定格，不彈跳
    const z = 1 + .12 * (1 - p); c.globalAlpha = clamp(t / .1) * bye; c.translate(VW / 2, VH / 2); c.scale(z, z); c.translate(-VW / 2, -VH / 2);
  } else { c.beginPath(); c.rect(0, 0, 60 + (VW - 60) * on, VH); c.clip(); }
  const ga = c.globalAlpha; c.drawImage(A.base, 0, 0);
  A.items.forEach((v, i) => { const q = ease((t - IN * .7 - i * STEP) / .4); if (q > 0) { c.globalAlpha = ga * q; c.drawImage(v, 0, (1 - q) * 22); } });
  c.globalAlpha = ga;
  if (A.tmp) {
    const q = (t - IN - .3) / .8;
    if (q > 0 && q < 1) {
      const m = A.tmp.getContext('2d'), x = -200 + q * (VW + 400), g = m.createLinearGradient(x - 90, 0, x + 90, 50);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      m.globalCompositeOperation = 'copy'; m.drawImage(A.base, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = g; m.fillRect(0, 0, VW, VH);
      c.drawImage(A.tmp, 0, 0);
    }
  }
  c.restore();
}
