const $ = i => document.getElementById(i), right = $('right');
const FIELDS = ['look', 'side', 'dur', 'fps', 'popfont', 'moveIn', 'moveOut', 'speed', 'blur', 'format', 'hold', 'gain']; // 跟著專案存
const TAG_OF = Object.fromEntries(Object.entries(TAGS).map(([a, b]) => [b, a]));
let cards = [], sel = 0, selIm = null, customBg = '', viewBg = '', bgImg, bgUrl, headImg, run = 0, timer, saver, target, busy = false, stop = false, playing = 0, loaded = false, seq = 0;
let fav = { looks: [], moves: [], cards: [], sounds: [] }, slots = { in: '', item: '', out: '' }, made = {}, nextNo = 1, srt = { name: '', cues: [], cand: [] }; // 我的最愛（所有專案共用）；整支影片的音效、上次輸出紀錄（跟著專案）

function tell(s, bad) { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; }
async function api(name, q = {}, body = '') {
  let r;
  try { r = await fetch('/api/' + name + '?' + new URLSearchParams(q), { method: 'POST', headers: { 'X-Token': TOKEN }, body }); }
  catch { throw new Error('連不到綜藝工坊，請關掉視窗重新開啟。'); }
  const d = await r.json(); if (!r.ok) throw new Error(d.error); return d;
}
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { tell(e.message, true); } };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('這個檔案讀不到圖片，換 PNG 或 JPG 試試。')); i.src = src; });
const project = () => $('project').value.trim() || '未命名';
const cache = new Map();
async function img(src) { if (!cache.has(src)) cache.set(src, await loadImg(src)); return cache.get(src); }
async function shrink(file, w, h, cover) { // 縮到需要的大小再存進專案
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url), k = cover ? Math.max(w / im.width, h / im.height) : Math.min(1, w / im.width, h / im.height);
    const v = newCanvas(cover ? w : Math.max(1, im.width * k | 0), cover ? h : Math.max(1, im.height * k | 0));
    v.getContext('2d').drawImage(im, (v.width - im.width * k) / 2, (v.height - im.height * k) / 2, im.width * k, im.height * k);
    return cover ? v.toDataURL('image/jpeg', .9) : v.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

// ── 字卡資料：每張 { id, style, look, text, icons, images } ──
const newCard = (style, text, o = {}) => ({ id: ++seq, style, look: '', moveIn: '', moveOut: '', sndIn: '', sndItem: '', sndOut: '', z2: 1, va: 0, vs: 0, side: '', t: null, no: 0, noT: '', len: 0, nm: '', meme: null, box: null, opt: '', chk: false, text, icons: [], images: [], ...o, ...(style === 'subs' && fav.channel && /^頻道名稱(\n|$)/.test(text) ? { text: text.replace('頻道名稱', fav.channel.name), icons: [...fav.channel.icons] } : {}) }); // 訂閱卡記得上次填的頻道名稱和頭像
const clean = t => t.replace(/\n[ \t　]*\n\s*/g, '\n\n').trim(); // 空好幾行也只算一次
const parsed = k => ({ ...readCard(clean(k.text) || (k.style === 'image' ? '圖片' : ' ')), style: k.style, look: k.look, im: k.images.map(m => ({ x: m.x, y: m.y, w: m.w, r: m.r || 1 })), z2: k.z2, va: k.va, vs: k.vs, box: k.box, opt: k.opt });
const isFun = k => k.style === 'stick' || k.style === 'meme';
const titleOf = k => (isFun(k) && k.nm ? k.nm + (clean(k.text) ? ' ' : '') : '') + plain(clean(k.text).split('\n')[0] || '') || NAMES[k.style];
const toText = () => cards.map(k => { const [t, ...l] = (isFun(k) ? k.nm + '\n' + clean(k.text) : clean(k.text)).split('\n'); return `[${TAG_OF[k.style]}${k.t == null ? '' : ' ' + clock(k.t)}] ${t}` + (l.length ? (isList(k.style) ? '\n\n' : '\n') + l.join('\n').trim() : ''); }).join('\n\n');
const fromCand = c => { const [n, ...l] = c.text.split('\n'), o = { t: c.t ?? null, len: c.len || 0, chk: !!c.chk }; return isFun(c) ? newCard(c.style, l.join('\n'), { ...o, nm: n.trim() }) : newCard(c.style, c.text, o); };
const fromText = t => parseCards(t, 'panel').map(fromCand);
const REV = 2, upText = (style, text) => isList(style) ? eachLine(style, text) : text; // v0.5 以前一行就是一個重點，補上空行
const canIcon = k => ['panel', 'wide', 'subs', 'notice'].includes(k.style);

async function options(k) {
  const src = customBg || BG; if (src !== bgUrl) { bgImg = await loadImg(src); bgUrl = src; } headImg = headImg || await loadImg(HEAD);
  return { bg: bgImg, head: headImg, look: $('look').value, popFont: $('popfont').value.trim().replace(/["\\]/g, ''), side: k.side || $('side').value, sweep: $('sweep').checked, flicker: $('flicker').checked, hold: $('hold').value, pulse: $('pulse').checked,
    dur: k.len ? Math.max(.8, Math.min(60, k.len)) : Math.max(2, Math.min(20, +$('dur').value || 5)), moveIn: k.moveIn || $('moveIn').value, moveOut: k.moveOut || $('moveOut').value, speed: +$('speed').value, blur: +$('blur').value,
    icons: canIcon(k) ? await Promise.all(k.icons.map(img)) : [], images: await Promise.all(k.images.map(async m => ({ ...m, img: await img(m.src) }))) };
}

// ── 預覽 ──
function figure(k) {
  const f = document.createElement('figure'); f.dataset.id = k.id;
  f.innerHTML = '<div class="view"><canvas></canvas></div><figcaption><span></span><button class="pv">播放</button><button class="ad">放圖片</button><button class="ic">重點圖示</button><button class="zm">放大</button><button class="fv" aria-pressed="false">收藏</button><button class="sv">存 PNG</button><button class="mv">存影片</button><button class="rm">刪除</button><div class="imbar" hidden></div></figcaption>'; if (!isFun(k)) f.querySelector('.pv').before(kindPick(k.style, to => { const c = cards.find(x => x.id === k.id); c.text = recast(clean(c.text), c.style, to); c.style = to; c.box = null; select(cards.indexOf(c), true); changed(); }));
  const card = () => cards.find(c => c.id === k.id), on = (c, fn) => f.querySelector(c).onclick = guard(fn);
  f.addEventListener('pointerdown', () => select(cards.indexOf(card())), true);
  on('.pv', () => play(card())); on('.sv', () => batch([card()], 'png')); on('.mv', () => batch([card()], 'video'));
  on('.rm', () => dropCard(cards.indexOf(card())));
  on('.ad', () => { target = { card: card() }; $('pick').click(); });
  on('.ic', () => { const c = card(); if (c.icons.length) { c.icons = []; changed(); } else { target = { card: c, icon: true }; $('pick').click(); } });
  on('.fv', async () => {
    const c = card(), same = fav.cards.findIndex(x => x.text === c.text && x.style === c.style && x.look === (c.look || $('look').value));
    if (same >= 0) { fav.cards.splice(same, 1); tell('已從「我的字卡」移除。'); }
    else { fav.cards.unshift({ style: c.style, text: c.text, look: c.look || $('look').value, moveIn: c.moveIn || $('moveIn').value, moveOut: c.moveOut || $('moveOut').value, sndIn: c.sndIn, sndItem: c.sndItem, sndOut: c.sndOut, z2: c.z2, va: c.va, vs: c.vs, side: c.side, len: c.len, nm: c.nm, box: c.box && { ...c.box }, opt: c.opt, meme: c.meme && { ...c.meme }, icons: c.icons, images: c.images.map(m => ({ ...m })) }); tell('已收藏「' + titleOf(c) + '」，在右下角「我的字卡」就能拿來用。'); }
    favMarks(); await saveFav();
  });
  on('.zm', () => { const b = f.classList.toggle('big'); f.querySelector('.zm').textContent = b ? '縮小' : '放大'; f.scrollIntoView({ block: 'nearest' }); });
  f.querySelector('.view').addEventListener('pointerdown', e => { if (!e.target.closest('.im') && selIm) { selIm = null; overlay(card()); } });
  f.ondragover = e => { e.preventDefault(); f.classList.add('drop'); }; f.ondragleave = () => f.classList.remove('drop');
  f.ondrop = e => { e.preventDefault(); f.classList.remove('drop'); const b = f.querySelector('.view').getBoundingClientRect(); addImages(card(), e.dataTransfer.files, [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]); };
  return f;
}
const figOf = k => right.querySelector(`[data-id="${k.id}"]`);
async function render() {
  const me = ++run; playing++; hush();
  for (const f of [...right.children]) if (!cards.some(k => k.id == f.dataset.id)) f.remove();
  cards.forEach((k, i) => { const f = figOf(k) || figure(k); if (right.children[i] !== f) right.insertBefore(f, right.children[i] || null); });
  mark();
  for (const k of [cards[sel], ...cards.filter((_, i) => i !== sel)].filter(Boolean)) { // 先畫正在編輯的；沒變的不重畫，字卡很多也不會卡
    const f = figOf(k), full = newCanvas(1, 1), cv = newCanvas(960, 540); if (!f) continue; const s = JSON.stringify([parsed(k), k.side || $('side').value, k.look || $('look').value, $('popfont').value, customBg.length, k.icons.map(x => x.length + x.slice(-24)), k.images.map(m => m.src.length)]);
    if (f.sig === s && !f.classList.contains('playing')) continue;
    await drawCard(full, parsed(k), { ...await options(k), images: [] }); if (me !== run) return; f.sig = s; const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(full, 0, 0, 960, 540); // 圖片用可拖的圖層顯示
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', titleOf(k)); f.classList.remove('playing');
    f.querySelector('canvas').replaceWith(cv);
    const b = f.querySelector('.ic'); b.hidden = !canIcon(k); b.textContent = isMotion(k.style) ? k.icons.length ? '移除頭像' : '放頭像' : k.icons.length ? '移除重點圖示' : '重點圖示'; overlay(k);
  }
  label(); favMarks();
}
const label = () => cards.forEach((k, i) => { const kp = figOf(k)?.querySelector('.kindpick'); if (kp) { kp.hidden = !PLAIN.includes(k.style); kp.value = k.style; } const e = figOf(k)?.querySelector('span'); if (e) e.textContent = `${i + 1}　${NAMES[k.style]}　${titleOf(k)}${k.t == null ? '' : '　' + clock(k.t)}${k.no && k.noT === titleOf(k) ? '　已輸出 ' + String(k.no).padStart(3, '0') : ''}${k.chk ? '　⚠ 數值字幕裡沒聽到，請核對' : ''}`; });
const favMarks = () => cards.forEach(c => { const b = figOf(c)?.querySelector('.fv'); if (b) { const on = fav.cards.some(x => x.text === c.text && x.style === c.style && x.look === (c.look || $('look').value)); b.setAttribute('aria-pressed', on); b.textContent = on ? '已收藏' : '收藏'; } });
const saveFav = () => api('fav-save', {}, JSON.stringify(fav));
const mark = () => { for (const f of right.children) f.classList.toggle('on', !!cards[sel] && f.dataset.id == cards[sel].id); };
const queueSave = () => { if (loaded) { clearTimeout(saver); saver = setTimeout(guard(save), 900); } };
function changed() { clearTimeout(timer); timer = setTimeout(guard(render), 180); queueSave(); }

// ── 可拖曳的圖片 ──
function overlay(k) {
  const f = figOf(k); if (!f) return; const v = f.querySelector('.view'); v.querySelectorAll('.im,.hit').forEach(x => x.remove()); if (isMotion(k.style)) hitBox(k, v);
  for (const m of k.images) {
    const d = document.createElement('div'), im = new Image(); im.src = m.src; im.alt = ''; d.className = 'im' + (m === selIm ? ' sel' : ''); d.tabIndex = 0; d.append(im, document.createElement('b'));
    const put = () => { d.style.left = m.x / W * 100 + '%'; d.style.top = m.y / H * 100 + '%'; d.style.width = m.w / W * 100 + '%'; }; put();
    d.onpointerdown = e => {
      e.preventDefault(); d.setPointerCapture(e.pointerId); selIm = m; v.querySelectorAll('.im').forEach(x => x.classList.toggle('sel', x === d)); d.focus({ preventScroll: true }); imbar(k);
      const s = W / v.getBoundingClientRect().width, x0 = e.clientX, y0 = e.clientY, o = { ...m }, size = e.target.tagName === 'B', trip = size ? null : crossDrag(k, m, d, v, e);
      d.onpointermove = q => { const dx = (q.clientX - x0) * s, dy = (q.clientY - y0) * s; if (size) m.w = Math.max(30, Math.round(o.w + dx)); else { m.x = Math.round(o.x + dx); m.y = Math.round(o.y + dy); trip.move(q); } put(); };
      d.onpointerup = d.onpointercancel = q => { d.onpointermove = null; const to = trip?.end(q); if (to === 'back' || to?.card) { m.x = o.x; m.y = o.y; put(); } if (to?.card) return moveIm(k, m, to.card, to.at, q.ctrlKey); queueSave(); if (isFun(k) && k.text.trim()) changed(); };
    };
    d.onkeydown = e => {
      const n = e.shiftKey ? 40 : 5, a = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
      if (a) { e.preventDefault(); m.x += a[0]; m.y += a[1]; put(); queueSave(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeIm(k, m); }
    };
    v.append(d);
  }
  imbar(k);
}
// 把圖片拖到別張字卡：離開自己的預覽就跟著滑鼠走，靠近上下緣會自動捲動
function crossDrag(k, m, d, v, e) {
  const b = d.getBoundingClientRect(), gx = e.clientX - b.left, gy = e.clientY - b.top; let ghost = null, over = null, last = e, spin = 0; const inside = q => { const c = v.getBoundingClientRect(); return q.clientX >= c.left && q.clientX <= c.right && q.clientY >= c.top && q.clientY <= c.bottom; };
  const look = q => { const f = document.elementsFromPoint(q.clientX, q.clientY).find(x => x.classList?.contains('view'))?.parentElement, n = f && f !== figOf(k) ? f : null; if (n !== over) { over?.classList.remove('drop'); n?.classList.add('drop'); over = n; } };
  const roll = () => { spin = 0; if (!ghost) return; const c = right.getBoundingClientRect(), up = c.top + 70 - last.clientY, dn = last.clientY - c.bottom + 70, go = up > 0 ? -up : dn > 0 ? dn : 0; if (go) { right.scrollTop += Math.max(-26, Math.min(26, go * .35)); look(last); } spin = requestAnimationFrame(roll); };
  return {
    move(q) { last = q; if (inside(q) && !over) { ghost?.remove(); ghost = null; d.style.visibility = ''; return look(q); } if (!ghost) { ghost = d.firstChild.cloneNode(); ghost.className = 'ghost'; ghost.style.width = b.width + 'px'; document.body.append(ghost); d.style.visibility = 'hidden'; if (!spin) roll(); } ghost.style.left = q.clientX - gx + 'px'; ghost.style.top = q.clientY - gy + 'px'; look(q); },
    end(q) { cancelAnimationFrame(spin); const f = over, had = ghost; ghost?.remove(); ghost = null; d.style.visibility = ''; f?.classList.remove('drop'); if (q.type === 'pointercancel') return 'back'; if (!f) return had ? 'back' : null; const c = f.querySelector('.view').getBoundingClientRect(), z = W / c.width; return { card: cards.find(x => x.id == f.dataset.id), at: [(q.clientX - gx - c.left) * z, (q.clientY - gy - c.top) * z] }; },
  };
}
async function wordArt(m) { // 貼圖下面的字畫進圖裡，貼圖搬到哪字就跟到哪；原圖留在 m.raw，隨時能改字
  const raw = m.raw || m.src, w0 = m.w / (m.wide || 1), cx = m.x + m.w / 2, im = await img(raw), t = (m.cap || '').trim(); if (!t) { if (m.raw) { m.src = raw; m.w = Math.round(w0); m.x = Math.round(cx - w0 / 2); m.r = im.height / im.width; delete m.raw; delete m.wide; } return; }
  const size = im.width * (m.cs || .2), f = F.round(size), v = newCanvas(8, 8); let c = v.getContext('2d'); await document.fonts.load(f, t); const tw = widthOf(c, t, f) + size * .5, cw = Math.ceil(Math.max(im.width, tw)); v.width = cw; v.height = Math.ceil(im.height + size * 1.32); c = v.getContext('2d'); c.drawImage(im, (cw - im.width) / 2, 0);
  put(c, t, cw / 2, im.height + size * .62, F.round, '#ffffff', { size, align: 'center', stroke: .26, strokeColor: '#111', fat: .03, paper: false }); m.raw = raw; m.src = v.toDataURL('image/webp', .92); m.wide = cw / im.width; m.w = Math.round(w0 * m.wide); m.x = Math.round(cx - m.w / 2); m.r = v.height / cw; await img(m.src);
}
const moveIm = guard(async (k, m, to, at, copy) => { // at：放下的位置；沒給就挑一個不擋字的地方
  if (m.meme || to.style === 'meme') throw new Error('迷因影片要自己一張，不能跟其他字卡合併。貼圖和圖片可以。');
  const old = { cards: [...cards], text: k.text, from: [...k.images], to: [...to.images], sel }, n = { ...m, at: 0 }, words = isFun(k) && k.images.length === 1 ? clean(k.text).split('\n').map(s => plain(rich(chars(s)))).join(' ').trim() : ''; let [x, y] = at || [0, 0];
  if (words && !n.cap) { n.cap = words; n.cs = 104 * (k.z2 || 1) / m.w; const w = n.w, x0 = n.x; await wordArt(n); x += n.x - x0; }
  if (!at) { const z = Math.min(1, 460 / n.w, 460 / (n.w * n.r)); n.w = Math.round(n.w * z); const [cx, cy] = { panel: (to.side || $('side').value) === 'left' ? [1300, 540] : [620, 540], bar: [1500, 620], wide: [1660, 250], pop: [1600, 260] }[to.style] || [960, 540]; x = cx - n.w / 2; y = cy - n.w * n.r / 2; }
  n.x = Math.round(Math.max(60 - n.w, Math.min(W - 60, x))); n.y = Math.round(Math.max(60 - n.w * n.r, Math.min(H - 60, y))); to.images = [...to.images, n];
  if (!copy) { k.images = k.images.filter(q => q !== m); if (isFun(k) && !k.images.length) cards = cards.filter(q => q !== k); }
  selIm = n; select(cards.indexOf(to), true); await render(); for (const q of [k, to]) if (cards.includes(q)) overlay(q); figOf(to)?.scrollIntoView({ block: 'nearest' }); queueSave(); tell(`${copy ? '複製' : '移'}到第 ${cards.indexOf(to) + 1} 張了。`);
  const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = guard(async () => { cards = old.cards; k.text = old.text; k.images = old.from; to.images = old.to; selIm = null; select(old.sel, true); await render(); overlay(k); overlay(to); queueSave(); tell(''); }); $('msg').append(' ', b);
});
function hitBox(k, v) { // 動態元件整塊可以拖；聚光燈還能改大小
  const d = document.createElement('div'), sp = k.style === 'spot', r = () => planOf(parsed(k), { look: k.look || $('look').value }).rect, show = q => { d.style.left = q[0] / W * 100 + '%'; d.style.top = q[1] / H * 100 + '%'; d.style.width = q[2] / W * 100 + '%'; d.style.height = q[3] / H * 100 + '%'; }; let now = r(); d.className = 'hit' + (sp ? ' spot' : ''); d.tabIndex = 0; d.setAttribute('aria-label', '拖曳移動位置，也可以用方向鍵'); if (sp) d.append(document.createElement('b')); show(now);
  const keep = () => { const [x, y, w, h] = now; k.box = sp ? { x: x / W, y: y / H, w: w / W, h: h / H } : { x: (x + w / 2) / W, y: (y + h / 2) / H }; changed(); }, fit = q => { q[2] = Math.max(60, Math.min(W, q[2])); q[3] = Math.max(60, Math.min(H, q[3])); q[0] = Math.max(0, Math.min(W - q[2], q[0])); q[1] = Math.max(0, Math.min(H - q[3], q[1])); return q; };
  d.onpointerdown = e => { e.preventDefault(); d.setPointerCapture(e.pointerId); d.focus({ preventScroll: true }); const s = W / v.getBoundingClientRect().width, x0 = e.clientX, y0 = e.clientY, o = [...now], size = e.target.tagName === 'B'; let moved = false;
    d.onpointermove = q => { const dx = (q.clientX - x0) * s, dy = (q.clientY - y0) * s; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; now = fit(size ? [o[0], o[1], o[2] + dx, o[3] + dy] : [o[0] + dx, o[1] + dy, o[2], o[3]]); show(now); d.classList.add('go'); }; d.onpointerup = d.onpointercancel = () => { d.onpointermove = null; d.classList.remove('go'); if (moved) keep(); }; };
  d.onkeydown = e => { const n = e.shiftKey ? 40 : 8, a = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key]; if (a) { e.preventDefault(); now = fit([now[0] + a[0], now[1] + a[1], now[2], now[3]]); show(now); keep(); } }; v.append(d);
}
function removeIm(k, m) { k.images = k.images.filter(x => x !== m); selIm = null; overlay(k); queueSave(); }
function imbar(k) {
  const b = figOf(k)?.querySelector('.imbar'), m = selIm; if (!b) return; b.hidden = !k.images.includes(m); if (b.hidden) return b.replaceChildren();
  const s = document.createElement('select'); s.setAttribute('aria-label', '圖片什麼時候出現'); s.add(new Option('和字卡一起出現', 0)); if (canIcon(k)) parsed(k).items.forEach((it, i) => s.add(new Option(`第 ${i + 1} 點時出現`, i + 1))); s.value = m.at || 0; s.onchange = () => { m.at = +s.value; queueSave(); };
  const btn = (t, fn) => { const x = document.createElement('button'); x.textContent = t; x.onclick = fn; return x; }, h = () => m.w * (cache.get(m.src)?.height / cache.get(m.src)?.width || 1);
  const mo = document.createElement('select'); mo.setAttribute('aria-label', '圖片的動態'); for (const [v, n] of Object.entries(MOTION)) mo.add(new Option(v ? n : '停留時不動', v)); mo.value = m.mo || ''; mo.onchange = () => { m.mo = mo.value; queueSave(); };
  const go = document.createElement('select'); go.ariaLabel = '把這張圖放到別張字卡'; go.add(new Option('放到別張…', '')); cards.forEach((c, i) => { if (c !== k && c.style !== 'meme') go.add(new Option(`第 ${i + 1} 張　${titleOf(c)}`.slice(0, 26), c.id)); }); go.onchange = () => { const to = cards.find(c => c.id == go.value); if (to) moveIm(k, m, to); };
  const say = document.createElement('input'); say.placeholder = '貼圖下面的字'; say.ariaLabel = '貼圖下面的字'; say.value = m.cap || ''; say.onchange = guard(async () => { m.cap = say.value; await wordArt(m); overlay(k); queueSave(); });
  b.replaceChildren('圖片：', s, ...(m.meme ? [] : [mo, go, ...(isFun(k) ? [] : [say])]), btn('置中', () => { m.x = Math.round((W - m.w) / 2); m.y = Math.round((H - h()) / 2); overlay(k); queueSave(); }), btn('移到最上層', () => { k.images = [...k.images.filter(x => x !== m), m]; overlay(k); queueSave(); }), btn('刪除圖片', () => removeIm(k, m)));
}
const addImages = guard(async (k, files, at) => {
  const list = [...files].filter(f => f.type.startsWith('image/')); if (!list.length) throw new Error('這個檔案讀不到圖片，換 PNG 或 JPG 試試。');
  for (const f of list) {
    const src = await shrink(f, 1600, 1600), im = await img(src), w = Math.min(760, Math.max(260, im.width), 760 * im.width / im.height), h = w * im.height / im.width;
    const [cx, cy] = at || [k.style === 'panel' ? ((k.side || $('side').value) === 'left' ? 1300 : 620) : 960, 540];
    selIm = { src, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), r: im.height / im.width, at: 0 }; k.images.push(selIm);
  }
  overlay(k); queueSave(); tell('圖片放好了。直接拖曳移動，拉右下角改大小，方向鍵微調。');
});
$('pick').onchange = guard(async e => {
  const l = [...e.target.files], t = target; e.target.value = ''; if (!l.length || !t) return;
  if (!t.icon) return addImages(t.card, l);
  t.card.icons = await Promise.all(l.map(f => shrink(f, 512, 512))); changed();
});
document.addEventListener('paste', e => { const l = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (l.length && cards[sel]) { e.preventDefault(); addImages(cards[sel], l); } });

// ── 左邊只編輯選到的那張 ──
const TIPS = { panel: '第一行是標題。重點寫成「重點：說明」。按一次 Enter 是換行，按兩次（空一行）才是下一個重點。', wide: '第一行是標題。重點寫成「重點：說明」。按一次 Enter 是換行，按兩次（空一行）才是下一個重點。', pop: '第一行是大字，第二行可以不寫。', bar: '第一行是標題，第二行可以不寫。', image: '這張只會出現圖片，文字只用來當檔名。按預覽下面的「放圖片」。', stick: '這裡寫的字會跟貼圖一起出現，可以留空。把貼圖拖到別張字卡上就會合在一起（按住 Ctrl 是複製一份）。', meme: '這裡寫的字會出現在迷因下面，可以留空。圖片直接拖曳移動、拉右下角改大小。' };
function select(i, force) {
  i = Math.max(0, Math.min(cards.length - 1, i)); if (i === sel && !force) return; if (selIm && !cards[i]?.images.includes(selIm)) { const old = cards.find(k => k.images.includes(selIm)); selIm = null; if (old) overlay(old); }
  sel = i; const k = cards[i]; ['kind', 'cardLen', 'cardT', 'cardLook', 'cardIn', 'cardOut', 'z2', 'z2All', 'markOne', 'text', 'mvUp', 'mvDown', 'dup', 'del'].forEach(x => $(x).disabled = !k); mark();
  $('edTitle').textContent = k ? `編輯第 ${i + 1} 張` : '還沒有字卡'; $('text').value = k ? k.text : ''; if (k) { $('kind').value = k.style; $('cardLook').value = k.look; $('cardIn').value = k.moveIn; $('cardOut').value = k.moveOut; heartLook(); } $('tip').textContent = k ? TIPS[k.style] || MOTION_TIP[k.style] : '按右下角新增一張。'; paint(); showSnd(); showZ2();
}
const marking = one => () => { // 一鍵畫重點，可以復原
  const l = (one ? [cards[sel]] : cards).filter(k => k && k.style !== 'image' && !isFun(k) && !isMotion(k.style)), old = l.map(k => k.text); let n = 0; l.forEach(k => { const t = autoMark(k.style, clean(k.text)); if (t !== clean(k.text)) { k.text = t; n++; } });
  if (!n) return tell(one ? '這張沒有找到要畫的重點，或每一行都已經有樣式了。' : '沒有找到要畫的重點，或都已經有樣式了。'); select(sel, true); changed(); tell(one ? '重點畫好了。' : `畫好 ${n} 張。`);
  const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = () => { l.forEach((k, i) => k.text = old[i]); select(sel, true); changed(); tell(''); }; $('msg').append(' ', b);
};
$('markOne').onclick = marking(true); $('markAll').onclick = marking(false);
const inkCards = () => cards.filter(k => (k.look || $('look').value) === 'ink' && k.style !== 'image' && !isFun(k) && !isMotion(k.style)), shake = k => { let n; do n = 1 + Math.floor(Math.random() * 99); while (n === k.vs); k.vs = n; };
INK_VARS.forEach((n, i) => $('va').add(new Option(n, i)));
$('va').onchange = () => { cards[sel].va = +$('va').value; changed(); }; $('cardSide').onchange = () => { cards[sel].side = $('cardSide').value; changed(); };
$('vsNext').onclick = () => { shake(cards[sel]); changed(); };
async function showVars() { // 每個版本三種花瓣擺法
  const k = cards[sel], me = ++pickRun, o = await options(k), g = $('varGrid'), v = newCanvas(W, H); g.replaceChildren(); if (!$('vars').open) $('vars').showModal();
  for (const [i, n] of INK_VARS.entries()) { const h = document.createElement('h3'); h.textContent = n; g.append(h);
    for (const vs of [...new Set([k.va === i ? k.vs : 0, 0, 1 + Math.floor(Math.random() * 49), 50 + Math.floor(Math.random() * 49)])].slice(0, 3)) {
      const q = tile(g, null, '', vs ? '花瓣擺法 ' + vs : '原本的擺法', k.va === i && k.vs === vs); q.b.onclick = () => { const l = document.querySelector('[name=varTo]:checked').value === 'all' ? inkCards() : [k]; l.forEach(x => { x.va = i; x.vs = vs; }); $('vars').close(); showZ2(); changed(); };
      await drawCard(v, { ...parsed(k), look: 'ink', va: i, vs }, { ...o, images: [] }); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
    } }
}
$('varOpen').onclick = guard(showVars); $('varClose').onclick = () => $('vars').close(); $('vars').onclose = () => pickRun++;
$('varMix').onclick = () => { inkCards().forEach((k, i) => { k.va = i % INK_VARS.length; shake(k); }); $('vars').close(); showZ2(); changed(); tell('油墨遠征的字卡已經輪流分配不同版本。'); };
$('varShake').onclick = () => { inkCards().forEach(shake); $('vars').close(); changed(); };
const POSES = { pop: '彈出來', cut: '直接出現', fade: '淡入淡出', up: '從下面滑', side: '從旁邊滑' };
for (const i of ['mIn', 'mOut']) for (const [v, n] of Object.entries(POSES)) $(i).add(new Option(n, v));
function showMeme() { const k = cards[sel], m = k?.meme; $('lenBox').hidden = !k; $('memeBox').hidden = !m; $('cardLen').value = k?.len || ''; $('cardT').value = k?.t == null ? '' : clock(k.t); $('cardLen').placeholder = `跟整支影片一樣（${$('dur').value}）`; if (!m) return; $('mT0').value = m.t0; $('mLoop').checked = m.loop; $('mIn').value = m.in; $('mOut').value = m.out; $('mVol').value = m.vol * 100; $('mVolN').textContent = $('mVol').value + '%'; $('mSim').value = m.sim * 100; $('mSimN').textContent = $('mSim').value; $('mSim').disabled = !m.key; }
$('cardT').onchange = guard(() => { // 手動排時間：1:23 或 83
  const v = $('cardT').value.trim().replace('：', ':'), k = cards[sel]; if (v && !/^(\d+:)?(\d{1,2}:)?\d+$/.test(v)) { showMeme(); throw new Error('時間寫成 1:23 這樣。'); } k.t = v ? v.split(':').reduce((a, b) => a * 60 + +b, 0) : null; showMeme(); label(); queueSave();
});
$('cardLen').onchange = () => { cards[sel].len = Math.max(0, Math.min(60, +$('cardLen').value || 0)); queueSave(); };
const setMeme = fn => guard(async () => { const m = cards[sel].meme; await fn(m); showMeme(); queueSave(); });
$('mT0').onchange = setMeme(m => { m.t0 = Math.max(0, Math.min(m.dur - .2, +$('mT0').value || 0)); }); $('mLoop').onchange = setMeme(m => { m.loop = $('mLoop').checked; }); $('mIn').onchange = setMeme(m => { m.in = $('mIn').value; }); $('mOut').onchange = setMeme(m => { m.out = $('mOut').value; }); $('mVol').oninput = setMeme(m => { m.vol = $('mVol').value / 100; });
$('mSim').onchange = setMeme(async m => { const k = cards[sel], d = await api('meme-info', { id: m.id, sim: $('mSim').value / 100 }); m.sim = d.sim; k.images[0].src = d.thumb; await img(d.thumb); overlay(k); });
const POS = [.02, .5, .98]; for (const y of POS) for (const x of POS) { const b = document.createElement('button'); b.ariaLabel = b.title = (y < .3 ? '上' : y > .7 ? '下' : '') + (x < .3 ? '左' : x > .7 ? '右' : '') || '正中間'; b.onclick = () => { cards[sel].box = { x, y }; changed(); }; $('posGrid').append(b); }
for (const [v, n] of Object.entries(SPOTS)) $('spotKind').add(new Option(n, v)); $('spotKind').onchange = () => { cards[sel].opt = $('spotKind').value; changed(); }; $('posReset').onclick = () => { cards[sel].box = null; changed(); };
function showZ2() { const k = cards[sel]; showMeme(); const mo = !!k && isMotion(k.style), sp = k?.style === 'spot'; $('posBox').hidden = !mo; $('posGrid').hidden = sp; $('spotRow').hidden = !sp; if (sp) $('spotKind').value = k.opt || 'light'; for (const b of [$('markOne'), $('markAll')]) b.parentElement.hidden = mo; $('sideBox').hidden = k?.style !== 'panel'; $('varBox').hidden = !inkCards().includes(k); if (k) { $('va').value = k.va; $('cardSide').value = k.side; } $('z2Box').hidden = !k || k.style === 'image'; if (!k) return; $('z2Name').textContent = sp ? '文字大小' : mo ? '整體大小' : isList(k.style) ? '重點文字大小' : isFun(k) ? '文字大小' : '第二行大小'; $('z2').value = Math.round(k.z2 * 100); $('z2Num').textContent = $('z2').value + '%'; }
$('z2').oninput = () => { if (cards[sel]) { cards[sel].z2 = +$('z2').value / 100; showZ2(); changed(); } };
$('z2Reset').onclick = () => { if (cards[sel]) { cards[sel].z2 = 1; showZ2(); changed(); } };
$('z2All').onclick = () => { const k = cards[sel]; if (!k) return; const l = cards.filter(x => x.style === k.style); l.forEach(x => x.z2 = k.z2); changed(); tell(`${l.length} 張「${NAMES[k.style]}」都改成 ${Math.round(k.z2 * 100)}%。`); };
function paint() { // 文字框後面那層：把樣式直接畫出來，標記符號變淡
  const h = $('hl'), t = $('text').value; h.replaceChildren(); let at = 0; const dimmed = s => { if (s) { const i = document.createElement('i'); i.textContent = s; h.append(i); } };
  t.split('\n').forEach((ln, n) => {
    if (n) { h.append('\n'); at++; } let p = 0;
    for (const k of chars(ln)) {
      if (k.i > p) dimmed(ln.slice(p, k.i)); const f = flagText(k.a), l = h.lastChild;
      if (l?.dataset?.f === f && k.i === p) l.textContent += k.ch; else { const s = document.createElement('span'); s.dataset.f = f; s.textContent = k.ch; if (k.a.color) s.style.color = COLORS[k.a.color] || k.a.color; else if (k.a.hot) s.style.color = '#f0d595'; if (k.a.bold) s.style.textShadow = '.6px 0 currentColor'; if (k.a.line) s.style.textDecoration = 'underline'; if (k.a.mark) { s.style.background = '#ffdf4a'; s.style.color = k.a.color ? s.style.color : '#171717'; } h.append(s); }
      p = k.i + k.ch.length;
    }
    dimmed(ln.slice(p)); at += ln.length;
  });
  h.append('\n'); h.scrollTop = $('text').scrollTop;
}
function format(f, v) { // 選一段字 → 套樣式；再按一次取消
  const T = $('text'), a = T.selectionStart, b = T.selectionEnd; if (a === b) { tell('先用滑鼠框起要改的字，再按樣式。'); return T.focus(); }
  const all = T.value, s = all.lastIndexOf('\n', a - 1) + 1, e = (all.indexOf('\n', b) + 1 || all.length + 1) - 1; let at = s; const lines = all.slice(s, e).split('\n').map(ln => { const cs = chars(ln).map(k => ({ ...k, a: { ...k.a }, on: at + k.i >= a && at + k.i < b && k.ch.trim() !== '' })); at += ln.length + 1; return cs; });
  const hit = lines.flat().filter(k => k.on); if (!hit.length) return T.focus();
  const same = hit.every(k => f === 'color' ? k.a.color === v : k.a[f]);
  for (const k of hit) if (f === 'clear') k.a = {}; else if (f === 'color') k.a.color = same ? undefined : v; else k.a[f] = !same;
  const out = lines.map(rich); let first = -1, last = -1; at = s;
  out.forEach((ln, n) => { chars(ln).forEach((k, i) => { if (lines[n][i]?.on) { if (first < 0) first = at + k.i; last = at + k.i + k.ch.length; } }); at += ln.length + 1; });
  T.focus(); T.setSelectionRange(s, e); const txt = out.join('\n'); if (!document.execCommand('insertText', false, txt)) { T.setRangeText(txt); typed(); } T.setSelectionRange(first, last); // execCommand 才能 Ctrl+Z
}
function typed() { if (cards[sel]) { cards[sel].text = $('text').value; if (cards[sel].chk) { cards[sel].chk = false; label(); } paint(); changed(); } }
$('text').addEventListener('input', typed); $('text').addEventListener('scroll', () => $('hl').scrollTop = $('text').scrollTop);
$('text').addEventListener('keydown', e => { const f = (e.ctrlKey || e.metaKey) && { b: 'bold', u: 'line' }[e.key.toLowerCase()]; if (f) { e.preventDefault(); format(f); } });
for (const [n, c] of Object.entries(COLORS)) { const b = document.createElement('button'); b.style.setProperty('--c', c); b.title = b.ariaLabel = n + '色'; b.onclick = () => format('color', n); $('swatches').append(b); }
$('tools').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => format(b.dataset.f)); $('anyColor').onchange = e => format('color', e.target.value);

const fill = (id, map, first) => { if (first) $(id).add(new Option(first, '')); for (const [v, t] of Object.entries(map)) $(id).add(new Option(t, v)); };
const ORDER = ['doc', 'stone', 'glass', 'swiss', 'occult', 'item', 'ink', 'grace', 'souls', 'joker', 'under', 'cabin', 'phantom', 'punk', 'cyber', 'brutal', 'chrome', 'neon', 'comic', 'arena', 'hud', 'chat', 'receipt', 'sumi', 'tarot', 'wanted', 'news', 'vhs', 'pixel', 'blueprint', 'tape', 'cat', 'manga', 'film', 'dossier', 'chalk', 'terminal', 'lava', 'stained', 'neko'], LOOKS = Object.fromEntries(ORDER.map(k => [k, STYLE_NAMES[k]]));
const OUT_NAMES = { ...MOVES, left: '往左邊滑', right: '往右邊滑', up: '往下滑', down: '往上滑', grow: '縮小', punch: '放大淡出', wipe: '橫向收起', none: '直接消失', crt: '電視關機', split: '上下分開', blinds: '百葉窗收起', iris: '圓形收起', slam: '震動放大', spin: '旋轉甩出', stretch: '壓扁彈出', soft: '柔滑淡去', mask: '遮罩收起', focus: '失焦', zoomblur: '鏡頭拉遠', whip: '甩鏡離開', shatter: '碎裂飛散', echo: '殘影滑出' };
const kinds = l => l.filter((v, i) => l.indexOf(v) === i), group = (sel, label, list, names) => { if (!list.length) return; const o = document.createElement('optgroup'); o.label = label; list.forEach(v => o.append(new Option(names[v], v))); sel.append(o); };
function heartLook() { // 選單旁邊的愛心：收藏現在這個風格
  for (const [h, id] of [['lookHeart', 'look'], ['cardHeart', 'cardLook']]) { const n = $(id).value || $('look').value, on = fav.looks.includes(n), b = $(h); b.textContent = on ? '♥' : '♡'; b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = (on ? '取消收藏' : '收藏') + '「' + (LOOKS[n] || '') + '」'; }
  $('onlyFav').checked = fav.onlyFav !== false; $('onlyFavBox').hidden = !fav.looks.length;
}
function fillPickers() { // 最愛排最前面，收藏變動時重排
  for (const [id, first] of [['look', ''], ['cardLook', '跟整支影片一樣']]) { const e = $(id), v = e.value; e.replaceChildren(); if (first) e.add(new Option(first, '')); const f = fav.looks.filter(n => LOOKS[n]); group(e, '♥ 我的最愛', f, LOOKS); group(e, f.length ? '其他風格' : '全部風格', ORDER.filter(n => !f.includes(n)), LOOKS); if (f.length && fav.onlyFav !== false) { e.lastElementChild.hidden = true; e.add(new Option('看全部風格…', '__all')); } e.value = v || (first ? '' : 'doc'); }
  heartLook();
  for (const [id, first, names] of [['moveIn', '', MOVES], ['moveOut', '', OUT_NAMES], ['cardIn', '跟整支影片一樣', MOVES], ['cardOut', '跟整支影片一樣', OUT_NAMES]]) { const e = $(id), v = e.value; e.replaceChildren(); if (first) e.add(new Option(first, '')); const f = fav.moves.filter(n => MOVES[n]); group(e, '♥ 我的最愛', f, names); for (const [g, l] of Object.entries(MOVE_GROUPS)) group(e, g, l.filter(n => !f.includes(n)), names); e.value = v || (first ? '' : 'auto'); }
}
fill('kind', Object.fromEntries(Object.entries(NAMES).filter(([n]) => !isMotion(n)))); group($('kind'), '動態元件', Object.keys(MOTIONS), MOTIONS); for (const o of $('kind').options) if (o.value === 'stick' || o.value === 'meme') o.disabled = true; fillPickers();
$('cardIn').onchange = e => { cards[sel].moveIn = e.target.value; queueSave(); }; $('cardOut').onchange = e => { cards[sel].moveOut = e.target.value; queueSave(); };
$('kind').onchange = e => { const was = cards[sel].style, to = e.target.value; cards[sel].box = null; if (isMotion(to) && (cards[sel].text === SAMPLE[was] || !cards[sel].text.trim())) cards[sel].text = SAMPLE[to]; else cards[sel].text = isList(e.target.value) && !isList(cards[sel].style) ? eachLine(e.target.value, cards[sel].text) : isList(e.target.value) ? cards[sel].text : eachLine(e.target.value, cards[sel].text); cards[sel].style = e.target.value; select(sel, true); changed(); }; $('cardLook').onchange = e => { cards[sel].look = e.target.value; showZ2(); changed(); }; $('look').addEventListener('input', () => showZ2());
const SAMPLE = { panel: '標題\n重點：說明\n\n重點：說明', wide: '標題\n重點一：說明\n\n重點二：說明\n\n重點三：說明', pop: '大字第一行\n第二行', bar: '段落標題\n補充一句', image: '圖片', ...MOTION_SAMPLE };
$('add').append('新增：'); for (const s of Object.keys(NAMES).filter(n => n !== 'stick' && n !== 'meme' && !isMotion(n))) { const b = document.createElement('button'); b.textContent = '＋' + NAMES[s]; b.onclick = guard(async () => { cards.splice(sel + 1, 0, newCard(s, SAMPLE[s])); select(Math.min(sel + 1, cards.length - 1), true); await render(); queueSave(); figOf(cards[sel]).scrollIntoView({ block: 'nearest' }); $('text').focus(); $('text').select(); }); $('add').append(b); }
// ── 挑選畫面：風格、轉場、我的字卡 ──
let pickRun = 0;
function tile(grid, kind, id, name, on) { // 一格：圖＋名稱，右上角愛心
  const d = document.createElement('div'), b = document.createElement('button'), h = document.createElement('button'), t = newCanvas(480, 270); d.className = 'tile'; b.append(t, name); b.setAttribute('aria-pressed', on); if (viewBg) t.style.backgroundImage = `url("${viewBg}")`;
  if (kind) { h.className = 'heart'; const show = () => { const f = fav[kind].includes(id); h.textContent = f ? '♥' : '♡'; h.setAttribute('aria-pressed', f); h.ariaLabel = (f ? '取消收藏' : '收藏') + name; }; show(); h.onclick = guard(async () => { fav[kind] = fav[kind].includes(id) ? fav[kind].filter(x => x !== id) : [...fav[kind], id]; show(); fillPickers(); await saveFav(); }); d.append(b, h); } else d.append(b);
  grid.append(d); return { d, b, t, x: t.getContext('2d') };
}
const favFirst = (list, kind, only) => only ? list.filter(n => fav[kind].includes(n)) : kinds([...fav[kind].filter(n => list.includes(n)), ...list]);
const emptyNote = (grid, s) => { const p = document.createElement('p'); p.className = 'tip'; p.style.gridColumn = '1/-1'; p.textContent = s; grid.append(p); };
async function showLooks() {
  const k = cards[sel] || newCard('pop', SAMPLE.pop), me = ++pickRun, o = await options(k), c = { ...parsed(k), look: '' }, v = newCanvas(W, H), g = $('galGrid'); g.replaceChildren(); if (!$('gal').open) $('gal').showModal();
  const list = favFirst(ORDER, 'looks', $('gal').querySelector('.favOnly').checked); if (!list.length) return emptyNote(g, '還沒有收藏。取消勾選，再點喜歡的風格右上角的愛心。');
  for (const n of list) {
    const q = tile(g, 'looks', n, LOOKS[n], (k.look || $('look').value) === n);
    q.b.onclick = () => { if (document.querySelector('[name=galTo]:checked').value === 'one' && cards[sel]) cards[sel].look = n; else { $('look').value = n; cards.forEach(z => z.look = ''); } if (cards[sel]) $('cardLook').value = cards[sel].look; $('gal').close(); heartLook(); showZ2(); changed(); };
    await drawCard(v, c, { ...o, look: n, images: [] }); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
}
async function showMoves() { // 每格先畫轉場進行到一半的樣子，滑鼠移上去就動
  const k = cards[sel] || newCard('pop', SAMPLE.pop), me = ++pickRun, o = await options(k), p = parsed(k), v = newCanvas(VW, VH), c = v.getContext('2d'), g = $('mvGrid'), only = $('mvs').querySelector('.favOnly').checked; g.replaceChildren(); if (!$('mvs').open) $('mvs').showModal(); let live = 0;
  const groups = only ? { '♥ 我的最愛': fav.moves } : { ...(fav.moves.length ? { '♥ 我的最愛': fav.moves } : {}), ...MOVE_GROUPS }; if (only && !fav.moves.length) return emptyNote(g, '還沒有收藏。取消勾選，再點喜歡的轉場右上角的愛心。');
  const base = await makeAnim(p, { ...o, dur: 2, moveIn: 'glitch', moveOut: 'glitch' }), plain0 = base.speed / 1.6, autos = await makeAnim(p, { ...o, dur: 2, moveIn: 'auto', moveOut: 'auto' });
  for (const [name, list] of Object.entries(groups)) {
    const h = document.createElement('h3'); h.textContent = name; g.append(h);
    for (const n of list) {
      if (me !== pickRun) return; const A = n === 'auto' ? autos : { ...base, in: n, out: n, autoIn: false, autoOut: false, speed: FX[n] ? base.speed : plain0 }, q = tile(g, 'moves', n, MOVES[n], (k.moveIn || $('moveIn').value) === n);
      A.dur = Math.max(1.9, A.speed * 2 + A.items.length * STEP + .7); const show = t => { drawFrame(c, A, t); q.x.clearRect(0, 0, 480, 270); q.x.drawImage(v, 0, 0, 480, 270); };
      show(A.speed * .4);
      q.b.onpointerenter = q.b.onfocus = () => { const id = ++live, t0 = performance.now(); const step = now => { if (id !== live || me !== pickRun) return; show((Math.max(0, now - t0) / 1000) % (A.dur + .25)); requestAnimationFrame(step); }; requestAnimationFrame(step); }; q.b.onpointerleave = q.b.onblur = () => { live++; show(A.speed * .4); };
      q.b.onclick = guard(async () => { const w = $('mvWhen').value, one = $('mvTo').value === 'one' && cards[sel]; for (const [side, field, own] of [['in', 'moveIn', 'cardIn'], ['out', 'moveOut', 'cardOut']]) if (w === 'both' || w === side) { if (one) { cards[sel][field] = n; $(own).value = n; } else { $(field).value = n; cards.forEach(z => z[field] = ''); $(own).value = ''; } } queueSave(); g.querySelectorAll('.tile>button:first-child').forEach(z => z.setAttribute('aria-pressed', z === q.b)); playSound(await soundFor(A, k)); });
      await new Promise(r => setTimeout(r));
    }
  }
}
async function showFavs() {
  const g = $('favGrid'), me = ++pickRun, v = newCanvas(W, H); g.replaceChildren(); if (!$('favs').open) $('favs').showModal(); if (!fav.cards.length) return emptyNote(g, '還沒有收藏的字卡。在預覽下面按「收藏」就會出現在這裡。');
  for (const f of [...fav.cards]) {
    const k = newCard(f.style, f.text, { ...f }), q = tile(g, null, '', titleOf(k), false), x = document.createElement('button'); x.className = 'heart'; x.textContent = '✕'; x.ariaLabel = '從我的字卡移除'; x.onclick = guard(async () => { fav.cards = fav.cards.filter(z => z !== f); q.d.remove(); favMarks(); await saveFav(); }); q.d.append(x);
    q.b.onclick = guard(async () => { cards.splice(sel + 1, 0, newCard(f.style, f.text, { look: f.look, moveIn: f.moveIn, moveOut: f.moveOut, sndIn: f.sndIn || '', sndItem: f.sndItem || '', sndOut: f.sndOut || '', z2: f.z2 || 1, va: f.va || 0, vs: f.vs || 0, side: f.side || '', len: f.len || 0, nm: f.nm || '', box: f.box ? { ...f.box } : null, opt: f.opt || '', meme: f.meme ? { ...f.meme } : null, icons: [...f.icons], images: f.images.map(m => ({ ...m })) })); select(Math.min(sel + 1, cards.length - 1), true); $('favs').close(); await render(); queueSave(); figOf(cards[sel]).scrollIntoView({ block: 'nearest' }); });
    await drawCard(v, parsed(k), await options(k)); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
}
for (const [h, id] of [['lookHeart', 'look'], ['cardHeart', 'cardLook']]) {
  $(h).onclick = guard(async () => { const n = $(id).value || $('look').value, had = fav.looks.includes(n), one = !fav.looks.length; fav.looks = had ? fav.looks.filter(x => x !== n) : [...fav.looks, n]; fillPickers(); await saveFav(); tell(had ? `「${LOOKS[n]}」已從最愛移除。` : `「${LOOKS[n]}」加入最愛。${one && fav.onlyFav !== false ? '風格選單現在只列最愛，要看其他的選「看全部風格…」。' : ''}`); });
  let last = ''; const e = $(id), keep = () => { if (e.value !== '__all') last = e.value; }; e.addEventListener('pointerdown', keep); e.addEventListener('focus', keep);
  e.addEventListener('input', q => { if (e.value !== '__all') return heartLook(); q.stopImmediatePropagation(); e.value = last; document.querySelector(`[name=galTo][value=${id === 'look' ? 'all' : 'one'}]`).checked = true; $('gal').querySelector('.favOnly').checked = false; guard(showLooks)(); }, true);
}
$('onlyFav').onchange = guard(async () => { fav.onlyFav = $('onlyFav').checked; fillPickers(); await saveFav(); });
$('galOpen').onclick = guard(showLooks); $('mvOpen').onclick = guard(showMoves); $('gal').querySelector('.favOnly').onchange = guard(showLooks); $('mvs').querySelector('.favOnly').onchange = guard(showMoves);
$('galClose').onclick = () => $('gal').close(); $('mvClose').onclick = () => $('mvs').close(); $('favClose').onclick = () => $('favs').close(); for (const d of ['gal', 'mvs', 'favs']) $(d).onclose = () => pickRun++;
{ const b = document.createElement('button'); b.textContent = '♥ 我的字卡'; b.id = 'favOpen'; b.onclick = guard(showFavs); $('add').append(b); }

// ── 動態元件和綜藝橋段 ──
async function showVio() {
  const g = $('vioGrid'), me = ++pickRun, v = newCanvas(VW, VH), c = v.getContext('2d'); g.replaceChildren(); if (!$('vio').open) $('vio').showModal(); let live = 0; const head = s => { const h = document.createElement('h3'); h.textContent = s; g.append(h); };
  const hover = (q, As, rest) => { q.b.onpointerenter = q.b.onfocus = () => { const id = ++live, t0 = performance.now(), all = As.reduce((a, A) => a + A.dur, 0) + .3; const step = now => { if (id !== live || me !== pickRun) return; let t = Math.max(0, now - t0) / 1000 % all, i = 0; while (i < As.length - 1 && t > As[i].dur) t -= As[i++].dur; drawFrame(c, As[i], t); q.x.clearRect(0, 0, 480, 270); q.x.drawImage(v, 0, 0, 480, 270); requestAnimationFrame(step); }; requestAnimationFrame(step); }; q.b.onpointerleave = q.b.onblur = () => { live++; rest(); }; };
  head('動態元件：一張一個，會自己動');
  for (const [s, n] of Object.entries(MOTIONS)) {
    const k = newCard(s, SAMPLE[s], { len: s === 'timer' ? 0 : 4 }), q = tile(g, null, '', n, false), A = await makeAnim(parsed(k), { ...await options(k), dur: 3, hold: 'still', flicker: false }); if (me !== pickRun) return; const rest = () => { drawFrame(c, A, s === 'timer' ? A.t0 + 1.4 : A.dur - A.speed - .02); q.x.clearRect(0, 0, 480, 270); q.x.drawImage(v, 0, 0, 480, 270); }; rest(); hover(q, [A], rest); q.b.title = MOTION_TIP[s];
    q.b.onclick = guard(async () => { $('vio').close(); await insertCards([newCard(s, SAMPLE[s])]); $('text').focus(); $('text').select(); tell(MOTION_TIP[s]); }); await new Promise(r => setTimeout(r));
  }
  head('綜藝橋段：一次放進一整組，換掉文字就能用');
  for (const [n, [why, list]] of Object.entries(SKITS)) {
    const make = async () => dressAll(list.map(([s, text, len, o = {}]) => { const [a, ...l] = text.split('\n'); return s === 'stick' ? newCard(s, l.join('\n'), { nm: a, len, ...o }) : newCard(s, isList(s) && !/\n\n/.test(text) ? eachLine(s, text) : text, { len, ...o }); })), ks = await make(), q = tile(g, null, '', `${n}（${ks.length} 張）`, false), As = []; q.b.title = why; const small = document.createElement('small'); small.textContent = why; q.b.append(small);
    for (const k of ks) { As.push(await makeAnim(parsed(k), { ...await options(k), blur: 0 })); if (me !== pickRun) return; } const rest = () => { q.x.clearRect(0, 0, 480, 270); As.slice(0, 4).forEach((A, i) => { drawFrame(c, A, A.dur - A.speed - .02); q.x.drawImage(v, i % 2 * 241, (i >> 1) * 136, 239, 134); }); }; rest(); hover(q, As, rest);
    q.b.onclick = guard(async () => { const l = await make(); $('vio').close(); await insertCards(l); tell(`「${n}」放好了，共 ${l.length} 張。把文字換成你的內容，再按「播放」看效果。`); }); await new Promise(r => setTimeout(r));
  }
}
async function insertCards(l) { // 放在選到的那張後面；那張有影片時間的話，就接著往後排
  const p = cards[sel]; if (p?.t != null) { let t = p.t + (p.len || +$('dur').value || 5); for (const k of l) { k.t = Math.round(t * 10) / 10; t += k.len || +$('dur').value || 5; } } l.forEach(shake); const at = cards.length ? sel + 1 : 0; cards.splice(at, 0, ...l); select(at, true); await render(); queueSave(); figOf(l[0]).scrollIntoView({ block: 'nearest' });
}
$('vioOpen').onclick = guard(showVio); $('vioClose').onclick = () => $('vio').close(); $('vio').onclose = () => pickRun++; { const b = document.createElement('button'); b.textContent = '＋動態元件、橋段'; b.id = 'vioAdd'; b.onclick = guard(showVio); $('add').append(b); }
// YouTube 章節：照影片時間抓標題，第一個一定是 0:00，每段至少 10 秒
$('chapters').onclick = guard(async () => {
  const l = cards.filter(k => k.t != null && ['bar', 'panel', 'wide'].includes(k.style)).sort((a, b) => a.t - b.t), out = [], gap = Math.max(10, (l.at(-1)?.t || 0) / 14); /* 太密沒人看，大約 15 段以內 */ for (const k of l) { const n = titleOf(k), last = out.at(-1); if (last && k.t - last[0] < gap || out.some(o => o[1] === n)) continue; out.push([k.t, n]); }
  if (!out.length) throw new Error('沒有標題條或整理卡有影片時間。從字幕產生字卡，或在左邊填「影片時間」。'); if (out[0][0] < 10) out[0][0] = 0; else out.unshift([0, '開場']);
  await navigator.clipboard.writeText(out.map(([t, n]) => `${clock(t)} ${n}`).join('\n')); tell(`已複製 ${out.length} 個章節，直接貼到 YouTube 說明欄。${out.length < 3 ? 'YouTube 要至少 3 段才會顯示章節，還差 ' + (3 - out.length) + ' 段。' : ''}`);
});

// ── 音效 ──
const SIDES = { in: '進場', item: '每個重點', out: '退場' }, CARD_SND = { in: 'sndIn', item: 'sndItem', out: 'sndOut' };
let speaker, nowSound, mySounds = []; const decoded = new Map();
const bytesOf = async s => (await fetch(s)).arrayBuffer();
async function loadSound(id) { // 'lib:代號' 或 'my:檔名' → AudioBuffer
  if (!decoded.has(id)) decoded.set(id, (async () => { const raw = id.startsWith('my:') ? await bytesOf('data:;base64,' + (await api('sound-load', { name: id.slice(3) })).data) : await bytesOf(`snd/${id.slice(4)}.ogg`); return new OfflineAudioContext(2, 1, SR).decodeAudioData(raw); })());
  try { return await decoded.get(id); } catch (e) { decoded.delete(id); throw new Error(id.startsWith('my:') ? `讀不到音檔「${id.slice(3)}」，請重新上傳或換一個。` : '音效讀不到，請重新開啟綜藝工坊。'); }
}
const pickOf = (k, side) => { const v = k[CARD_SND[side]] || slots[side]; return v.startsWith('lib:') && !SOUNDS[v.slice(4)] ? '' : v; };
const soundName = v => v === 'none' ? '沒有聲音' : !v ? '自動' : v.startsWith('my:') ? v.slice(3).replace(/\.[^.]+$/, '') : SOUNDS[v.slice(4)]?.[0] || '自動';
async function soundFor(A, k, force) { return !force && !$('sfx').checked ? null : renderSfx(A, { pick: side => pickOf(k, side), load: loadSound, volume: +$('gain').value / 100 }); }
function hush() { try { nowSound?.stop(); } catch {} nowSound = null; }
function playSound(b, volume = 1) { hush(); if (!b) return; speaker = speaker || new AudioContext({ sampleRate: SR }); speaker.resume(); const g = speaker.createGain(); g.gain.value = volume; nowSound = speaker.createBufferSource(); nowSound.buffer = b; nowSound.connect(g).connect(speaker.destination); nowSound.start(); }
const hear = async id => { const b = await loadSound(id); playSound(b, +$('gain').value / 100 * (id.startsWith('my:') ? mine(b).gain : 1)); };
function showSnd() { // 左邊三列：目前用什麼、試聽、換
  const k = cards[sel]; $('sndBox').hidden = !$('sfx').checked; $('gainNum').textContent = $('gain').value + '%'; $('slots').replaceChildren();
  for (const [side, n] of Object.entries(SIDES)) {
    const own = k?.[CARD_SND[side]], v = k ? pickOf(k, side) : slots[side], row = document.createElement('div'), t = document.createElement('span'), a = document.createElement('button'), b = document.createElement('button');
    t.textContent = `${n}：${soundName(v)}${own ? '（只有這張）' : ''}`; a.textContent = '試聽'; a.disabled = v === 'none' || !k; a.onclick = guard(() => hearSide(side)); b.textContent = '更換'; b.onclick = guard(() => { $('sndSlot').value = side; $('sndTo').value = own ? 'one' : 'all'; return showSounds(); }); row.append(t, a, b); $('slots').append(row);
  }
}
async function hearSide(side) { // 只聽進場、重點或退場，自動配的也聽得到
  const k = cards[sel], v = pickOf(k, side); if (v) return hear(v);
  const A = await makeAnim(parsed(k), { ...await options(k), pulse: false }), all = side === 'item' ? [[autoSound(A, 'item').replace('#', 1), 0]] : autoSound(A, side); if (!all.length) return tell('這個轉場是直接出現，自動模式不配聲音。');
  const t0 = side === 'out' ? A.dur - A.speed : 0, b = await renderSfx(side === 'item' ? { ...A, items: A.items.length ? A.items : [0] } : A, { pick: s => s === side ? '' : 'none', load: loadSound, volume: +$('gain').value / 100 });
  playSound(b); if (t0) { nowSound.stop(); nowSound = speaker.createBufferSource(); nowSound.buffer = b; nowSound.connect(speaker.destination); nowSound.start(0, Math.max(0, t0 - .1)); }
}
function setSound(v) {
  const side = $('sndSlot').value, one = $('sndTo').value === 'one' && cards[sel]; $('sfx').checked = true;
  if (one) cards[sel][CARD_SND[side]] = v; else { slots[side] = v; cards.forEach(k => k[CARD_SND[side]] = ''); } showSnd(); queueSave(); $('sndMsg').textContent = `${SIDES[side]}改成「${soundName(v)}」${one ? '，只有這張' : '，整支影片'}。`; markSnd();
}
const markSnd = () => { const v = cards[sel] ? pickOf(cards[sel], $('sndSlot').value) : slots[$('sndSlot').value]; $('sndGrid').querySelectorAll('.snd').forEach(d => d.classList.toggle('on', d.dataset.id === v)); };
function sndTile(id) {
  const my = id.startsWith('my:'), name = soundName(id), d = document.createElement('div'), p = document.createElement('button'), u = document.createElement('button'); d.className = 'snd'; d.dataset.id = id;
  if (id && id !== 'none') {
    p.className = 'hearit'; p.textContent = '▶ ' + name; p.title = '試聽 ' + name; p.onclick = guard2(() => hear(id));
    const h = document.createElement('button'); h.className = 'hrt'; const show = () => { const f = fav.sounds.includes(id); h.textContent = f ? '♥' : '♡'; h.ariaLabel = (f ? '取消收藏' : '收藏') + name; h.setAttribute('aria-pressed', f); }; show(); h.onclick = guard2(async () => { fav.sounds = fav.sounds.includes(id) ? fav.sounds.filter(x => x !== id) : [...fav.sounds, id]; show(); await saveFav(); }); d.append(p, h);
    if (my) { const x = document.createElement('button'); x.textContent = '刪'; x.ariaLabel = '刪除' + name; x.onclick = guard2(async () => { if (x.textContent === '刪') { x.textContent = '確定？'; setTimeout(() => x.textContent = '刪', 3000); return; } mySounds = (await api('sound-del', { name: id.slice(3) })).names; decoded.delete(id); fav.sounds = fav.sounds.filter(q => q !== id); await saveFav(); for (const s in slots) if (slots[s] === id) slots[s] = ''; cards.forEach(k => Object.values(CARD_SND).forEach(f => { if (k[f] === id) k[f] = ''; })); showSnd(); queueSave(); await showSounds(); }); d.append(x); }
  } else { const s = document.createElement('span'); s.textContent = id ? '這裡不要聲音' : '自動（照風格和轉場配）'; d.append(s); }
  u.textContent = '用這個'; u.onclick = guard2(async () => { setSound(id); if (id && id !== 'none') await hear(id); }); d.append(u); return d;
}
const guard2 = fn => async (...a) => { try { return await fn(...a); } catch (e) { $('sndMsg').textContent = e.message; } }; // 挑音效畫面自己的訊息列
async function showSounds() {
  const g = $('sndGrid'), q = $('sndFind').value.trim().toLowerCase(), only = $('snds').querySelector('.favOnly').checked; if (!$('snds').open) { $('sndMsg').textContent = '按 ▶ 試聽，喜歡再按「用這個」。自己的音檔會自動切掉開頭空白、調到差不多的音量。'; $('snds').showModal(); }
  mySounds = (await api('sound-list')).names; g.replaceChildren(); $('sndTo').disabled = !cards[sel];
  const hit = id => (!only || fav.sounds.includes(id)) && (!q || (soundName(id) + id + (SOUND_CATS[SOUNDS[id.slice(4)]?.[1]] || '我的音效')).toLowerCase().includes(q)), lib = Object.keys(SOUNDS).map(n => 'lib:' + n), my = mySounds.map(n => 'my:' + n);
  const groups = [...(q || only ? [] : [['基本', ['', 'none']]]), ['我的音效', my.filter(hit)], ...(only ? [] : [['♥ 我的最愛', fav.sounds.filter(id => hit(id) && (id.startsWith('my:') ? my.includes(id) : SOUNDS[id.slice(4)]))]]), ...Object.entries(SOUND_CATS).map(([c, n]) => [n, lib.filter(id => SOUNDS[id.slice(4)][1] === c && hit(id))])];
  for (const [n, l] of groups) { if (!l.length && !(n === '我的音效' && !q && !only)) continue; const h = document.createElement('h3'); h.textContent = n; g.append(h, ...l.map(sndTile)); if (!l.length) emptyNote(g, '還沒有。按上面「上傳自己的音檔」，或把 WAV、MP3 直接丟進「我的音效資料夾」。'); }
  if (!g.children.length) emptyNote(g, '找不到符合的音效。'); markSnd();
}
async function uploadSound(name, data) { // 先確認讀得到再存
  if (data.byteLength > 20e6) throw new Error(`「${name}」太大，請用 20 MB 以下的音檔。`);
  try { await new OfflineAudioContext(2, 1, SR).decodeAudioData(data.slice(0)); } catch { throw new Error(`「${name}」讀不到，換 WAV 或 MP3 試試。`); }
  return (await api('sound-save', { name }, data)).name;
}
$('sndUp').onclick = () => $('sndFile').click();
$('sndFile').onchange = guard2(async e => { const l = [...e.target.files], ok = []; e.target.value = ''; if (!l.length) return; try { for (const f of l) ok.push(await uploadSound(f.name, await f.arrayBuffer())); } finally { if (ok.length) await showSounds(); } if (ok.length === 1) { setSound('my:' + ok[0]); await hear('my:' + ok[0]); } else $('sndMsg').textContent = `上傳了 ${ok.length} 個音檔，在「我的音效」。`; $('sndGrid').scrollTop = 0; });
$('sndOpen').onclick = guard(showSounds); $('sndFind').oninput = $('snds').querySelector('.favOnly').onchange = guard2(showSounds); $('sndSlot').onchange = markSnd; $('sndClose').onclick = () => $('snds').close(); $('snds').onclose = hush; $('sndFolder').onclick = guard2(() => api('sound-folder'));
$('sndPlay').onclick = guard(async () => { if (cards[sel]) { figOf(cards[sel])?.scrollIntoView({ block: 'nearest' }); await play(cards[sel]); } });
$('sfx').onchange = () => { showSnd(); queueSave(); }; $('gain').oninput = () => { $('gainNum').textContent = $('gain').value + '%'; queueSave(); };

// ── 從字幕做字卡 ──
$('nextCard').onclick = guard(async () => { // 沿用這張的設定開新的一張，舊的留著
  const k = cards[sel], n = newCard(k?.style || 'panel', SAMPLE[k?.style || 'panel'], k ? { look: k.look, moveIn: k.moveIn, moveOut: k.moveOut, sndIn: k.sndIn, sndItem: k.sndItem, sndOut: k.sndOut, z2: k.z2, va: k.va, side: k.side, box: k.box && { ...k.box }, opt: k.opt } : {}); shake(n);
  cards.push(n); select(cards.length - 1, true); await render(); queueSave(); figOf(n).scrollIntoView({ block: 'nearest' }); $('text').focus(); $('text').select();
});
const srtSay = (s, bad) => { $('srtMsg').textContent = s; $('srtMsg').className = bad ? 'tip bad' : 'tip'; }, guard3 = fn => async (...a) => { try { return await fn(...a); } catch (e) { srtSay(e.message, true); } };
const TAG_ANY = new RegExp(`^\\s*[\\[［【](?:${Object.keys(TAGS).join('|')})`, 'm');
const tagged = s => { const i = s.search(TAG_ANY); return i < 0 ? [] : parseCards(s.slice(i), 'bar').filter(c => c.text.trim()); }; // 開頭的客套話不算
const needSrt = () => { if (!srt.cues.length) throw new Error('先選字幕檔。'); };
let picked = new Set(), aiBusy = false, srtMix = mixOf();
for (const [k, [n]] of Object.entries(MIX)) { const l = document.createElement('label'), e = document.createElement('select'); MIX_LV.forEach((t, i) => e.add(new Option(t, i))); e.dataset.k = k; e.onchange = guard3(async () => { srtMix[k] = +e.value; await api('settings', {}, JSON.stringify({ srtMix })); }); l.append(n, e); $('srtMix').append(l); }
const showMix = () => $('srtMix').querySelectorAll('select').forEach(e => { e.value = srtMix[e.dataset.k]; });
const PLAIN = ['panel', 'pop', 'bar', 'wide'], kindPick = (now, fn) => { const e = document.createElement('select'); e.className = 'kindpick'; e.ariaLabel = '這張的種類'; for (const s of [...PLAIN, ...(PLAIN.includes(now) ? [] : [now])]) e.add(new Option(NAMES[s], s)); e.value = now; e.onchange = () => fn(e.value); return e; };
const recandid = (c, to) => { if (isFun(c)) return; c.text = recast(c.text, c.style, to); c.style = to; c.len = SECS(c); }, candName = (c, k) => `${c.t == null ? '' : clock(c.t) + '　'}${NAMES[c.style]}　${titleOf(k)}${c.used ? '（已加入）' : ''}${c.chk ? '　⚠ 核對數值' : ''}`;
$('srtTurn').onchange = guard3(async () => { const to = $('srtTurn').value, was = new Set(picked); $('srtTurn').value = ''; if (!to) return; const l = [...picked].map(i => srt.cand[i]).filter(c => !isFun(c)); if (!l.length) throw new Error('先點圖勾選要換的字卡。'); l.forEach(c => recandid(c, to)); queueSave(); await showCands(); picked = was; srtSay(`${l.length} 張換成「${NAMES[to]}」。`); });
const SECS = c => ({ bar: 4, pop: 2.6, stick: 1.8, meme: 0, wide: 7, count: 4, subs: 4.5, spot: 3, timer: 0, notice: 4 })[c.style] ?? Math.min(9, 2.5 + 1.8 * c.text.split('\n\n').length); // 沒指定長度時，照種類給
const asCand = c => ({ style: c.style, t: c.t ?? null, text: isFun(c) || isMotion(c.style) ? c.text : autoMark(c.style, c.text), len: SECS(c), chk: !!c.chk, used: false });
function setCands(l, how) { srt.cand = l.map(asCand); picked = new Set(); queueSave(); if (!l.length) srtSay('沒有找到適合的地方。', true); else srtSay(`${how}，共 ${l.length} 張候選。點圖勾選，再按「加入勾選的字卡」，加入後都能再改。`); return showCands(); }
function showSrt() { showMix(); if (!$('srt').open) $('srt').showModal(); $('srtName').textContent = srt.cues.length ? `${srt.name}（${srt.cues.length} 句，到 ${clock(srt.cues.at(-1)[0])}）` : '還沒選字幕檔'; return showCands(); }
const cuesOf = () => srt.cues.map(([t, text], i) => ({ t, text, e: srt.cues[i + 1]?.[0] ?? t + 2 }));
async function showCands() {
  const g = $('srtGrid'), me = ++pickRun, v = newCanvas(W, H); g.replaceChildren(); const count = () => { $('srtAdd').textContent = `加入勾選的字卡（${picked.size}）`; $('srtAdd').disabled = !picked.size; }; count();
  for (const [i, c] of srt.cand.entries()) {
    const k = fromCand(c); k.vs = i; if (!await dress(k)) { c.used = true; continue; } if (me !== pickRun) return; const q = tile(g, null, '', candName(c, k), picked.has(i));
    q.b.onclick = () => { picked.has(i) ? picked.delete(i) : picked.add(i); q.b.setAttribute('aria-pressed', picked.has(i)); count(); }; if (c.used) q.d.style.opacity = .5;
    q.d.dataset.i = i; if (!isFun(c) && !c.used) q.d.append(kindPick(c.style, guard3(async to => { recandid(c, to); queueSave(); const n = fromCand(c), z = newCanvas(W, H); n.vs = i; await drawCard(z, parsed(n), await options(n)); q.x.clearRect(0, 0, 480, 270); q.x.drawImage(z, 0, 0, 480, 270); q.b.lastChild.textContent = candName(c, n); }))); await drawCard(v, parsed(k), await options(k)); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
}
async function readSrt(f) {
  const raw = await f.arrayBuffer(); let s = ''; for (const e of ['utf-8', 'utf-16le', 'big5', 'gb18030']) try { s = new TextDecoder(e, { fatal: true }).decode(raw); if (parseSrt(s).length) break; } catch {}
  const cues = parseSrt(s); if (!cues.length) throw new Error('這個檔案讀不到字幕，請選 SRT、VTT 或 SBV。'); srt = { name: f.name, cues: cues.map(c => [Math.round(c.t * 10) / 10, c.text]), cand: [] }; queueSave(); srtSay('字幕讀好了。按「一鍵產生整支影片的字卡」，或先挑再加入。'); return showSrt();
}
$('srtOpen').onclick = guard(async () => { await loadAi(); const r = showSrt(); sayHow(); return r; }); $('srtClose').onclick = () => $('srt').close(); $('srt').onclose = () => pickRun++; $('srtPick').onclick = () => $('srtFile').click();
$('srtFile').onchange = guard3(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await readSrt(f); });
$('srt').ondragover = e => e.preventDefault(); $('srt').ondrop = guard3(async e => { e.preventDefault(); if (e.dataTransfer.files[0]) await readSrt(e.dataTransfer.files[0]); });
$('srtLocal').onclick = guard3(() => { needSrt(); return memeNames().then(n => setCands(applyMix(pickCards(cuesOf(), $('srtDense').value, $('srtFun').checked ? n : []).filter(c => $('srtFun').checked || !isFun(c)), srtMix), '用規則挑好了')); });
$('srtCopy').onclick = guard3(async () => { needSrt(); const l = cueLines(cuesOf()); await navigator.clipboard.writeText(askFor(l, String(Math.max(5, Math.round(srt.cues.at(-1)[0] / DENSITY[$('srtDense').value]))), $('srtFun').checked ? await memeNames() : [], '', srtMix)); srtSay('已複製。貼給 Claude，再把整段回覆貼到下面的框。'); $('srtPaste').focus(); });
$('srtUse').onclick = guard3(() => { const l = applyMix(vet(tagged($('srtPaste').value), cuesOf()), srtMix); if (!TAG_ANY.test($('srtPaste').value)) throw new Error('看不到 [直]、[條] 這類標記，請把 Claude 的回覆整段貼上。'); $('srtPaste').value = ''; return setCands(l, '讀好 Claude 的回覆了'); });
let aiModels = {};
function showWho() { // Claude 帳號不用金鑰，其他家才要
  const cc = $('aiWho').value === 'claudecode', has = ($('aiWho').dataset.has || '').split(',').includes('claudecode'); $('ccTip').hidden = $('ccSetup').hidden = !cc; $('keyTip').hidden = $('aiKey').hidden = $('aiFromSub').hidden = cc; $('ccSetup').textContent = has ? '重新登入 Claude' : '安裝並登入 Claude'; $('aiModel').placeholder = cc ? '模型（留空用 Sonnet）' : '模型名稱（留空自動選）';
}
$('ccSetup').onclick = guard3(async () => { await api('claude-setup'); srtSay('已開啟安裝和登入視窗。登入完成後，回來按「一鍵產生整支影片的字卡」。'); });
async function loadAi() { const a = await api('ai-get'); $('aiWho').value = a.provider; $('aiKey').placeholder = a.has.includes(a.provider) ? '已設定，要換再貼上新的' : '貼上金鑰'; $('aiWho').dataset.has = a.has.join(); aiModels = a.models || {}; $('aiModel').value = aiModels[a.provider] || ''; showWho(); }
$('aiWho').onchange = () => { $('aiModel').value = aiModels[$('aiWho').value] || ''; showWho(); sayHow(); if ($('aiWho').value === 'claudecode') api('ai-set', {}, JSON.stringify({ provider: 'claudecode', keys: {} })).catch(() => { }); $('aiKey').placeholder = $('aiWho').dataset.has.split(',').includes($('aiWho').value) ? '已設定，要換再貼上新的' : '貼上金鑰'; };
$('aiSave').onclick = guard3(async () => { await api('ai-set', {}, JSON.stringify({ provider: $('aiWho').value, keys: $('aiKey').value.trim() ? { [$('aiWho').value]: $('aiKey').value.trim() } : {}, models: { [$('aiWho').value]: $('aiModel').value.trim() } })); $('aiKey').value = ''; await loadAi(); sayHow(); srtSay('存好了，只放在你的電腦。'); });
$('aiFromSub').onclick = () => $('aiFile').click();
$('aiFile').onchange = guard3(async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse((await f.text()).replace(/^\ufeff/, '')); } catch {} if (!d?.keys || !Object.values(d.keys).some(Boolean)) throw new Error('這個檔案裡沒有金鑰。請選字幕工坊資料夾裡的 subtitle_ai_config.json。'); await api('ai-set', {}, JSON.stringify({ provider: d.translate_provider || d.last_provider || '', keys: d.keys })); await loadAi(); sayHow(); srtSay('已沿用字幕工坊的金鑰。'); });
async function askAi() { // 分段送給 AI，回傳候選
  if (aiBusy) return []; if (!$('aiWho').dataset.has.split(',').includes($('aiWho').value)) { $('aiBox').open = true; throw new Error('先在「AI 設定」登入 Claude 或填金鑰，也可以改用「複製給 Claude」。'); }
  aiBusy = true; $('srtAi').disabled = $('srtGo').disabled = true; try {
    const cues = cuesOf(), lines = cueLines(cues), who = { provider: $('aiWho').value }, ask = async p => (await api('ai', who, p)).text, names = $('srtFun').checked ? await memeNames() : [], steps = [[]]; let size = 0; // 三步：讀完整支 → 分段寫 → 審稿
    for (const l of lines) { if (size + l.length > 14000) { steps.push([]); size = 0; } steps.at(-1).push(l); size += l.length; }
    srtSay('第 1 步：AI 先把整支字幕讀完，整理重點和錯字…'); const plan = (await ask(planAsk(lines))).slice(0, 6000), per = srt.cues.at(-1)[0] / DENSITY[$('srtDense').value] / steps.length, all = [];
    for (const [i, p] of steps.entries()) { srtSay(`第 2 步：寫字卡 ${i + 1}／${steps.length}`); all.push(...tagged(await ask(askFor(p, String(Math.max(4, Math.round(per))), names, plan, srtMix)))); }
    let good = vet(all, cues); if (good.length > 2) { srtSay(`第 3 步：審稿，把 ${good.length} 張裡面不好的刪掉…`); try { const kept = vet(tagged(await ask(reviewAsk(good, cues, plan, srtMix))), cues); if (kept.length >= good.length * .3) good = kept; } catch { srtSay('審稿這步沒有成功，先用寫好的版本。'); } }
    return applyMix(good.filter(c => $('srtFun').checked || !isFun(c)), srtMix);
  } finally { aiBusy = false; $('srtAi').disabled = $('srtGo').disabled = false; }
}
$('srtAi').onclick = guard3(async () => { needSrt(); const l = await askAi(); if (l.length) await setCands(l, 'AI 挑好了'); });
const hasAi = () => ($('aiWho').dataset.has || '').split(',').includes($('aiWho').value), sayHow = () => { $('srtHow').textContent = hasAi() ? '會用你設定的 AI：讀完整支 → 寫 → 審稿' : '還沒設定 AI。離線規則只看得懂提問、條列和前後數值，張數會很少'; };
$('srtGo').onclick = guard3(async () => { // 一鍵：產生、畫重點、排時間、全部放進來
  needSrt(); if (aiBusy) return; await loadAi(); sayHow(); const ai = hasAi(), l = ai ? await askAi() : applyMix(pickCards(cuesOf(), $('srtDense').value, [], true), srtMix).filter(c => $('srtFun').checked || !isFun(c)); if (!l.length) throw new Error(ai ? '這份字幕找不到適合的地方。' : '離線規則挑不出能直接用的。在下面「AI 設定」登入 Claude，效果會差很多。');
  srtSay('正在做字卡…'); srt.cand = l.map(c => ({ ...asCand(c), used: true })); picked = new Set(); const fresh = await dressAll(srt.cand.map(fromCand)), ink = $('look').value === 'ink'; fresh.forEach((k, i) => { shake(k); if (ink) k.va = i % INK_VARS.length; });
  $('srt').close(); await addByTime(fresh); const odd = fresh.filter(k => k.chk).length, tally = Object.entries(fresh.reduce((a, k) => (a[NAMES[k.style]] = (a[NAMES[k.style]] || 0) + 1, a), {})).map(([n, c]) => `${n} ${c}`).join('、'); tell(`產生 ${fresh.length} 張（${tally}），照影片時間排好了。不要的按「刪除」。${odd ? `有 ${odd} 張的數值在字幕裡對不到，已標 ⚠，請核對。` : ''}${ai ? '' : '這是離線規則挑的，只留比較確定的。想要完整一套，請到「AI 設定」登入 Claude。'}`); const b = document.createElement('button'); b.textContent = '全部復原'; b.className = 'link'; b.onclick = guard(async () => { const s = new Set(fresh); cards = cards.filter(k => !s.has(k)); select(0, true); await render(); queueSave(); tell(''); }); $('msg').append(' ', b);
});
$('srtAll').onclick = guard3(() => { const on = picked.size < srt.cand.filter(c => !c.used).length; picked = new Set(on ? srt.cand.map((c, i) => c.used ? -1 : i).filter(i => i >= 0) : []); $('srtGrid').querySelectorAll('.tile').forEach(d => d.firstChild.setAttribute('aria-pressed', picked.has(+d.dataset.i))); $('srtAdd').textContent = `加入勾選的字卡（${picked.size}）`; $('srtAdd').disabled = !picked.size; });
$('srtAdd').onclick = guard(async () => { // 照影片時間插進去
  const l = await dressAll([...picked].sort((a, b) => a - b).map(i => { const c = srt.cand[i]; c.used = true; const k = fromCand(c); shake(k); return k; })); picked = new Set(); $('srt').close(); await addByTime(l); tell(`加入 ${l.length} 張，照影片時間排好了。其他候選還留著，隨時能再打開挑。`);
});
async function addByTime(l) {
  const first = l[0]; if (!first) return;
  for (const k of l) { let j = cards.length; if (k.t != null) { const q = cards.findIndex(c => c.t != null && c.t > k.t); if (q >= 0) j = q; } cards.splice(j, 0, k); }
  select(cards.indexOf(first), true); await render(); queueSave(); figOf(first)?.scrollIntoView({ block: 'nearest' });
}

// ── 綜藝貼圖和迷因 ──
let memeItems = null, stkRun = 0, hover = null; const memeInfo = new Map();
async function loadMemes(folder) { const r = await api('meme-list', {}, folder ? JSON.stringify({ folder }) : ''); memeItems = r.items; memeItems.folders = r.folders; return memeItems; }
const memeNames = async () => (memeItems || await loadMemes()).filter(m => m.kind === 'video').map(m => m.name);
const infoOf = id => { if (!memeInfo.has(id)) memeInfo.set(id, api('meme-info', { id }).catch(e => { memeInfo.delete(id); throw e; })); return memeInfo.get(id); };
async function wearSticker(k, name, i = 0) { // 把貼圖放到字卡上
  const a = await stickerArt(name); if (!a) return false; await img(a.src); const w = a.full ? W : CATS[name] ? 520 * Math.min(1, a.w / a.h) : 380, h = w * a.h / a.w; k.images.push({ src: a.src, x: a.full ? 0 : Math.round((isFun(k) ? 960 : 1500) - w / 2 + i * 40), y: a.full ? 0 : Math.round((isFun(k) ? 430 : 300) - h / 2 + i * 40), w, r: a.h / a.w, mo: a.mo, at: 0 }); return true;
}
async function wearMeme(k, item) {
  const d = await infoOf(item.id), asp = d.w * d.box[2] / (d.h * d.box[3]); await img(d.thumb); let w, x, y;
  if (d.key && d.w / d.h > 1.5 && d.box[3] > .7 && (d.box[2] > .8 || d.box[2] > .4 && Math.abs(d.box[0] + d.box[2] / 2 - .5) < .06)) { w = W * d.box[2]; x = W * d.box[0]; y = H * d.box[1]; } // 彩帶、爆炸這種滿版的照原位置
  else { w = Math.min(d.key ? 900 : 860, (d.key ? 640 : 520) * asp); const h = w / asp; x = d.key && d.box[0] < .02 ? 0 : 120; y = d.key && d.box[1] + d.box[3] > .97 ? H - h : 820 - h; } // 從畫面底部伸出來的貼齊下緣
  k.nm = item.name; k.images = [{ src: d.thumb, x: Math.round(x), y: Math.round(y), w: Math.round(w), r: 1 / asp, at: 0, meme: 1 }]; k.meme = { id: item.id, t0: 0, loop: false, vol: 1, in: 'pop', out: 'pop', sim: d.sim, key: d.key, box: d.box, dur: d.dur, audio: d.audio }; k.len = Math.round(Math.min(k.len || 6, d.dur) * 10) / 10; return true;
}
async function dress(k) { // 只有名字的貼圖、迷因卡，補上圖
  if (!isFun(k) || k.images.length) return true; try {
    if (k.style === 'stick') { const n = findSticker(k.nm); if (!n) return false; k.nm = n; if (!clean(k.text) && CATS[n]) k.text = CATS[n][2]; return await wearSticker(k, n); }
    const l = memeItems || await loadMemes(), q = k.nm.toLowerCase(), m = l.find(x => x.kind === 'video' && x.name.toLowerCase() === q) || l.find(x => x.kind === 'video' && (x.name.toLowerCase().includes(q) || q.includes(x.name.toLowerCase()))); return m ? await wearMeme(k, m) : false;
  } catch { return false; }
}
async function dressAll(l) { const out = []; for (const k of l) if (await dress(k)) out.push(k); return out; }
async function addFun(fn, style, name) {
  const to = $('stkTo').value === 'card' && style === 'stick' && cards[sel]; let k = cards[sel];
  if (!to) { k = newCard(style, CATS[name]?.[2] || '', { nm: name, len: style === 'stick' ? 2 : 0 }); if (await fn(k) === false) return; cards.splice(cards.length ? sel + 1 : 0, 0, k); $('stk').close(); select(cards.indexOf(k), true); await render(); figOf(k).scrollIntoView({ block: 'nearest' }); tell(style === 'meme' ? '迷因放好了。按「播放」看去背效果，拖曳移動位置。' : '貼圖放好了。直接拖到別張字卡上，就會合在一起。'); }
  else { await fn(k); overlay(k); $('stk').close(); tell('貼圖加到字卡上了。'); } queueSave();
}
const guard4 = fn => async (...a) => { try { return await fn(...a); } catch (e) { $('stkMsg').textContent = e.message; } };
function stopHover() { if (hover) { hover.pause(); hover.removeAttribute('src'); hover = null; } }
function stkTile(g, name, onclick) { const d = document.createElement('div'), b = document.createElement('button'), v = newCanvas(240, 156), s = document.createElement('span'); d.className = 'stk'; s.textContent = name; b.append(v, s); b.title = name; b.onclick = guard4(onclick); const mini = document.createElement('div'); mini.className = 'mini'; d.append(b, mini); g.append(d); return { d, v, mini, btn: (t, fn) => { const x = document.createElement('button'); x.textContent = t; x.ariaLabel = t + '：' + name; x.onclick = guard4(fn); mini.append(x); return x; } }; }
const fitDraw = (v, im, w, h) => { const c = v.getContext('2d'), s = Math.min(v.width / w, v.height / h); c.clearRect(0, 0, v.width, v.height); c.drawImage(im, (v.width - w * s) / 2, (v.height - h * s) / 2, w * s, h * s); };
function playTile(v, id, d, loud) { // 迷因在格子裡直接去背播放
  stopHover(); const e = hover = document.createElement('video'); e.src = `/meme/${id}?k=${encodeURIComponent(TOKEN)}`; e.muted = !loud; e.volume = Math.min(1, .6); e.play().catch(() => {}); const step = () => { if (hover !== e) return; if (e.readyState > 1) { const k = keyed(e, d, d.sim, 240); fitDraw(v, k, k.width, k.height); } if (!e.ended) requestAnimationFrame(step); }; step();
}
async function showStk() {
  const me = ++stkRun, g = $('stkGrid'), kind = $('stkKind').value, q = $('stkFind').value.trim().toLowerCase(), hit = n => !q || n.toLowerCase().includes(q), sect = (n, l) => { const h = document.createElement('h3'); h.textContent = n; g.append(h); return l; }; g.replaceChildren(); $('stkMsg').textContent = '點一下就放進影片。滑鼠移到迷因上會播放，按 ▶ 有聲音。'; if (!$('stk').open) $('stk').showModal();
  for (const [t, title, names] of [['cat', '貓貓表情', Object.keys(CATS)], ['sym', '綜藝符號', Object.keys(SYMS)]]) { if (kind && kind !== t) continue; const l = names.filter(hit); if (!l.length) continue; sect(title); for (const n of l) { const x = stkTile(g, n, () => addFun(k => wearSticker(k, n), 'stick', n)); stickerArt(n).then(async a => fitDraw(x.v, await img(a.src), a.w, a.h)); } }
  const items = memeItems || await loadMemes(), jobs = []; if (me !== stkRun) return;
  for (const [t, title] of [['video', '我的迷因影片'], ['image', '我的圖片'], ['audio', '我的音檔']]) {
    if (kind && kind !== t) continue; const l = items.filter(m => m.kind === t && hit(m.name + m.group)); if (!l.length && (t !== 'video' || q)) continue; sect(title); if (!l.length) emptyNote(g, '還沒有。按「換迷因資料夾」，貼上放迷因的資料夾路徑。');
    for (const m of l) {
      const x = stkTile(g, m.name, t === 'audio' ? () => takeSound(m) : t === 'image' ? async () => { const { src } = await api('meme-image', { id: m.id }), im = await img(src); await addFun(k => { const w = Math.min(700, im.width, 620 * im.width / im.height); k.images.push({ src, x: Math.round(960 - w / 2), y: Math.round(430 - w * im.height / im.width / 2), w: Math.round(w), r: im.height / im.width, mo: '', at: 0 }); }, 'stick', m.name); } : () => addFun(k => wearMeme(k, m), 'meme', m.name));
      if (t === 'audio') { const c = x.v.getContext('2d'); c.font = '64px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#c9a96b'; c.fillText('♪', 120, 100); x.d.firstChild.title = '放進我的音效'; continue; }
      if (t === 'image') { jobs.push(async () => { const im = await img((await api('meme-image', { id: m.id })).src); fitDraw(x.v, im, im.width, im.height); }); continue; }
      let d = null; jobs.push(async () => { d = await infoOf(m.id); const im = await img(d.thumb); fitDraw(x.v, im, im.width, im.height); }); let over = false; x.d.onmouseenter = guard4(async () => { over = true; d = d || await infoOf(m.id); if (over) playTile(x.v, m.id, d); }); x.d.onmouseleave = async () => { over = false; if (hover && d) { stopHover(); const im = await img(d.thumb); fitDraw(x.v, im, im.width, im.height); } };
      x.btn('▶', async () => playTile(x.v, m.id, d = d || await infoOf(m.id), true)); x.btn('只拿聲音', () => takeSound(m));
    }
  }
  let left = jobs.length; const run2 = async () => { while (jobs.length && me === stkRun) { try { await jobs.shift()(); } catch {} left--; if (me === stkRun && $('stk').open) $('stkMsg').textContent = left > 0 ? `讀取你的素材中，還有 ${left} 個…（第一次比較久，之後就很快）` : '點一下就放進影片。滑鼠移到迷因上會播放，按 ▶ 有聲音。'; } }; run2(); run2();
}
async function takeSound(m) { const r = await api('meme-sound', { id: m.id }); await hear('my:' + r.name); $('stkMsg').textContent = `「${soundName('my:' + r.name)}」放進「我的音效」了，在挑音效那邊就能選。`; }
$('stkOpen').onclick = guard(showStk); $('stkClose').onclick = () => $('stk').close(); $('stk').onclose = () => { stkRun++; stopHover(); hush(); }; $('stkKind').onchange = $('stkFind').oninput = guard4(showStk);
$('memeDir').onclick = guard4(async () => { const old = (memeItems?.folders || [])[0] || '', p = $('stkMsg'), i = document.createElement('input'), b = document.createElement('button'); i.value = old; i.style.width = '60%'; i.ariaLabel = '迷因資料夾的完整路徑'; b.textContent = '用這個資料夾'; b.onclick = guard4(async () => { memeInfo.clear(); await loadMemes(i.value); await showStk(); }); p.replaceChildren('資料夾路徑：', i, ' ', b); i.focus(); });
async function playMeme(k) { // 預覽：即時去背，位置和進退場跟輸出一致
  clearTimeout(timer); await render(); const me = playing, f = figOf(k), m = k.meme, im = k.images[0], len = Math.max(.4, k.len || Math.min(6, m.dur - m.t0)), v = newCanvas(960, 540), c = v.getContext('2d'), cap = newCanvas(1, 1); if (!memeItems) await loadMemes(); if (clean(k.text)) await drawCard(cap, parsed(k), { ...await options(k), images: [] });
  const e = document.createElement('video'); e.src = `/meme/${m.id}?k=${encodeURIComponent(TOKEN)}`; e.loop = m.loop; e.volume = Math.min(1, m.vol * .6); await new Promise((ok, no) => { e.onloadeddata = ok; e.onerror = () => no(new Error('找不到這個迷因檔，可能已經移動或改名。')); }); e.currentTime = m.t0; if (me !== playing) return;
  f.classList.add('playing'); f.querySelector('canvas').replaceWith(v); await e.play().catch(() => { e.muted = true; return e.play(); }); const t0 = performance.now(), h = im.w * im.r;
  const step = now => { const t = (now - t0) / 1000; if (me !== playing || t >= len) { e.pause(); if (me === playing) guard(render)(); return; } const p = memePose(m, len, Math.max(0, t), im.x, im.y, im.w, h); c.setTransform(.5, 0, 0, .5, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); if (!e.ended) { c.globalAlpha = p.o; c.drawImage(keyed(e, m, m.sim), p.x, p.y, p.w, p.h); } c.globalAlpha = 1; if (cap.width > 1 && t > .1) c.drawImage(cap, 0, 0); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// 做成達文西時間軸
$('mkLine').onclick = guard(async () => {
  const seen = new Set(), clips = []; for (const k of cards) if (k.t != null && k.no) for (const f of ['mov', 'green', 'view', 'black']) { const d = made[f + '|' + fname(k)]; if (d?.dur && !seen.has(k.id)) { seen.add(k.id); clips.push({ path: d.path, t: k.t, dur: d.dur, audio: d.audio }); } }
  const all = cards.filter(k => k.t != null).length; if (!clips.length) throw new Error(all ? '先按「全部輸出影片」，再做時間軸。' : '從字幕產生的字卡才有時間，這裡沒有可以排的。');
  const r = await api('timeline', {}, JSON.stringify({ project: project(), fps: +$('fps').value, clips })); tell(`時間軸做好了，排了 ${r.count} 張${clips.length < all ? `（還有 ${all - clips.length} 張沒輸出影片）` : ''}：${r.path}\n達文西：檔案 → 匯入 → 時間軸，選這個檔，再把整排字卡複製到你的時間軸。`);
});

const move = d => { const j = sel + d; if (j < 0 || j >= cards.length) return; [cards[sel], cards[j]] = [cards[j], cards[sel]]; select(j, true); changed(); };
$('mvUp').onclick = () => move(-1); $('mvDown').onclick = () => move(1);
$('dup').onclick = () => { const k = cards[sel]; cards.splice(sel + 1, 0, { ...k, id: ++seq, no: 0, box: k.box && { ...k.box }, meme: k.meme && { ...k.meme }, icons: [...k.icons], images: k.images.map(m => ({ ...m })) }); select(sel + 1, true); changed(); };
let trash; $('del').onclick = () => dropCard(sel);
function dropCard(i) { trash = [i, cards.splice(i, 1)[0]]; if (i < sel) sel--; select(Math.min(sel, cards.length - 1), true); changed(); tell('已刪除「' + titleOf(trash[1]) + '」。'); const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = () => { cards.splice(trash[0], 0, trash[1]); select(trash[0], true); changed(); tell(''); }; $('msg').append(' ', b); }

$('bulkOpen').onclick = () => { $('bulkText').value = toText(); $('bulk').showModal(); }; $('bulkCancel').onclick = () => $('bulk').close();
$('bulkOk').onclick = guard(async () => { const sub = parseSrt($('bulkText').value); if (sub.length > 1) { srt = { name: '貼上的字幕', cues: sub.map(c => [Math.round(c.t * 10) / 10, c.text]), cand: [] }; $('bulk').close(); queueSave(); await loadAi(); sayHow(); const w = showSrt(); srtSay('這是字幕檔，已經幫你讀進來了。按「一鍵產生整支影片的字卡」。'); return w; } // 整份 SRT 貼錯地方
  const before = new Set(cards.map(k => k.id)), old = [...cards]; cards = fromText($('bulkText').value).map(n => { const i = old.findIndex(o => titleOf(o) === titleOf(n)); if (i < 0) return n; const o = old.splice(i, 1)[0]; return { ...o, t: n.t ?? o.t, style: n.style, text: n.text, nm: n.nm, ...(o.style === n.style ? {} : { box: null }) }; }); $('bulk').close(); cards = await dressAll(cards); const fresh = cards.filter(k => !k.vs && !k.va && !before.has(k.id) && !isFun(k)); if (fresh.length > 5) fresh.forEach((k, i) => { shake(k); k.va = i % INK_VARS.length; }); select(0, true); changed(); });

async function play(k) {
  if (busy) return; if (k.style === 'meme') return playMeme(k); clearTimeout(timer); await render(); const me = playing, f = figOf(k), A = await makeAnim(parsed(k), await options(k)), v = newCanvas(VW, VH), c = v.getContext('2d');
  const sound = await soundFor(A, k); if (me !== playing) return;
  f.classList.add('playing'); f.querySelector('canvas').replaceWith(v); playSound(sound); const t0 = performance.now();
  const step = now => { if (me !== playing) return; const t = Math.max(0, now - t0) / 1000; if (t >= A.dur) return guard(render)(); drawFrame(c, A, t); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ── 輸出 ──
const FMT = { mov: '', webm: '背景透明、檔案小，可以直接當 OBS 的媒體來源。達文西請用 MOV。', green: 'MP4 沒有透明度，所以用綠幕。紀錄片、油墨這類半透明的風格去背後邊緣會帶綠，建議用 MOV。', view: '字卡直接疊在「更多設定」裡的預覽背景上，適合單獨貼到社群。', black: '適合全螢幕段落卡。' };
const showFmt = () => { $('fmtTip').textContent = FMT[$('format').value]; }; $('format').addEventListener('input', showFmt);
// 檔名編號照輸出的先後：同一張、同標題再輸出就沿用原號碼（會覆蓋），標題改了就是新的一張、給新號碼
const number = k => { if (!k.no || k.noT !== titleOf(k)) { k.no = nextNo++; k.noT = titleOf(k); } };
const fname = k => String(k.no).padStart(3, '0') + '_' + (k.t == null ? '' : `${k.t / 60 | 0}分${String(Math.round(k.t) % 60).padStart(2, '0')}秒_`) + titleOf(k);
async function stamp(k, kind) { // 會影響成品的東西全部算進去，有一點不同就要重做
  const o = await options(k), { bg, head, icons, images, ...rest } = o, fmt = kind === 'png' ? 'png' : $('format').value;
  const s = JSON.stringify([$('ver').textContent, project(), $('out').value, fname(k), fmt, k.style, k.look, k.z2, k.va, k.vs, k.box, k.opt, clean(k.text), k.icons, k.images, k.meme, k.len, rest, customBg, kind === 'png' ? 0 : [$('fps').value, $('sfx').checked ? [$('gain').value, ...Object.keys(SIDES).map(q => pickOf(k, q))] : 0, fmt === 'view' ? viewBg : 0]]);
  return [fmt + '|' + fname(k), [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('')];
}
async function batch(list, kind, all) {
  if (busy) return; if (!list.length) return tell('先新增一張字卡。', true);
  if (kind === 'video' && $('format').value === 'view' && !viewBg) return tell('先在「更多設定」按「換預覽背景」選一張圖。', true);
  clearTimeout(timer); await render(); busy = true; stop = false; const P = project(), t0 = Date.now(); let done = 0, skipped = 0, last = {}; const renamed = [];
  const lockUi = b => { document.querySelectorAll('#allMov,#allPng,.sv,.mv,.pv,#updGo').forEach(x => x.disabled = b); $('bar').hidden = $('stop').hidden = !b; };
  lockUi(true);
  try {
    list.forEach(number); const marks = new Map(); for (const k of list) marks.set(k, await stamp(k, kind));
    if (all && $('onlyNew').checked) {
      const same = list.filter(k => made[marks.get(k)[0]]?.sig === marks.get(k)[1]), there = same.length ? (await api('exists', {}, JSON.stringify(same.map(k => made[marks.get(k)[0]].path)))).found : [];
      const skip = same.filter((k, i) => there[i]); skipped = skip.length; list = list.filter(k => !skip.includes(k));
      if (!list.length) return tell('全部都輸出過，也沒有改動。要重做的話，取消勾選「沒改過的字卡不重新輸出」。');
    }
    for (const k of list) {
      const o = await options(k), at = p => { $('bar').value = (done + p) / list.length; }; tell(`輸出 ${done + 1}／${list.length}：${titleOf(k)}`); at(0);
      if (kind === 'png') { const v = newCanvas(1, 1); await drawCard(v, parsed(k), o); last = await api('png', { project: P, name: fname(k) }, await new Promise(r => v.toBlob(r, 'image/png'))); }
      else last = await movie(k, o, P, at);
      if (last.renamed) renamed.push(last.renamed);
      if (stop) break; made[marks.get(k)[0]] = { sig: marks.get(k)[1], path: last.path, dur: last.dur, audio: last.audio, t: k.t }; queueSave(); done++;
    }
    tell(stop ? `已停止，完成 ${done} 張。` : `完成 ${done} 張${skipped ? `（另外 ${skipped} 張沒改過，沿用舊檔）` : ''}，用了 ${Math.max(1, Math.round((Date.now() - t0) / 1000))} 秒。${list.length === 1 && !skipped ? last.path : '按「打開輸出資料夾」就看得到。'}${renamed.length ? `\n舊檔正在被達文西或播放器使用，不能覆蓋，所以另存成：${renamed.join('、')}` : ''}`);
  } finally { busy = false; lockUi(false); label(); }
}
async function movieMeme(k, P) { // 迷因交給 ffmpeg 去背和合成，這裡只準備文字和背景
  const fmt = $('format').value, m = k.meme, im = k.images[0], fps = +$('fps').value, len = Math.max(.4, k.len || Math.min(6, m.dur - m.t0)), v = newCanvas(1, 1); let back = '', cap = '';
  if (clean(k.text)) { await drawCard(v, parsed(k), { ...await options(k), images: [] }); cap = v.toDataURL('image/png'); }
  if (fmt !== 'mov' && fmt !== 'webm') { const b = newCanvas(VW, VH), c = b.getContext('2d'); c.fillStyle = fmt === 'green' ? '#00ff00' : '#000'; c.fillRect(0, 0, VW, VH); if (fmt === 'view') c.drawImage(await img(viewBg), 0, 0, VW, VH); back = b.toDataURL('image/png'); }
  const r = await api('meme-render', {}, JSON.stringify({ ...m, project: P, name: fname(k), x: im.x, y: im.y, w: im.w, len: m.loop ? len : Math.min(len, m.dur - m.t0), fps, kind: fmt === 'mov' || fmt === 'webm' ? fmt : 'mp4', back, cap }));
  return { ...r, dur: m.loop ? len : Math.min(len, m.dur - m.t0), audio: m.audio && m.vol > 0 };
}
async function movie(k, o, P, at) {
  if (k.style === 'meme') return movieMeme(k, P);
  const fmt = $('format').value, fps = +$('fps').value, A = await makeAnim(parsed(k), o), v = newCanvas(VW, VH), c = v.getContext('2d', { willReadFrequently: true }), n = Math.round(A.dur * fps);
  const under = fmt === 'mov' || fmt === 'webm' ? null : newCanvas(VW, VH), u = under?.getContext('2d', { willReadFrequently: true }), back = fmt === 'view' ? await img(viewBg) : null;
  const sound = await soundFor(A, k), audio = sound ? (await api('sound', {}, wavBytes(sound, Math.round(n / fps * SR)))).id : '';
  const { id } = await api('render-start', { project: P, name: fname(k), fps, w: VW, h: VH, kind: fmt === 'mov' || fmt === 'webm' ? fmt : 'mp4', audio });
  try {
    let wait = Promise.resolve(); // 一邊畫下一格一邊送上一格
    for (let f = 0, same = 1; f < n && !stop; f += same) {
      same = 1; while (same < 30 && f + same < n && f / fps >= A.still[0] && (f + same) / fps < A.still[1]) same++; // 停留段每格都一樣，畫一次就好
      drawFrame(c, A, f / fps); let src = c;
      if (u) { if (back) u.drawImage(back, 0, 0, VW, VH); else { u.fillStyle = fmt === 'green' ? '#00ff00' : '#000'; u.fillRect(0, 0, VW, VH); } u.drawImage(v, 0, 0); src = u; }
      const d = src.getImageData(0, 0, VW, VH).data.buffer; await wait; wait = api('frame', { id, n: same }, d); wait.catch(() => {}); at(f / n);
      if (same > 1 || f % 4 === 0) await new Promise(r => setTimeout(r));
    }
    await wait;
  } catch (e) { await api('render-cancel', { id }).catch(() => {}); throw e; }
  return { ...await api(stop ? 'render-cancel' : 'render-end', { id }), dur: n / fps, audio: !!sound };
}

// 預覽時墊在字卡後面的遊戲截圖
function setView(src) { viewBg = src; const t = $('viewCss') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'viewCss' })); t.textContent = src ? `.view{background:url("${src}") center/cover}` : ''; }

// ── 專案 ──
async function save() {
  const me = cards.find(k => k.style === 'subs' && !/^頻道名稱/.test(k.text) && k.text.trim()), ch = me && { name: me.text.split('\n')[0].trim(), icons: me.icons.slice(0, 1) }; if (ch && JSON.stringify(ch) !== JSON.stringify(fav.channel)) { fav.channel = ch; await saveFav(); }
  const d = { rev: REV, nextNo, srt, cards, customBg, viewBg, sweep: $('sweep').checked, flicker: $('flicker').checked, pulse: $('pulse').checked, made, sfxOn: $('sfx').checked, slots }; FIELDS.forEach(f => d[f] = $(f).value);
  const r = await api('project-save', { name: project() }, JSON.stringify(d));
  if (![...$('open').options].some(o => o.value === r.name)) $('open').add(new Option(r.name, r.name), 1);
  await api('settings', {}, JSON.stringify({ last: r.name }));
}
async function openProject(name) {
  const d = await api('project-load', { name });
  FIELDS.forEach(f => { if (d[f] != null) $(f).value = d[f]; if (!$(f).value && $(f).options) $(f).selectedIndex = 0; }); $('sweep').checked = !!d.sweep; $('flicker').checked = !!d.flicker; $('hold').value = d.hold || 'still'; $('pulse').checked = !!d.pulse; made = d.made || {}; nextNo = d.nextNo || 1; srt = d.srt || { name: '', cues: [], cand: [] }; slots = { in: '', item: '', out: '', ...d.slots }; $('sfx').checked = !!d.sfxOn; if (d.gain == null) $('gain').value = 100;
  for (const q of ['in', 'out']) if (d.snd?.[q]) try { slots[q] = 'my:' + await uploadSound(d.snd[q].name, await bytesOf(d.snd[q].data)); } catch {} // v0.4 存在專案裡的音檔搬到「我的音效」
  setView(d.viewBg || ''); customBg = d.cards ? d.customBg || '' : '';
  if (d.cards) cards = d.cards.map(k => newCard(k.style, d.rev >= REV ? k.text : upText(k.style, k.text), { z2: k.z2 || 1, va: k.va || 0, vs: k.vs || 0, side: k.side || '', len: k.len || 0, nm: k.nm || '', box: k.box || null, opt: k.opt || '', chk: !!k.chk, meme: k.meme || null, t: k.t ?? null, no: k.no || 0, noT: k.noT || '', look: k.look || '', moveIn: k.moveIn || '', moveOut: k.moveOut || '', sndIn: k.sndIn || '', sndItem: k.sndItem || '', sndOut: k.sndOut || '', icons: k.icons || [], images: k.images || [] }));
  else { cards = fromText(d.text || ''); for (const k of cards) k.icons = d.icons?.[clean(k.text).split('\n')[0]] || []; } // v0.1 的舊專案
  $('project').value = name; selIm = null; showFmt(); select(0, true); await render();
}

// ── 更新 ──
let info;
async function checkUpdate(silent, skip) {
  try {
    info = await api('update-check');
    if (info.newer && !(silent && skip === info.version)) { $('upd').querySelector('span').textContent = `新版本 v${info.version} 已推出。${info.notes || ''}`; $('upd').hidden = false; }
    else if (!silent) tell(`已經是最新版（v${info.local}）。`);
  } catch { if (!silent) tell('連不上 GitHub，晚點再試。', true); }
}
$('updCheck').onclick = () => checkUpdate(false); $('updLater').onclick = () => $('upd').hidden = true;
$('updSkip').onclick = guard(async () => { await api('settings', {}, JSON.stringify({ skip: info.version })); $('upd').hidden = true; });
$('updGo').onclick = guard(async () => {
  if (busy) return tell('輸出完再更新。', true);
  $('updGo').disabled = true; $('upd').querySelector('span').textContent = '更新中，請不要關閉視窗…';
  try { clearTimeout(saver); await save(); await api('update-apply'); await api('restart'); }
  catch (e) { $('updGo').disabled = false; $('upd').querySelector('span').textContent = '更新失敗，檔案沒有完整更新時可以雙擊「手動更新.bat」。'; throw e; }
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); try { const v = await (await fetch('/ping')).json(); if (v.version === info.version) return location.reload(); } catch {} }
  tell('已更新，請關掉視窗重新開啟。');
});

// ── 其他事件 ──
FIELDS.forEach(f => $(f).addEventListener('input', changed)); $('sweep').onchange = $('flicker').onchange = $('pulse').onchange = queueSave; $('project').onchange = queueSave;
$('open').onchange = guard(async e => { const n = e.target.value; e.target.value = ''; if (!n || busy) return; clearTimeout(saver); await save(); await openProject(n); tell('已開啟「' + n + '」。'); });
$('viewPick').onclick = () => $('viewFile').click(); $('viewReset').onclick = () => { setView(''); queueSave(); }; $('bgPick').onclick = () => $('bgFile').click(); $('bgReset').onclick = () => { customBg = ''; changed(); };
$('viewFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { setView(await shrink(f, 1920, 1080, true)); queueSave(); } });
$('bgFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { customBg = await shrink(f, 1920, 1080, true); changed(); } });
$('allMov').onclick = guard(() => batch([...cards], 'video', true)); $('allPng').onclick = guard(() => batch([...cards], 'png', true));
$('stop').onclick = () => { stop = true; }; $('folder').onclick = guard(() => api('open-folder', { project: project() }));
$('out').onchange = guard(async () => { $('out').value = (await api('settings', {}, JSON.stringify({ out: $('out').value }))).out; tell('輸出資料夾已更新。'); });
$('prompt').onclick = guard(async () => {
  await navigator.clipboard.writeText(`請從下面的講稿或字幕挑出最值得上字卡的 5 到 10 個地方，照這個格式輸出純文字，每張之間空一行，不要加其他說明：

[直] 標題（最多 6 字，放畫面旁邊的整理卡，2 到 4 點）
重點（最多 5 字）：說明（最多 20 字，最重要的詞用 *星號* 包起來）

[橫] 標題（最多 6 字，全螢幕段落卡，3 到 4 點）
重點：說明

[大字] 吐槽或驚嘆（最多 8 字）
第二行（可省略）

[條] 段落標題（最多 10 字）
補充一句（可省略）

數值和遊戲名詞照講稿寫，不要自己補。講稿如下：
`); $('prompt').textContent = '已複製，貼給 Claude 再接上講稿'; });

const FIRST = `[直] 裝備選擇
武器優先：開荒傷害*跟著武器走*，看到更好的就換
抗性補滿：火冰電先頂到 *75%*，再來談輸出
鞋子跑速：沒有跑速的鞋子*直接丟*
生命別漏：每件防具盡量都帶一條生命

[橫] 開荒三件事
先換武器：傷害卡住先看武器，*不要先怪流派*
再補抗性：進輿圖前火冰電都到 *75%*
最後才存錢：留一點通貨應急，*別全砸一件*

[大字] 0 門檻賺錢
打得贏就能賺

[條] 第一步：先看武器
傷害卡住，八成是武器太舊`;
guard(async () => {
  new EventSource('/alive'); showFmt();
  const s = await api('state'); $('ver').textContent = 'v' + s.version; $('out').value = s.out;
  fav = { ...fav, ...await api('fav-load') }; if (!(fav.rev >= REV)) { fav.cards = fav.cards.map(x => ({ ...x, text: upText(x.style, x.text) })); fav.rev = REV; if (fav.cards.length) await saveFav(); } fillPickers();
  srtMix = mixOf(s.settings.srtMix); s.projects.forEach(n => $('open').add(new Option(n, n)));
  if (s.settings.last && s.projects.includes(s.settings.last)) await openProject(s.settings.last); else { cards = fromText(FIRST); select(0, true); await render(); tell('這是範例，點右邊的字卡就能改。'); }
  loaded = true; if (!s.ffmpeg) tell('找不到 ffmpeg，目前只能存 PNG。重新雙擊「一鍵安裝並啟動.bat」就會安裝。', true);
  checkUpdate(true, s.settings.skip); document.body.dataset.ready = 1;
})();
