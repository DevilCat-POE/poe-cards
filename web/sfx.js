// 音效：專業音效庫（sounds.js）＋使用者自己的音檔。每個音都有「對點」秒數，疊的時候對準動作發生的那一刻。
const SR = 48000;
const WIND = s => 'whoosh-' + (s < .42 ? 'fast' : s < .8 ? 'medium' : 'slow') + '-soft'; // 風聲依動作長度挑快慢
// 每種轉場自動配什麼：[進場, 退場]，每個音是 [代號, 落在轉場的幾成]；'~' = 風聲。退場不寫就用風聲
const wind = [['~', .25]], windOut = [['~', .78]];
const AUTO = {
  fade: [wind], soft: [wind], left: [wind], right: [wind], side: [wind], nudge: [wind], up: [wind], down: [wind], echo: [wind], mask: [[['swipe-medium-soft', 0]]], focus: [[['appear-materialise', .5]], [['appear-dissolve', .1]]],
  wipe: [[['swish-soft', .3]], [['swish-soft', .7]]], grow: [[['pop-medium-in', .25]], [['pop-medium-out', .3]]], stretch: [[['move-spring', .2]], [['pop-medium-out', .3]]], punch: [[['impact-medium-soft', .3]]], slam: [[['whoosh-fast-soft', .1], ['impact-heavy-firm', .3]]],
  spin: [[['move-spin', .3]]], block: [[['swipe-fast-firm', 0], ['swipe-fast-soft', .45]], [['swipe-fast-soft', .2]]], ribbon: [[['swish-medium', .3]], [['swish-soft', .7]]], blinds: [[['mechanical-slider-light', .2]]], tiles: [[['foley-card-slide', .1], ['foley-card-touch', .8]], [['foley-card-slide', .2]]],
  zoomblur: [[['move-zoom-in', .4]], [['move-zoom-out', .2]]], whip: [[['whoosh-fast-medium', .25]], [['whoosh-fast-soft', .75]]], lens: [[['~', .25], ['shimmer-short-soft', .5]]], liquid: [[['transform-morph', 0]], [['appear-dissolve', .1]]], flip3d: [[['appear-flip-quick', .6]]], iris: [[['move-zoom-in', .5]], [['move-zoom-out', .3]]],
  scan: [[['digital-scan-subtle', 0]], [['digital-scan-subtle', 0]]], shatter: [[['foley-glass-slide', 0], ['foley-glass-touch', .75]], [['foley-glass-touch', .1], ['~', .7]]], split: [[['~', .25], ['impact-light-firm', .6]]], slash: [[['swish-medium', .45]], [['swish-soft', .6]]],
  glitch: [[['digital-glitch-subtle', 0]], [['digital-glitch-subtle', .1]]], rgb: [[['digital-glitch-subtle', 0]], [['digital-glitch-subtle', .1]]], snow: [[['digital-static', 0]], [['digital-signal-drop', 0]]], signal: [[['digital-interference', 0]], [['digital-signal-drop', 0]]], mosaic: [[['digital-scramble', 0]], [['digital-blip-subtle', .2]]], crt: [[['digital-power-up', 0]], [['digital-power-down', 0]]],
  dissolve: [[['appear-materialise', .5]], [['appear-dissolve', .1]]], flash: [[['mechanical-shutter-light', .05]], [['mechanical-shutter-light', .1]]], none: [[], []],
};
// 有自己個性的風格：[進場, 每個重點, 退場]，空的就照轉場配
const LOOK_AUTO = {
  quiet: [[], 'pop-small-in'],
  stick: [[['pop-medium-in', .3]], 'pop-small-in', [['pop-medium-out', .3]]],
  doc: [, 'click-hover-soft'], stone: [[['impact-heavy-soft', .4]], 'foley-wood-touch'], occult: [, 'foley-wood-touch'], item: [, 'mechanical-latch-light'], ink: [, 'foley-paper-touch'], grace: [[['boom-hit-soft', .3], ['shimmer-medium-soft', .6]], 'tone-ding-low'], souls: [[['boom-drop-soft', .3]], 'tone-ding-low'],
  joker: [[['foley-card-slide', .1], ['foley-card-touch', .7]], 'foley-card-touch', [['foley-card-slide', .2]]], under: [[['digital-blip-clear', .1]], 'digital-blip-subtle', [['digital-blip-subtle', .3]]], cabin: [[['foley-paper-slide', .1], ['foley-wood-touch', .7]], 'foley-paper-touch', [['foley-paper-slide', .2]]], phantom: [, 'click-snap-soft'], punk: [, 'foley-paper-touch'], cyber: [, 'digital-blip-subtle'],
  brutal: [[['pop-large-in', .25]], 'pop-small-in'], chrome: [[['~', .25], ['shimmer-short-bright', .5]], 'click-tap-soft'], neon: [[['digital-power-up', 0]], 'click-toggle-on-soft', [['digital-power-down', 0]]], comic: [[['impact-light-hard', .3]], 'pop-small-in'], arena: [, 'tone-step-#'], hud: [, 'digital-blip-subtle'], chat: [[['notification-message-in-soft', .2]], 'notification-message-in-soft', [['notification-message-out-soft', .2]]],
  receipt: [[['foley-paper-slide', .1]], 'data-tick'], sumi: [[['writing-marker-draw', 0]], 'writing-marker-tick'], tarot: [[['appear-flip-quick', .5]], 'foley-card-touch'], wanted: [[['foley-paper-slide', .1], ['impact-light-firm', .7]], 'foley-paper-touch'], news: [[['props-page-turn', .3]], 'foley-paper-touch'], vhs: [, 'mechanical-switch-light'], pixel: [, 'digital-blip-clear'],
  blueprint: [[['writing-pencil-draw', 0]], 'writing-pencil-tick'], tape: [[['props-tape', .1]], 'foley-paper-touch'], cat: [, 'pop-small-in'], glass: [, 'pop-small-in'], swiss: [, 'click-tap-medium'],
};
function autoSound(A, side) { // 自動配音會用到的音：進退場回傳 [[代號, 幾成]…]，重點回傳代號
  const l = LOOK_AUTO[A.look] || [], fit = v => v.map(([n, f]) => [n === '~' ? WIND(A.speed) : n, f]);
  if (side === 'item' && A.beats?.length) return A.beats[0][1]; if (side === 'item') return l[1] || 'pop-small-in';
  if (side === 'in') return fit(A.autoIn && l[0] || AUTO[A.in]?.[0] || wind); return fit(A.autoOut && l[2] || AUTO[A.out]?.[1] || (A.out === 'none' ? [] : windOut));
}
const lufsish = b => { // 自己的音檔先量最大聲的 0.15 秒，拉到跟內建音效差不多大
  const n = b.sampleRate * .15 | 0, L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L; let best = 0, peak = 0;
  for (let i = 0; i < L.length; i += n >> 1) { let e = 0; const m = Math.min(L.length, i + n); for (let j = i; j < m; j++) { e += L[j] * L[j] + R[j] * R[j]; const p = Math.max(Math.abs(L[j]), Math.abs(R[j])); if (p > peak) peak = p; } best = Math.max(best, Math.sqrt(e / 2 / n)); }
  return { gain: best ? Math.min(.11 / best, .9 / peak, 6) : 1, peak };
};
const lead = (b, peak) => { const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L; let i = 0; while (i < L.length && Math.abs(L[i]) < peak * .02 && Math.abs(R[i]) < peak * .02) i++; return Math.max(0, i / b.sampleRate - .005); }; // 開頭的空白
const myInfo = new WeakMap(), mine = b => { if (!myInfo.has(b)) { const m = lufsish(b); myInfo.set(b, { gain: m.gain, lead: lead(b, m.peak) }); } return myInfo.get(b); };

// pick(side) → 'none'｜''（自動）｜'lib:代號'｜'my:檔名'；load(id) → AudioBuffer。回傳 48k 立體聲，長度等於字卡
async function renderSfx(A, { pick, load, volume = 1 }) {
  const s = A.speed, end = A.dur - s, plan = [], add = (id, t, len) => plan.push({ id, t, len });
  for (const [side, t0] of [['in', 0], ['out', end]]) {
    const v = pick(side); if (v === 'none') continue;
    if (v) add(v, t0 + (v.startsWith('my:') || SOUNDS[v.slice(4)][4] ? 0 : s * (side === 'in' ? .25 : .5)), 0); else for (const [n, f] of autoSound(A, side)) add('lib:' + n, t0 + s * f, s * (1 - f) + .25);
  }
  const vi = pick('item'); if (vi !== 'none' && A.beats) A.beats.forEach(([t, n, l]) => { if (A.t0 + t < end + s * .5) add(vi || 'lib:' + n, A.t0 + t, l); }); else if (vi !== 'none') A.items.forEach((_, i) => { const t = A.itemAt(i) + .06; if (t < end) add((vi || 'lib:' + autoSound(A, 'item')).replace('#', i % 5 + 1), t, 0); });
  const len = Math.ceil(A.dur * SR), x = new OfflineAudioContext(2, len, SR);
  for (const q of plan) {
    const b = await load(q.id), my = q.id.startsWith('my:'), d = my ? null : SOUNDS[q.id.slice(4)], at = my ? 0 : d[2], skip = my ? mine(b).lead : 0;
    const n = x.createBufferSource(), g = x.createGain(), t = q.t - at, off = skip + Math.max(0, -t), t1 = Math.max(0, t); if (off >= b.duration) continue;
    n.buffer = b; g.gain.value = volume * (my ? mine(b).gain : 1); n.connect(g).connect(x.destination); n.start(t1, off);
    if (d?.[4] && q.len) { const z = q.t + q.len; g.gain.setValueAtTime(g.gain.value, z); g.gain.linearRampToValueAtTime(0, z + .12); n.stop(z + .13); } // 跟著動作跑的聲音，動作停了就收掉
  }
  const b = await x.startRendering(); let peak = 0; for (let ch = 0; ch < 2; ch++) for (const v of b.getChannelData(ch)) if (Math.abs(v) > peak) peak = Math.abs(v);
  const g = peak > .89 ? .89 / peak : 1, fade = Math.min(SR * .12 | 0, len); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] *= g * Math.min(1, (len - i) / fade); }
  return b;
}
function wavBytes(b, samples) { // 補齊或截到指定長度的 16-bit WAV
  const n = samples, v = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))), L = b.getChannelData(0), R = b.getChannelData(1);
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
  const q = s => Math.round(Math.max(-1, Math.min(1, s || 0)) * 32767); for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, q(L[i]), true); v.setInt16(46 + i * 4, q(R[i]), true); }
  return v.buffer;
}
