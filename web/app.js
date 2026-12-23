const $ = i => document.getElementById(i), right = $('right');
const FIELDS = ['look', 'side', 'dur', 'fps', 'popfont', 'moveIn', 'moveOut', 'speed', 'blur', 'format', 'hold', 'gain']; // 跟著專案存
const TAG_OF = Object.fromEntries(Object.entries(TAGS).map(([a, b]) => [b, a]));
let cards = [], sel = 0, selIm = null, customBg = '', viewBg = '', bgImg, bgUrl, headImg, run = 0, timer, saver, target, busy = false, stop = false, playing = 0, loaded = false, seq = 0;
let fav = { looks: [], moves: [], cards: [], sounds: [] }, slots = { in: '', item: '', out: '' }, made = {}, nextNo = 1, srt = { name: '', cues: [], cand: [] }; // 我的最愛（所有專案共用）；整支影片的音效、上次輸出紀錄（跟著專案）

function tell(s, bad) { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; }
async function api(name, q = {}, body = '') {
  let r;
  try { r = await fetch('/api/' + name + '?' + new URLSearchParams(q), { method: 'POST', headers: { 'X-Token': TOKEN }, body }); }
  catch { throw new Error('連不到字卡工坊，請關掉視窗重新開啟。'); }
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
const newCard = (style, text, o = {}) => ({ id: ++seq, style, look: '', moveIn: '', moveOut: '', sndIn: '', sndItem: '', sndOut: '', z2: 1, va: 0, vs: 0, side: '', t: null, no: 0, noT: '', text, icons: [], images: [], ...o });
const clean = t => t.replace(/\n[ \t　]*\n\s*/g, '\n\n').trim(); // 空好幾行也只算一次
const parsed = k => ({ ...readCard(clean(k.text) || (k.style === 'image' ? '圖片' : ' ')), style: k.style, look: k.look, z2: k.z2, va: k.va, vs: k.vs });
const titleOf = k => plain(clean(k.text).split('\n')[0] || '') || NAMES[k.style];
const toText = () => cards.map(k => { const [t, ...l] = clean(k.text).split('\n'); return `[${TAG_OF[k.style]}${k.t == null ? '' : ' ' + clock(k.t)}] ${t}` + (l.length ? (isList(k.style) ? '\n\n' : '\n') + l.join('\n').trim() : ''); }).join('\n\n');
const fromText = t => parseCards(t, 'panel').map(p => newCard(p.style, p.text, { t: p.t ?? null }));
const REV = 2, upText = (style, text) => isList(style) ? eachLine(style, text) : text; // v0.5 以前一行就是一個重點，補上空行
const canIcon = k => k.style === 'panel' || k.style === 'wide';

async function options(k) {
  const src = customBg || BG; if (src !== bgUrl) { bgImg = await loadImg(src); bgUrl = src; } headImg = headImg || await loadImg(HEAD);
  return { bg: bgImg, head: headImg, look: $('look').value, popFont: $('popfont').value.trim().replace(/["\\]/g, ''), side: k.side || $('side').value, sweep: $('sweep').checked, flicker: $('flicker').checked, hold: $('hold').value, pulse: $('pulse').checked,
    dur: Math.max(2, Math.min(20, +$('dur').value || 5)), moveIn: k.moveIn || $('moveIn').value, moveOut: k.moveOut || $('moveOut').value, speed: +$('speed').value, blur: +$('blur').value,
    icons: canIcon(k) ? await Promise.all(k.icons.map(img)) : [], images: await Promise.all(k.images.map(async m => ({ ...m, img: await img(m.src) }))) };
}

// ── 預覽 ──
function figure(k) {
  const f = document.createElement('figure'); f.dataset.id = k.id;
  f.innerHTML = '<div class="view"><canvas></canvas></div><figcaption><span></span><button class="pv">播放</button><button class="ad">放圖片</button><button class="ic">重點圖示</button><button class="zm">放大</button><button class="fv" aria-pressed="false">收藏</button><button class="sv">存 PNG</button><button class="mv">存影片</button><div class="imbar" hidden></div></figcaption>';
  const card = () => cards.find(c => c.id === k.id), on = (c, fn) => f.querySelector(c).onclick = guard(fn);
  f.addEventListener('pointerdown', () => select(cards.indexOf(card())), true);
  on('.pv', () => play(card())); on('.sv', () => batch([card()], 'png')); on('.mv', () => batch([card()], 'video'));
  on('.ad', () => { target = { card: card() }; $('pick').click(); });
  on('.ic', () => { const c = card(); if (c.icons.length) { c.icons = []; changed(); } else { target = { card: c, icon: true }; $('pick').click(); } });
  on('.fv', async () => {
    const c = card(), same = fav.cards.findIndex(x => x.text === c.text && x.style === c.style && x.look === (c.look || $('look').value));
    if (same >= 0) { fav.cards.splice(same, 1); tell('已從「我的字卡」移除。'); }
    else { fav.cards.unshift({ style: c.style, text: c.text, look: c.look || $('look').value, moveIn: c.moveIn || $('moveIn').value, moveOut: c.moveOut || $('moveOut').value, sndIn: c.sndIn, sndItem: c.sndItem, sndOut: c.sndOut, z2: c.z2, va: c.va, vs: c.vs, side: c.side, icons: c.icons, images: c.images.map(m => ({ ...m })) }); tell('已收藏「' + titleOf(c) + '」，在右下角「我的字卡」就能拿來用。'); }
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
  for (const k of [...cards]) {
    const f = figOf(k), cv = newCanvas(1, 1); if (!f) continue;
    await drawCard(cv, parsed(k), { ...await options(k), images: [] }); if (me !== run) return; // 圖片用可拖的圖層顯示
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', titleOf(k)); f.classList.remove('playing');
    f.querySelector('canvas').replaceWith(cv); label();
    const b = f.querySelector('.ic'); b.hidden = !canIcon(k); b.textContent = k.icons.length ? '移除重點圖示' : '重點圖示'; overlay(k);
  }
  favMarks();
}
const label = () => cards.forEach((k, i) => { const e = figOf(k)?.querySelector('span'); if (e) e.textContent = `${i + 1}　${NAMES[k.style]}　${titleOf(k)}${k.t == null ? '' : '　' + clock(k.t)}${k.no && k.noT === titleOf(k) ? '　已輸出 ' + String(k.no).padStart(3, '0') : ''}`; });
const favMarks = () => cards.forEach(c => { const b = figOf(c)?.querySelector('.fv'); if (b) { const on = fav.cards.some(x => x.text === c.text && x.style === c.style && x.look === (c.look || $('look').value)); b.setAttribute('aria-pressed', on); b.textContent = on ? '已收藏' : '收藏'; } });
const saveFav = () => api('fav-save', {}, JSON.stringify(fav));
const mark = () => { for (const f of right.children) f.classList.toggle('on', !!cards[sel] && f.dataset.id == cards[sel].id); };
const queueSave = () => { if (loaded) { clearTimeout(saver); saver = setTimeout(guard(save), 900); } };
function changed() { clearTimeout(timer); timer = setTimeout(guard(render), 180); queueSave(); }

// ── 可拖曳的圖片 ──
function overlay(k) {
  const f = figOf(k); if (!f) return; const v = f.querySelector('.view'); v.querySelectorAll('.im').forEach(x => x.remove());
  for (const m of k.images) {
    const d = document.createElement('div'), im = new Image(); im.src = m.src; im.alt = ''; d.className = 'im' + (m === selIm ? ' sel' : ''); d.tabIndex = 0; d.append(im, document.createElement('b'));
    const put = () => { d.style.left = m.x / W * 100 + '%'; d.style.top = m.y / H * 100 + '%'; d.style.width = m.w / W * 100 + '%'; }; put();
    d.onpointerdown = e => {
      e.preventDefault(); d.setPointerCapture(e.pointerId); selIm = m; v.querySelectorAll('.im').forEach(x => x.classList.toggle('sel', x === d)); d.focus({ preventScroll: true }); imbar(k);
      const s = W / v.getBoundingClientRect().width, x0 = e.clientX, y0 = e.clientY, o = { ...m }, size = e.target.tagName === 'B';
      d.onpointermove = q => { const dx = (q.clientX - x0) * s, dy = (q.clientY - y0) * s; if (size) m.w = Math.max(30, Math.round(o.w + dx)); else { m.x = Math.round(o.x + dx); m.y = Math.round(o.y + dy); } put(); };
      d.onpointerup = d.onpointercancel = () => { d.onpointermove = null; queueSave(); };
    };
    d.onkeydown = e => {
      const n = e.shiftKey ? 40 : 5, a = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key];
      if (a) { e.preventDefault(); m.x += a[0]; m.y += a[1]; put(); queueSave(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeIm(k, m); }
    };
    v.append(d);
  }
  imbar(k);
}
function removeIm(k, m) { k.images = k.images.filter(x => x !== m); selIm = null; overlay(k); queueSave(); }
function imbar(k) {
  const b = figOf(k)?.querySelector('.imbar'), m = selIm; if (!b) return; b.hidden = !k.images.includes(m); if (b.hidden) return b.replaceChildren();
  const s = document.createElement('select'); s.setAttribute('aria-label', '圖片什麼時候出現'); s.add(new Option('和字卡一起出現', 0)); if (canIcon(k)) parsed(k).items.forEach((it, i) => s.add(new Option(`第 ${i + 1} 點時出現`, i + 1))); s.value = m.at || 0; s.onchange = () => { m.at = +s.value; queueSave(); };
  const btn = (t, fn) => { const x = document.createElement('button'); x.textContent = t; x.onclick = fn; return x; }, h = () => m.w * (cache.get(m.src)?.height / cache.get(m.src)?.width || 1);
  b.replaceChildren('圖片：', s, btn('置中', () => { m.x = Math.round((W - m.w) / 2); m.y = Math.round((H - h()) / 2); overlay(k); queueSave(); }), btn('移到最上層', () => { k.images = [...k.images.filter(x => x !== m), m]; overlay(k); queueSave(); }), btn('刪除圖片', () => removeIm(k, m)));
}
const addImages = guard(async (k, files, at) => {
  const list = [...files].filter(f => f.type.startsWith('image/')); if (!list.length) throw new Error('這個檔案讀不到圖片，換 PNG 或 JPG 試試。');
  for (const f of list) {
    const src = await shrink(f, 1600, 1600), im = await img(src), w = Math.min(760, Math.max(260, im.width), 760 * im.width / im.height), h = w * im.height / im.width;
    const [cx, cy] = at || [k.style === 'panel' ? ((k.side || $('side').value) === 'left' ? 1300 : 620) : 960, 540];
    selIm = { src, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), at: 0 }; k.images.push(selIm);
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
const TIPS = { panel: '第一行是標題。重點寫成「重點：說明」。按一次 Enter 是換行，按兩次（空一行）才是下一個重點。', wide: '第一行是標題。重點寫成「重點：說明」。按一次 Enter 是換行，按兩次（空一行）才是下一個重點。', pop: '第一行是大字，第二行可以不寫。', bar: '第一行是標題，第二行可以不寫。', image: '這張只會出現圖片，文字只用來當檔名。按預覽下面的「放圖片」。' };
function select(i, force) {
  i = Math.max(0, Math.min(cards.length - 1, i)); if (i === sel && !force) return; if (selIm && !cards[i]?.images.includes(selIm)) { const old = cards.find(k => k.images.includes(selIm)); selIm = null; if (old) overlay(old); }
  sel = i; const k = cards[i]; ['kind', 'cardLook', 'cardIn', 'cardOut', 'z2', 'z2All', 'markOne', 'text', 'mvUp', 'mvDown', 'dup', 'del'].forEach(x => $(x).disabled = !k); mark();
  $('edTitle').textContent = k ? `編輯第 ${i + 1} 張` : '還沒有字卡'; $('text').value = k ? k.text : ''; if (k) { $('kind').value = k.style; $('cardLook').value = k.look; $('cardIn').value = k.moveIn; $('cardOut').value = k.moveOut; } $('tip').textContent = k ? TIPS[k.style] : '按右下角新增一張。'; paint(); showSnd(); showZ2();
}
const marking = one => () => { // 一鍵畫重點，可以復原
  const l = (one ? [cards[sel]] : cards).filter(k => k && k.style !== 'image'), old = l.map(k => k.text); let n = 0; l.forEach(k => { const t = autoMark(k.style, clean(k.text)); if (t !== clean(k.text)) { k.text = t; n++; } });
  if (!n) return tell(one ? '這張沒有找到要畫的重點，或每一行都已經有樣式了。' : '沒有找到要畫的重點，或都已經有樣式了。'); select(sel, true); changed(); tell(one ? '重點畫好了。' : `畫好 ${n} 張。`);
  const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = () => { l.forEach((k, i) => k.text = old[i]); select(sel, true); changed(); tell(''); }; $('msg').append(' ', b);
};
$('markOne').onclick = marking(true); $('markAll').onclick = marking(false);
const inkCards = () => cards.filter(k => (k.look || $('look').value) === 'ink' && k.style !== 'image'), shake = k => { let n; do n = 1 + Math.floor(Math.random() * 99); while (n === k.vs); k.vs = n; };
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
function showZ2() { const k = cards[sel]; $('sideBox').hidden = k?.style !== 'panel'; $('varBox').hidden = !inkCards().includes(k); if (k) { $('va').value = k.va; $('cardSide').value = k.side; } $('z2Box').hidden = !k || k.style === 'image'; if (!k) return; $('z2Name').textContent = isList(k.style) ? '重點文字大小' : '第二行大小'; $('z2').value = Math.round(k.z2 * 100); $('z2Num').textContent = $('z2').value + '%'; }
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
function typed() { if (cards[sel]) { cards[sel].text = $('text').value; paint(); changed(); } }
$('text').addEventListener('input', typed); $('text').addEventListener('scroll', () => $('hl').scrollTop = $('text').scrollTop);
$('text').addEventListener('keydown', e => { const f = (e.ctrlKey || e.metaKey) && { b: 'bold', u: 'line' }[e.key.toLowerCase()]; if (f) { e.preventDefault(); format(f); } });
for (const [n, c] of Object.entries(COLORS)) { const b = document.createElement('button'); b.style.setProperty('--c', c); b.title = b.ariaLabel = n + '色'; b.onclick = () => format('color', n); $('swatches').append(b); }
$('tools').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => format(b.dataset.f)); $('anyColor').onchange = e => format('color', e.target.value);

const fill = (id, map, first) => { if (first) $(id).add(new Option(first, '')); for (const [v, t] of Object.entries(map)) $(id).add(new Option(t, v)); };
const ORDER = ['doc', 'stone', 'glass', 'swiss', 'occult', 'item', 'ink', 'grace', 'souls', 'joker', 'under', 'cabin', 'phantom', 'punk', 'cyber', 'brutal', 'chrome', 'neon', 'comic', 'arena', 'hud', 'chat', 'receipt', 'sumi', 'tarot', 'wanted', 'news', 'vhs', 'pixel', 'blueprint', 'tape', 'cat'], LOOKS = Object.fromEntries(ORDER.map(k => [k, STYLE_NAMES[k]]));
const OUT_NAMES = { ...MOVES, left: '往左邊滑', right: '往右邊滑', up: '往下滑', down: '往上滑', grow: '縮小', punch: '放大淡出', wipe: '橫向收起', none: '直接消失', crt: '電視關機', split: '上下分開', blinds: '百葉窗收起', iris: '圓形收起', slam: '震動放大', spin: '旋轉甩出', stretch: '壓扁彈出', soft: '柔滑淡去', mask: '遮罩收起', focus: '失焦', zoomblur: '鏡頭拉遠', whip: '甩鏡離開', shatter: '碎裂飛散', echo: '殘影滑出' };
const kinds = l => l.filter((v, i) => l.indexOf(v) === i), group = (sel, label, list, names) => { if (!list.length) return; const o = document.createElement('optgroup'); o.label = label; list.forEach(v => o.append(new Option(names[v], v))); sel.append(o); };
function fillPickers() { // 最愛排最前面，收藏變動時重排
  for (const [id, first] of [['look', ''], ['cardLook', '跟整支影片一樣']]) { const e = $(id), v = e.value; e.replaceChildren(); if (first) e.add(new Option(first, '')); const f = fav.looks.filter(n => LOOKS[n]); group(e, '♥ 我的最愛', f, LOOKS); group(e, '全部風格', ORDER.filter(n => !f.includes(n)), LOOKS); e.value = v || (first ? '' : 'doc'); }
  for (const [id, first, names] of [['moveIn', '', MOVES], ['moveOut', '', OUT_NAMES], ['cardIn', '跟整支影片一樣', MOVES], ['cardOut', '跟整支影片一樣', OUT_NAMES]]) { const e = $(id), v = e.value; e.replaceChildren(); if (first) e.add(new Option(first, '')); const f = fav.moves.filter(n => MOVES[n]); group(e, '♥ 我的最愛', f, names); for (const [g, l] of Object.entries(MOVE_GROUPS)) group(e, g, l.filter(n => !f.includes(n)), names); e.value = v || (first ? '' : 'auto'); }
}
fill('kind', NAMES); fillPickers();
$('cardIn').onchange = e => { cards[sel].moveIn = e.target.value; queueSave(); }; $('cardOut').onchange = e => { cards[sel].moveOut = e.target.value; queueSave(); };
$('kind').onchange = e => { cards[sel].text = isList(e.target.value) && !isList(cards[sel].style) ? eachLine(e.target.value, cards[sel].text) : isList(e.target.value) ? cards[sel].text : eachLine(e.target.value, cards[sel].text); cards[sel].style = e.target.value; select(sel, true); changed(); }; $('cardLook').onchange = e => { cards[sel].look = e.target.value; showZ2(); changed(); }; $('look').addEventListener('input', () => showZ2());
const SAMPLE = { panel: '標題\n重點：說明\n\n重點：說明', wide: '標題\n重點一：說明\n\n重點二：說明\n\n重點三：說明', pop: '大字第一行\n第二行', bar: '段落標題\n補充一句', image: '圖片' };
$('add').append('新增：'); for (const s of Object.keys(NAMES)) { const b = document.createElement('button'); b.textContent = '＋' + NAMES[s]; b.onclick = guard(async () => { cards.splice(sel + 1, 0, newCard(s, SAMPLE[s])); select(Math.min(sel + 1, cards.length - 1), true); await render(); queueSave(); figOf(cards[sel]).scrollIntoView({ block: 'nearest' }); $('text').focus(); $('text').select(); }); $('add').append(b); }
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
    q.b.onclick = () => { if (document.querySelector('[name=galTo]:checked').value === 'one' && cards[sel]) cards[sel].look = n; else { $('look').value = n; cards.forEach(z => z.look = ''); } if (cards[sel]) $('cardLook').value = cards[sel].look; $('gal').close(); showZ2(); changed(); };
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
    q.b.onclick = guard(async () => { cards.splice(sel + 1, 0, newCard(f.style, f.text, { look: f.look, moveIn: f.moveIn, moveOut: f.moveOut, sndIn: f.sndIn || '', sndItem: f.sndItem || '', sndOut: f.sndOut || '', z2: f.z2 || 1, va: f.va || 0, vs: f.vs || 0, side: f.side || '', icons: [...f.icons], images: f.images.map(m => ({ ...m })) })); select(Math.min(sel + 1, cards.length - 1), true); $('favs').close(); await render(); queueSave(); figOf(cards[sel]).scrollIntoView({ block: 'nearest' }); });
    await drawCard(v, parsed(k), await options(k)); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
}
$('galOpen').onclick = guard(showLooks); $('mvOpen').onclick = guard(showMoves); $('gal').querySelector('.favOnly').onchange = guard(showLooks); $('mvs').querySelector('.favOnly').onchange = guard(showMoves);
$('galClose').onclick = () => $('gal').close(); $('mvClose').onclick = () => $('mvs').close(); $('favClose').onclick = () => $('favs').close(); for (const d of ['gal', 'mvs', 'favs']) $(d).onclose = () => pickRun++;
{ const b = document.createElement('button'); b.textContent = '♥ 我的字卡'; b.id = 'favOpen'; b.onclick = guard(showFavs); $('add').append(b); }

// ── 音效 ──
const SIDES = { in: '進場', item: '每個重點', out: '退場' }, CARD_SND = { in: 'sndIn', item: 'sndItem', out: 'sndOut' };
let speaker, nowSound, mySounds = []; const decoded = new Map();
const bytesOf = async s => (await fetch(s)).arrayBuffer();
async function loadSound(id) { // 'lib:代號' 或 'my:檔名' → AudioBuffer
  if (!decoded.has(id)) decoded.set(id, (async () => { const raw = id.startsWith('my:') ? await bytesOf('data:;base64,' + (await api('sound-load', { name: id.slice(3) })).data) : await bytesOf(`snd/${id.slice(4)}.ogg`); return new OfflineAudioContext(2, 1, SR).decodeAudioData(raw); })());
  try { return await decoded.get(id); } catch (e) { decoded.delete(id); throw new Error(id.startsWith('my:') ? `讀不到音檔「${id.slice(3)}」，請重新上傳或換一個。` : '音效讀不到，請重新開啟字卡工坊。'); }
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
  const k = cards[sel], n = newCard(k?.style || 'panel', SAMPLE[k?.style || 'panel'], k ? { look: k.look, moveIn: k.moveIn, moveOut: k.moveOut, sndIn: k.sndIn, sndItem: k.sndItem, sndOut: k.sndOut, z2: k.z2, va: k.va, side: k.side } : {}); shake(n);
  cards.push(n); select(cards.length - 1, true); await render(); queueSave(); figOf(n).scrollIntoView({ block: 'nearest' }); $('text').focus(); $('text').select();
});
const srtSay = (s, bad) => { $('srtMsg').textContent = s; $('srtMsg').className = bad ? 'tip bad' : 'tip'; }, guard3 = fn => async (...a) => { try { return await fn(...a); } catch (e) { srtSay(e.message, true); } };
const tagged = s => { const i = s.search(/^\s*[\[［【](?:直|橫|大字|條)/m); return i < 0 ? [] : parseCards(s.slice(i), 'bar').filter(c => c.text.trim()); }; // 開頭的客套話不算
const needSrt = () => { if (!srt.cues.length) throw new Error('先選字幕檔。'); };
let picked = new Set(), aiBusy = false;
function setCands(l, how) { srt.cand = l.map(c => ({ style: c.style, t: c.t ?? null, text: autoMark(c.style, c.text), used: false })); picked = new Set(); queueSave(); if (!l.length) srtSay('沒有找到適合的地方。', true); else srtSay(`${how}，共 ${l.length} 張候選。點圖勾選，再按「加入勾選的字卡」，加入後都能再改。`); return showCands(); }
function showSrt() { if (!$('srt').open) $('srt').showModal(); $('srtName').textContent = srt.cues.length ? `${srt.name}（${srt.cues.length} 句，到 ${clock(srt.cues.at(-1)[0])}）` : '還沒選字幕檔'; return showCands(); }
const cuesOf = () => srt.cues.map(([t, text], i) => ({ t, text, e: srt.cues[i + 1]?.[0] ?? t + 2 }));
async function showCands() {
  const g = $('srtGrid'), me = ++pickRun, v = newCanvas(W, H); g.replaceChildren(); const count = () => { $('srtAdd').textContent = `加入勾選的字卡（${picked.size}）`; $('srtAdd').disabled = !picked.size; }; count();
  for (const [i, c] of srt.cand.entries()) {
    const k = newCard(c.style, c.text, { t: c.t, vs: i }), q = tile(g, null, '', `${c.t == null ? '' : clock(c.t) + '　'}${NAMES[c.style]}　${titleOf(k)}${c.used ? '（已加入）' : ''}`, picked.has(i));
    q.b.onclick = () => { picked.has(i) ? picked.delete(i) : picked.add(i); q.b.setAttribute('aria-pressed', picked.has(i)); count(); }; if (c.used) q.d.style.opacity = .5;
    await drawCard(v, parsed(k), await options(k)); if (me !== pickRun) return; q.x.drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
}
async function readSrt(f) {
  const raw = await f.arrayBuffer(); let s = ''; for (const e of ['utf-8', 'utf-16le', 'big5', 'gb18030']) try { s = new TextDecoder(e, { fatal: true }).decode(raw); if (parseSrt(s).length) break; } catch {}
  const cues = parseSrt(s); if (!cues.length) throw new Error('這個檔案讀不到字幕，請選 SRT、VTT 或 SBV。'); srt = { name: f.name, cues: cues.map(c => [Math.round(c.t * 10) / 10, c.text]), cand: [] }; queueSave(); srtSay('字幕讀好了，選一種方式挑字卡。'); return showSrt();
}
$('srtOpen').onclick = guard(async () => { await loadAi(); return showSrt(); }); $('srtClose').onclick = () => $('srt').close(); $('srt').onclose = () => pickRun++; $('srtPick').onclick = () => $('srtFile').click();
$('srtFile').onchange = guard3(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await readSrt(f); });
$('srt').ondragover = e => e.preventDefault(); $('srt').ondrop = guard3(async e => { e.preventDefault(); if (e.dataTransfer.files[0]) await readSrt(e.dataTransfer.files[0]); });
$('srtLocal').onclick = guard3(() => { needSrt(); return setCands(pickCards(cuesOf()), '用規則挑好了'); });
$('srtCopy').onclick = guard3(async () => { needSrt(); const l = cueLines(cuesOf()); await navigator.clipboard.writeText(askFor(l, `${Math.max(5, Math.round(srt.cues.at(-1)[0] / 40))} 個左右`)); srtSay('已複製。貼給 Claude，再把整段回覆貼到下面的框。'); $('srtPaste').focus(); });
$('srtUse').onclick = guard3(() => { const l = tagged($('srtPaste').value); if (!/[\[［【](?:直|橫|大字|條)/.test($('srtPaste').value)) throw new Error('看不到 [直]、[條] 這類標記，請把 Claude 的回覆整段貼上。'); $('srtPaste').value = ''; return setCands(l, '讀好 Claude 的回覆了'); });
async function loadAi() { const a = await api('ai-get'); $('aiWho').value = a.provider; $('aiKey').placeholder = a.has.includes(a.provider) ? '已設定，要換再貼上新的' : '貼上金鑰'; $('aiWho').dataset.has = a.has.join(); }
$('aiWho').onchange = () => { $('aiKey').placeholder = $('aiWho').dataset.has.split(',').includes($('aiWho').value) ? '已設定，要換再貼上新的' : '貼上金鑰'; };
$('aiSave').onclick = guard3(async () => { await api('ai-set', {}, JSON.stringify({ provider: $('aiWho').value, keys: $('aiKey').value.trim() ? { [$('aiWho').value]: $('aiKey').value.trim() } : {} })); $('aiKey').value = ''; await loadAi(); srtSay('存好了，只放在你的電腦。'); });
$('aiFromSub').onclick = () => $('aiFile').click();
$('aiFile').onchange = guard3(async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d; try { d = JSON.parse((await f.text()).replace(/^\ufeff/, '')); } catch {} if (!d?.keys || !Object.values(d.keys).some(Boolean)) throw new Error('這個檔案裡沒有金鑰。請選字幕工坊資料夾裡的 subtitle_ai_config.json。'); await api('ai-set', {}, JSON.stringify({ provider: d.translate_provider || d.last_provider || '', keys: d.keys })); await loadAi(); srtSay('已沿用字幕工坊的金鑰。'); });
$('srtAi').onclick = guard3(async () => {
  needSrt(); if (aiBusy) return; if (!$('aiWho').dataset.has.split(',').includes($('aiWho').value)) { $('aiBox').open = true; throw new Error('先設定 AI 金鑰，或改用「複製給 Claude」。'); }
  aiBusy = true; $('srtAi').disabled = true; try {
    const parts = [[]]; let size = 0; for (const l of cueLines(cuesOf())) { if (size + l.length > 7000) { parts.push([]); size = 0; } parts.at(-1).push(l); size += l.length; }
    const all = [], mins = srt.cues.at(-1)[0] / 40 / parts.length; for (const [i, p] of parts.entries()) { srtSay(`AI 讀字幕中… ${i + 1}／${parts.length}`); const r = await api('ai', { provider: $('aiWho').value }, askFor(p, `${Math.max(3, Math.round(mins))} 個左右`)); all.push(...tagged(r.text)); }
    await setCands(all.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)), 'AI 挑好了');
  } finally { aiBusy = false; $('srtAi').disabled = false; }
});
$('srtAll').onclick = guard3(() => { const on = picked.size < srt.cand.filter(c => !c.used).length; picked = new Set(on ? srt.cand.map((c, i) => c.used ? -1 : i).filter(i => i >= 0) : []); $('srtGrid').querySelectorAll('.tile>button').forEach((b, i) => b.setAttribute('aria-pressed', picked.has(i))); $('srtAdd').textContent = `加入勾選的字卡（${picked.size}）`; $('srtAdd').disabled = !picked.size; });
$('srtAdd').onclick = guard(async () => { // 照影片時間插進去
  const l = [...picked].sort((a, b) => a - b).map(i => { const c = srt.cand[i]; c.used = true; const k = newCard(c.style, c.text, { t: c.t }); shake(k); return k; }); picked = new Set(); let first = l[0];
  for (const k of l) { let j = cards.length; if (k.t != null) { const q = cards.findIndex(c => c.t != null && c.t > k.t); if (q >= 0) j = q; } cards.splice(j, 0, k); }
  $('srt').close(); select(cards.indexOf(first), true); await render(); queueSave(); figOf(first).scrollIntoView({ block: 'nearest' }); tell(`加入 ${l.length} 張，照影片時間排好了。其他候選還留著，隨時能再打開挑。`);
});

const move = d => { const j = sel + d; if (j < 0 || j >= cards.length) return; [cards[sel], cards[j]] = [cards[j], cards[sel]]; select(j, true); changed(); };
$('mvUp').onclick = () => move(-1); $('mvDown').onclick = () => move(1);
$('dup').onclick = () => { const k = cards[sel]; cards.splice(sel + 1, 0, { ...k, id: ++seq, no: 0, icons: [...k.icons], images: k.images.map(m => ({ ...m })) }); select(sel + 1, true); changed(); };
let trash; $('del').onclick = () => { trash = [sel, cards.splice(sel, 1)[0]]; select(Math.min(sel, cards.length - 1), true); changed(); tell('已刪除「' + titleOf(trash[1]) + '」。'); const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = () => { cards.splice(trash[0], 0, trash[1]); select(trash[0], true); changed(); tell(''); }; $('msg').append(' ', b); };

$('bulkOpen').onclick = () => { $('bulkText').value = toText(); $('bulk').showModal(); }; $('bulkCancel').onclick = () => $('bulk').close();
$('bulkOk').onclick = () => { const old = [...cards]; cards = fromText($('bulkText').value).map(n => { const i = old.findIndex(o => titleOf(o) === titleOf(n)); if (i < 0) return n; const o = old.splice(i, 1)[0]; return { ...o, t: n.t ?? o.t, style: n.style, text: n.text }; }); $('bulk').close(); select(0, true); changed(); };

async function play(k) {
  if (busy) return; clearTimeout(timer); await render(); const me = playing, f = figOf(k), A = await makeAnim(parsed(k), await options(k)), v = newCanvas(VW, VH), c = v.getContext('2d');
  const sound = await soundFor(A, k); if (me !== playing) return;
  f.classList.add('playing'); f.querySelector('canvas').replaceWith(v); playSound(sound); const t0 = performance.now();
  const step = now => { if (me !== playing) return; const t = Math.max(0, now - t0) / 1000; if (t >= A.dur) return guard(render)(); drawFrame(c, A, t); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ── 輸出 ──
const FMT = { mov: '', green: 'MP4 沒有透明度，所以用綠幕。紀錄片、油墨這類半透明的風格去背後邊緣會帶綠，建議用 MOV。', view: '字卡直接疊在「更多設定」裡的預覽背景上，適合單獨貼到社群。', black: '適合全螢幕段落卡。' };
const showFmt = () => { $('fmtTip').textContent = FMT[$('format').value]; }; $('format').addEventListener('input', showFmt);
// 檔名編號照輸出的先後：同一張、同標題再輸出就沿用原號碼（會覆蓋），標題改了就是新的一張、給新號碼
const number = k => { if (!k.no || k.noT !== titleOf(k)) { k.no = nextNo++; k.noT = titleOf(k); } };
const fname = k => String(k.no).padStart(3, '0') + '_' + (k.t == null ? '' : `${k.t / 60 | 0}分${String(Math.round(k.t) % 60).padStart(2, '0')}秒_`) + titleOf(k);
async function stamp(k, kind) { // 會影響成品的東西全部算進去，有一點不同就要重做
  const o = await options(k), { bg, head, icons, images, ...rest } = o, fmt = kind === 'png' ? 'png' : $('format').value;
  const s = JSON.stringify([$('ver').textContent, project(), $('out').value, fname(k), fmt, k.style, k.look, k.z2, k.va, k.vs, clean(k.text), k.icons, k.images, rest, customBg, kind === 'png' ? 0 : [$('fps').value, $('sfx').checked ? [$('gain').value, ...Object.keys(SIDES).map(q => pickOf(k, q))] : 0, fmt === 'view' ? viewBg : 0]]);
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
      if (stop) break; made[marks.get(k)[0]] = { sig: marks.get(k)[1], path: last.path }; queueSave(); done++;
    }
    tell(stop ? `已停止，完成 ${done} 張。` : `完成 ${done} 張${skipped ? `（另外 ${skipped} 張沒改過，沿用舊檔）` : ''}，用了 ${Math.max(1, Math.round((Date.now() - t0) / 1000))} 秒。${list.length === 1 && !skipped ? last.path : '按「打開輸出資料夾」就看得到。'}${renamed.length ? `\n舊檔正在被達文西或播放器使用，不能覆蓋，所以另存成：${renamed.join('、')}` : ''}`);
  } finally { busy = false; lockUi(false); label(); }
}
async function movie(k, o, P, at) {
  const fmt = $('format').value, fps = +$('fps').value, A = await makeAnim(parsed(k), o), v = newCanvas(VW, VH), c = v.getContext('2d', { willReadFrequently: true }), n = Math.round(A.dur * fps);
  const under = fmt === 'mov' ? null : newCanvas(VW, VH), u = under?.getContext('2d', { willReadFrequently: true }), back = fmt === 'view' ? await img(viewBg) : null;
  const sound = await soundFor(A, k), audio = sound ? (await api('sound', {}, wavBytes(sound, Math.round(n / fps * SR)))).id : '';
  const { id } = await api('render-start', { project: P, name: fname(k), fps, w: VW, h: VH, kind: fmt === 'mov' ? 'mov' : 'mp4', audio });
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
  return api(stop ? 'render-cancel' : 'render-end', { id });
}

// 預覽時墊在字卡後面的遊戲截圖
function setView(src) { viewBg = src; const t = $('viewCss') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'viewCss' })); t.textContent = src ? `.view{background:url("${src}") center/cover}` : ''; }

// ── 專案 ──
async function save() {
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
  if (d.cards) cards = d.cards.map(k => newCard(k.style, d.rev >= REV ? k.text : upText(k.style, k.text), { z2: k.z2 || 1, va: k.va || 0, vs: k.vs || 0, side: k.side || '', t: k.t ?? null, no: k.no || 0, noT: k.noT || '', look: k.look || '', moveIn: k.moveIn || '', moveOut: k.moveOut || '', sndIn: k.sndIn || '', sndItem: k.sndItem || '', sndOut: k.sndOut || '', icons: k.icons || [], images: k.images || [] }));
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
  s.projects.forEach(n => $('open').add(new Option(n, n)));
  if (s.settings.last && s.projects.includes(s.settings.last)) await openProject(s.settings.last); else { cards = fromText(FIRST); select(0, true); await render(); tell('這是範例，點右邊的字卡就能改。'); }
  loaded = true; if (!s.ffmpeg) tell('找不到 ffmpeg，目前只能存 PNG。重新雙擊「一鍵安裝並啟動.bat」就會安裝。', true);
  checkUpdate(true, s.settings.skip); document.body.dataset.ready = 1;
})();
