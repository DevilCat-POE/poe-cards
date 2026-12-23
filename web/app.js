const $ = i => document.getElementById(i), right = $('right');
const FIELDS = ['look', 'side', 'dur', 'fps', 'popfont', 'moveIn', 'moveOut', 'speed', 'blur', 'format']; // 跟著專案存
const TAG_OF = Object.fromEntries(Object.entries(TAGS).map(([a, b]) => [b, a]));
let cards = [], sel = 0, selIm = null, customBg = '', viewBg = '', bgImg, bgUrl, headImg, run = 0, timer, saver, target, busy = false, stop = false, playing = 0, loaded = false, seq = 0;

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
const newCard = (style, text, o = {}) => ({ id: ++seq, style, look: '', text, icons: [], images: [], ...o });
const clean = t => t.replace(/\n\s*\n+/g, '\n').trim();
const parsed = k => ({ ...(parseCards(`[${TAG_OF[k.style]}] ${clean(k.text) || (k.style === 'image' ? '圖片' : ' ')}`, k.style)[0] || { title: '', lines: [], items: [] }), style: k.style, look: k.look });
const titleOf = k => plain(clean(k.text).split('\n')[0] || '') || NAMES[k.style];
const toText = () => cards.map(k => `[${TAG_OF[k.style]}] ${clean(k.text)}`).join('\n\n');
const fromText = t => parseCards(t, 'panel').map(p => newCard(p.style, [p.title, ...p.lines].join('\n')));
const canIcon = k => k.style === 'panel' || k.style === 'wide';

async function options(k) {
  const src = customBg || BG; if (src !== bgUrl) { bgImg = await loadImg(src); bgUrl = src; } headImg = headImg || await loadImg(HEAD);
  return { bg: bgImg, head: headImg, look: $('look').value, popFont: $('popfont').value.trim().replace(/["\\]/g, ''), side: $('side').value, sweep: $('sweep').checked, flicker: $('flicker').checked,
    dur: Math.max(2, Math.min(20, +$('dur').value || 5)), moveIn: $('moveIn').value, moveOut: $('moveOut').value, speed: +$('speed').value, blur: +$('blur').value,
    icons: canIcon(k) ? await Promise.all(k.icons.map(img)) : [], images: await Promise.all(k.images.map(async m => ({ ...m, img: await img(m.src) }))) };
}

// ── 預覽 ──
function figure(k) {
  const f = document.createElement('figure'); f.dataset.id = k.id;
  f.innerHTML = '<div class="view"><canvas></canvas></div><figcaption><span></span><button class="pv">播放</button><button class="ad">放圖片</button><button class="ic">重點圖示</button><button class="zm">放大</button><button class="sv">存 PNG</button><button class="mv">存影片</button><div class="imbar" hidden></div></figcaption>';
  const card = () => cards.find(c => c.id === k.id), on = (c, fn) => f.querySelector(c).onclick = guard(fn);
  f.addEventListener('pointerdown', () => select(cards.indexOf(card())), true);
  on('.pv', () => play(card())); on('.sv', () => batch([card()], 'png')); on('.mv', () => batch([card()], 'video'));
  on('.ad', () => { target = { card: card() }; $('pick').click(); });
  on('.ic', () => { const c = card(); if (c.icons.length) { c.icons = []; changed(); } else { target = { card: c, icon: true }; $('pick').click(); } });
  on('.zm', () => { const b = f.classList.toggle('big'); f.querySelector('.zm').textContent = b ? '縮小' : '放大'; f.scrollIntoView({ block: 'nearest' }); });
  f.querySelector('.view').addEventListener('pointerdown', e => { if (!e.target.closest('.im') && selIm) { selIm = null; overlay(card()); } });
  f.ondragover = e => { e.preventDefault(); f.classList.add('drop'); }; f.ondragleave = () => f.classList.remove('drop');
  f.ondrop = e => { e.preventDefault(); f.classList.remove('drop'); const b = f.querySelector('.view').getBoundingClientRect(); addImages(card(), e.dataTransfer.files, [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]); };
  return f;
}
const figOf = k => right.querySelector(`[data-id="${k.id}"]`);
async function render() {
  const me = ++run; playing++;
  for (const f of [...right.children]) if (!cards.some(k => k.id == f.dataset.id)) f.remove();
  cards.forEach((k, i) => { const f = figOf(k) || figure(k); if (right.children[i] !== f) right.insertBefore(f, right.children[i] || null); });
  mark();
  for (const k of [...cards]) {
    const f = figOf(k), cv = newCanvas(1, 1); if (!f) continue;
    await drawCard(cv, parsed(k), { ...await options(k), images: [] }); if (me !== run) return; // 圖片用可拖的圖層顯示
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', titleOf(k)); f.classList.remove('playing');
    f.querySelector('canvas').replaceWith(cv); f.querySelector('span').textContent = `${cards.indexOf(k) + 1}　${NAMES[k.style]}　${titleOf(k)}`;
    const b = f.querySelector('.ic'); b.hidden = !canIcon(k); b.textContent = k.icons.length ? '移除重點圖示' : '重點圖示'; overlay(k);
  }
}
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
    const [cx, cy] = at || [k.style === 'panel' ? ($('side').value === 'left' ? 1300 : 620) : 960, 540];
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
const TIPS = { panel: '第一行是標題，下面一行一個重點，寫成「重點：說明」。', wide: '第一行是標題，下面一行一個重點，寫成「重點：說明」。', pop: '第一行是大字，第二行可以不寫。', bar: '第一行是標題，第二行可以不寫。', image: '這張只會出現圖片，文字只用來當檔名。按預覽下面的「放圖片」。' };
function select(i, force) {
  i = Math.max(0, Math.min(cards.length - 1, i)); if (i === sel && !force) return; if (selIm && !cards[i]?.images.includes(selIm)) { const old = cards.find(k => k.images.includes(selIm)); selIm = null; if (old) overlay(old); }
  sel = i; const k = cards[i]; ['kind', 'cardLook', 'text', 'mvUp', 'mvDown', 'dup', 'del'].forEach(x => $(x).disabled = !k); mark();
  $('edTitle').textContent = k ? `編輯第 ${i + 1} 張` : '還沒有字卡'; $('text').value = k ? k.text : ''; if (k) { $('kind').value = k.style; $('cardLook').value = k.look; } $('tip').textContent = k ? TIPS[k.style] : '按右下角新增一張。'; paint();
}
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
const ORDER = ['doc', 'stone', 'occult', 'item', 'ink', 'phantom', 'punk', 'cyber', 'comic', 'arena', 'hud', 'sumi', 'tarot', 'wanted', 'news', 'vhs', 'pixel', 'blueprint', 'tape', 'cat'], LOOKS = Object.fromEntries(ORDER.map(k => [k, STYLE_NAMES[k]]));
fill('kind', NAMES); fill('look', LOOKS); fill('cardLook', LOOKS, '跟整支影片一樣'); const fillMoves = (id, names) => { for (const [g, list] of Object.entries(MOVE_GROUPS)) { const o = document.createElement('optgroup'); o.label = g; list.forEach(v => o.append(new Option(names[v], v))); $(id).append(o); } };
fillMoves('moveIn', MOVES); fillMoves('moveOut', { ...MOVES, left: '往左邊滑', right: '往右邊滑', up: '往下滑', down: '往上滑', grow: '縮小', punch: '放大淡出', wipe: '橫向收起', none: '直接消失', crt: '電視關機', split: '上下分開', blinds: '百葉窗收起', iris: '圓形收起', slam: '震動放大', spin: '旋轉甩出', stretch: '壓扁彈出' });
$('kind').onchange = e => { cards[sel].style = e.target.value; select(sel, true); changed(); }; $('cardLook').onchange = e => { cards[sel].look = e.target.value; changed(); };
const SAMPLE = { panel: '標題\n重點：說明\n重點：說明', wide: '標題\n重點一：說明\n重點二：說明\n重點三：說明', pop: '大字第一行\n第二行', bar: '段落標題\n補充一句', image: '圖片' };
$('add').append('新增：'); for (const s of Object.keys(NAMES)) { const b = document.createElement('button'); b.textContent = '＋' + NAMES[s]; b.onclick = guard(async () => { cards.splice(sel + 1, 0, newCard(s, SAMPLE[s])); select(Math.min(sel + 1, cards.length - 1), true); await render(); queueSave(); figOf(cards[sel]).scrollIntoView({ block: 'nearest' }); $('text').focus(); $('text').select(); }); $('add').append(b); }
// ── 看圖挑風格 ──
let galRun = 0;
$('galOpen').onclick = guard(async () => {
  const k = cards[sel] || newCard('pop', SAMPLE.pop), me = ++galRun, o = await options(k), c = { ...parsed(k), look: '' }, v = newCanvas(W, H); $('galGrid').replaceChildren(); $('gal').showModal();
  for (const n of ORDER) {
    const b = document.createElement('button'), t = newCanvas(480, 270); b.append(t, LOOKS[n]); b.setAttribute('aria-pressed', (k.look || $('look').value) === n); if (viewBg) t.style.backgroundImage = `url("${viewBg}")`;
    b.onclick = () => { if (document.querySelector('[name=galTo]:checked').value === 'one' && cards[sel]) { cards[sel].look = n; } else { $('look').value = n; cards.forEach(q => q.look = ''); } if (cards[sel]) $('cardLook').value = cards[sel].look; $('gal').close(); changed(); };
    $('galGrid').append(b); await drawCard(v, c, { ...o, look: n, images: [] }); if (me !== galRun) return; t.getContext('2d').drawImage(v, 0, 0, 480, 270); await new Promise(r => setTimeout(r));
  }
});
$('galClose').onclick = () => $('gal').close(); $('gal').onclose = () => galRun++;
const move = d => { const j = sel + d; if (j < 0 || j >= cards.length) return; [cards[sel], cards[j]] = [cards[j], cards[sel]]; select(j, true); changed(); };
$('mvUp').onclick = () => move(-1); $('mvDown').onclick = () => move(1);
$('dup').onclick = () => { const k = cards[sel]; cards.splice(sel + 1, 0, { ...k, id: ++seq, icons: [...k.icons], images: k.images.map(m => ({ ...m })) }); select(sel + 1, true); changed(); };
let trash; $('del').onclick = () => { trash = [sel, cards.splice(sel, 1)[0]]; select(Math.min(sel, cards.length - 1), true); changed(); tell('已刪除「' + titleOf(trash[1]) + '」。'); const b = document.createElement('button'); b.textContent = '復原'; b.className = 'link'; b.onclick = () => { cards.splice(trash[0], 0, trash[1]); select(trash[0], true); changed(); tell(''); }; $('msg').append(' ', b); };

$('bulkOpen').onclick = () => { $('bulkText').value = toText(); $('bulk').showModal(); }; $('bulkCancel').onclick = () => $('bulk').close();
$('bulkOk').onclick = () => { const old = [...cards]; cards = fromText($('bulkText').value).map(n => { const i = old.findIndex(o => titleOf(o) === titleOf(n)); if (i < 0) return n; const o = old.splice(i, 1)[0]; return { ...o, style: n.style, text: n.text }; }); $('bulk').close(); select(0, true); changed(); };

async function play(k) {
  if (busy) return; clearTimeout(timer); await render(); const me = playing, f = figOf(k), A = await makeAnim(parsed(k), await options(k)), v = newCanvas(VW, VH), c = v.getContext('2d');
  if (me !== playing) return;
  f.classList.add('playing'); f.querySelector('canvas').replaceWith(v); const t0 = performance.now();
  const step = now => { if (me !== playing) return; const t = Math.max(0, now - t0) / 1000; if (t >= A.dur) return guard(render)(); drawFrame(c, A, t); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ── 輸出 ──
const FMT = { mov: '', green: 'MP4 沒有透明度，所以用綠幕。紀錄片、油墨這類半透明的風格去背後邊緣會帶綠，建議用 MOV。', view: '字卡直接疊在「更多設定」裡的預覽背景上，適合單獨貼到社群。', black: '適合全螢幕段落卡。' };
const showFmt = () => { $('fmtTip').textContent = FMT[$('format').value]; }; $('format').addEventListener('input', showFmt);
const fname = k => String(cards.indexOf(k) + 1).padStart(2, '0') + '_' + titleOf(k);
async function batch(list, kind) {
  if (busy) return; if (!list.length) return tell('先新增一張字卡。', true);
  if (kind === 'video' && $('format').value === 'view' && !viewBg) return tell('先在「更多設定」按「換預覽背景」選一張圖。', true);
  clearTimeout(timer); await render(); busy = true; stop = false; const P = project(), t0 = Date.now(); let done = 0, path = '';
  const lockUi = b => { document.querySelectorAll('#allMov,#allPng,.sv,.mv,.pv,#updGo').forEach(x => x.disabled = b); $('bar').hidden = $('stop').hidden = !b; };
  lockUi(true);
  try {
    for (const k of list) {
      const o = await options(k), at = p => { $('bar').value = (done + p) / list.length; }; tell(`輸出 ${done + 1}／${list.length}：${titleOf(k)}`); at(0);
      if (kind === 'png') { const v = newCanvas(1, 1); await drawCard(v, parsed(k), o); path = (await api('png', { project: P, name: fname(k) }, await new Promise(r => v.toBlob(r, 'image/png')))).path; }
      else path = await movie(k, o, P, at);
      if (stop) break; done++;
    }
    tell(stop ? `已停止，完成 ${done} 張。` : `完成 ${done} 張，用了 ${Math.max(1, Math.round((Date.now() - t0) / 1000))} 秒。${list.length === 1 ? path : '按「打開輸出資料夾」就看得到。'}`);
  } finally { busy = false; lockUi(false); }
}
async function movie(k, o, P, at) {
  const fmt = $('format').value, fps = +$('fps').value, A = await makeAnim(parsed(k), o), v = newCanvas(VW, VH), c = v.getContext('2d', { willReadFrequently: true }), n = Math.round(A.dur * fps);
  const under = fmt === 'mov' ? null : newCanvas(VW, VH), u = under?.getContext('2d', { willReadFrequently: true }), back = fmt === 'view' ? await img(viewBg) : null;
  const { id } = await api('render-start', { project: P, name: fname(k), fps, w: VW, h: VH, kind: fmt === 'mov' ? 'mov' : 'mp4' });
  try {
    let wait = Promise.resolve(); // 一邊畫下一格一邊送上一格
    for (let f = 0; f < n && !stop; f++) {
      drawFrame(c, A, f / fps); let src = c;
      if (u) { if (back) u.drawImage(back, 0, 0, VW, VH); else { u.fillStyle = fmt === 'green' ? '#00ff00' : '#000'; u.fillRect(0, 0, VW, VH); } u.drawImage(v, 0, 0); src = u; }
      const d = src.getImageData(0, 0, VW, VH).data.buffer; await wait; wait = api('frame', { id }, d); wait.catch(() => {}); at(f / n);
      if (f % 4 === 0) await new Promise(r => setTimeout(r));
    }
    await wait;
  } catch (e) { await api('render-cancel', { id }).catch(() => {}); throw e; }
  return (await api(stop ? 'render-cancel' : 'render-end', { id })).path;
}

// 預覽時墊在字卡後面的遊戲截圖
function setView(src) { viewBg = src; const t = $('viewCss') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'viewCss' })); t.textContent = src ? `.view{background:url("${src}") center/cover}` : ''; }

// ── 專案 ──
async function save() {
  const d = { cards, customBg, viewBg, sweep: $('sweep').checked, flicker: $('flicker').checked }; FIELDS.forEach(f => d[f] = $(f).value);
  const r = await api('project-save', { name: project() }, JSON.stringify(d));
  if (![...$('open').options].some(o => o.value === r.name)) $('open').add(new Option(r.name, r.name), 1);
  await api('settings', {}, JSON.stringify({ last: r.name }));
}
async function openProject(name) {
  const d = await api('project-load', { name });
  FIELDS.forEach(f => { if (d[f] != null) $(f).value = d[f]; if (!$(f).value && $(f).options) $(f).selectedIndex = 0; }); $('sweep').checked = !!d.sweep; $('flicker').checked = !!d.flicker; setView(d.viewBg || ''); customBg = d.cards ? d.customBg || '' : '';
  if (d.cards) cards = d.cards.map(k => newCard(k.style, k.text, { look: k.look || '', icons: k.icons || [], images: k.images || [] }));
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
FIELDS.forEach(f => $(f).addEventListener('input', changed)); $('sweep').onchange = $('flicker').onchange = queueSave; $('project').onchange = queueSave;
$('open').onchange = guard(async e => { const n = e.target.value; e.target.value = ''; if (!n || busy) return; clearTimeout(saver); await save(); await openProject(n); tell('已開啟「' + n + '」。'); });
$('viewPick').onclick = () => $('viewFile').click(); $('viewReset').onclick = () => { setView(''); queueSave(); }; $('bgPick').onclick = () => $('bgFile').click(); $('bgReset').onclick = () => { customBg = ''; changed(); };
$('viewFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { setView(await shrink(f, 1920, 1080, true)); queueSave(); } });
$('bgFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { customBg = await shrink(f, 1920, 1080, true); changed(); } });
$('allMov').onclick = guard(() => batch([...cards], 'video')); $('allPng').onclick = guard(() => batch([...cards], 'png'));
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
  s.projects.forEach(n => $('open').add(new Option(n, n)));
  if (s.settings.last && s.projects.includes(s.settings.last)) await openProject(s.settings.last); else { cards = fromText(FIRST); select(0, true); await render(); tell('這是範例，點右邊的字卡就能改。'); }
  loaded = true; if (!s.ffmpeg) tell('找不到 ffmpeg，目前只能存 PNG。重新雙擊「一鍵安裝並啟動.bat」就會安裝。', true);
  checkUpdate(true, s.settings.skip); document.body.dataset.ready = 1;
})();
