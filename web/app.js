const $ = i => document.getElementById(i), right = $('right');
const FIELDS = ['text', 'look', 'side', 'dur', 'fps', 'popfont']; // 跟著專案存
let icons = {}, customBg = '', viewBg = '', bgImg, bgUrl, cards = [], run = 0, timer, saver, target, busy = false, stop = false, playing = 0, loaded = false, current = '';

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

// ── 圖片：縮到需要的大小再存進專案 ──
async function shrink(file, w, h, cover) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url), k = cover ? Math.max(w / im.width, h / im.height) : Math.min(1, w / im.width, h / im.height);
    const v = newCanvas(cover ? w : Math.max(1, im.width * k | 0), cover ? h : Math.max(1, im.height * k | 0));
    v.getContext('2d').drawImage(im, (v.width - im.width * k) / 2, (v.height - im.height * k) / 2, im.width * k, im.height * k);
    return cover ? v.toDataURL('image/jpeg', .9) : v.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
const cache = new Map();
async function img(src) { if (!cache.has(src)) cache.set(src, await loadImg(src)); return cache.get(src); }

const canIcon = k => k.style === 'panel' || k.style === 'wide';
async function options(k) {
  const src = customBg || BG; if (src !== bgUrl) { bgImg = await loadImg(src); bgUrl = src; }
  return { bg: bgImg, look: $('look').value, popFont: $('popfont').value.trim().replace(/["\\]/g, ''), side: $('side').value, sweep: $('sweep').checked,
    dur: Math.max(2, Math.min(20, +$('dur').value || 5)), icons: canIcon(k) && icons[k.title] ? await Promise.all(icons[k.title].map(img)) : [] };
}

function figure(i) {
  const f = document.createElement('figure');
  f.innerHTML = '<div class="view"><canvas></canvas></div><figcaption><span></span><button class="pv">播放動態</button><button class="ic">加圖示</button><button class="sv">存 PNG</button><button class="mv">存 MOV</button></figcaption>';
  const on = (c, fn) => f.querySelector(c).onclick = guard(fn);
  on('.pv', () => play(i)); on('.sv', () => batch([i], 'png')); on('.mv', () => batch([i], 'mov'));
  on('.ic', () => { const k = cards[i].title; if (icons[k]) { delete icons[k]; changed(); } else { target = k; $('pick').click(); } });
  f.ondragover = e => { e.preventDefault(); f.classList.add('drop'); }; f.ondragleave = () => f.classList.remove('drop');
  f.ondrop = e => { e.preventDefault(); f.classList.remove('drop'); if (canIcon(cards[i])) addIcons(cards[i].title, e.dataTransfer.files); };
  return f;
}
async function render() {
  const me = ++run; playing++; cards = parseCards($('text').value, 'panel');
  while (right.children.length > cards.length) right.lastChild.remove();
  while (right.children.length < cards.length) right.append(figure(right.children.length));
  for (let i = 0; i < cards.length; i++) {
    const k = cards[i], f = right.children[i], cv = newCanvas(1, 1);
    await drawCard(cv, k, await options(k)); if (me !== run) return;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', k.title);
    f.className = k.style; f.querySelector('canvas').replaceWith(cv);
    f.querySelector('span').textContent = NAMES[k.style];
    const b = f.querySelector('.ic'); b.hidden = !canIcon(k); b.textContent = icons[k.title] ? '移除圖示' : '加圖示';
  }
}
function changed() { clearTimeout(timer); timer = setTimeout(guard(render), 200); if (loaded) { clearTimeout(saver); saver = setTimeout(guard(save), 900); } }

async function play(i) {
  if (busy) return; await render(); const me = playing, k = cards[i], f = right.children[i], A = await makeAnim(k, await options(k)), v = newCanvas(VW, VH), c = v.getContext('2d');
  if (me !== playing) return;
  f.classList.add('playing'); f.querySelector('canvas').replaceWith(v); const t0 = performance.now();
  const step = now => { if (me !== playing) return; const t = (now - t0) / 1000; if (t >= A.dur) return guard(render)(); drawFrame(c, A, t); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ── 輸出 ──
const fname = i => String(i + 1).padStart(2, '0') + '_' + (plain(cards[i].title).trim() || '字卡');
async function batch(list, kind) {
  if (busy) return; if (!list.length) return tell('先打一張字卡的文字。', true);
  clearTimeout(timer); await render(); busy = true; stop = false; const P = project(), t0 = Date.now(); let done = 0, path = '';
  const lockUi = b => { document.querySelectorAll('#allMov,#allPng,.sv,.mv,.pv').forEach(x => x.disabled = b); $('bar').hidden = $('stop').hidden = !b; };
  lockUi(true);
  try {
    for (const i of list) {
      const k = cards[i], o = await options(k), at = p => { $('bar').value = (done + p) / list.length; };
      tell(`輸出 ${done + 1}／${list.length}：${plain(k.title)}`); at(0);
      if (kind === 'png') {
        const v = newCanvas(1, 1); await drawCard(v, k, o);
        path = (await api('png', { project: P, name: fname(i) }, await new Promise(r => v.toBlob(r, 'image/png')))).path;
      } else path = await movie(k, o, P, fname(i), at);
      if (stop) break; done++;
    }
    tell(stop ? `已停止，完成 ${done} 張。` : `完成 ${done} 張，用了 ${Math.max(1, Math.round((Date.now() - t0) / 1000))} 秒。${list.length === 1 ? path : '按「打開輸出資料夾」就看得到。'}`);
  } finally { busy = false; lockUi(false); }
}
async function movie(k, o, P, name, at) {
  const fps = +$('fps').value, A = await makeAnim(k, o), v = newCanvas(VW, VH), c = v.getContext('2d', { willReadFrequently: true }), n = Math.round(A.dur * fps);
  const { id } = await api('render-start', { project: P, name, fps, w: VW, h: VH });
  try {
    let wait = Promise.resolve(); // 一邊畫下一格一邊送上一格
    for (let f = 0; f < n && !stop; f++) {
      drawFrame(c, A, f / fps); const d = c.getImageData(0, 0, VW, VH).data.buffer;
      await wait; wait = api('frame', { id }, d); wait.catch(() => {}); at(f / n);
      if (f % 4 === 0) await new Promise(r => setTimeout(r));
    }
    await wait;
  } catch (e) { await api('render-cancel', { id }).catch(() => {}); throw e; }
  return (await api(stop ? 'render-cancel' : 'render-end', { id })).path;
}

// 預覽時墊在字卡後面的遊戲截圖，不會輸出
function setView(src) { viewBg = src; const t = $('viewCss') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'viewCss' })); t.textContent = src ? `.view{background:url("${src}") center/cover}` : ''; }

// ── 專案 ──
async function save() {
  const d = { icons, customBg, viewBg, sweep: $('sweep').checked }; FIELDS.forEach(f => d[f] = $(f).value);
  const name = project(); const r = await api('project-save', { name }, JSON.stringify(d));
  if (![...$('open').options].some(o => o.value === r.name)) $('open').add(new Option(r.name, r.name), 1);
  await api('settings', {}, JSON.stringify({ last: r.name }));
}
async function openProject(name) {
  const d = await api('project-load', { name });
  FIELDS.forEach(f => { if (d[f] != null) $(f).value = d[f]; }); icons = d.icons || {}; customBg = d.customBg || ''; $('sweep').checked = !!d.sweep; setView(d.viewBg || '');
  $('project').value = current = name; await render();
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
$('updCheck').onclick = () => checkUpdate(false);
$('updLater').onclick = () => $('upd').hidden = true;
$('updSkip').onclick = guard(async () => { await api('settings', {}, JSON.stringify({ skip: info.version })); $('upd').hidden = true; });
$('updGo').onclick = guard(async () => {
  if (busy) return tell('輸出完再更新。', true);
  $('updGo').disabled = true; $('upd').querySelector('span').textContent = '更新中，請不要關閉視窗…';
  try { clearTimeout(saver); await save(); await api('update-apply'); await api('restart'); }
  catch (e) { $('updGo').disabled = false; $('upd').querySelector('span').textContent = '更新失敗，檔案沒有完整更新時可以雙擊「手動更新.bat」。'; throw e; }
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 500)); try { const v = await (await fetch('/ping')).json(); if (v.version === info.version) return location.reload(); } catch {} }
  tell('已更新，請關掉視窗重新開啟。');
});

// ── 事件 ──
FIELDS.forEach(f => $(f).addEventListener('input', changed)); $('sweep').onchange = changed;
$('project').onchange = () => { current = project(); changed(); };
$('open').onchange = guard(async e => { const n = e.target.value; e.target.value = ''; if (!n || busy) return; clearTimeout(saver); await save(); await openProject(n); tell('已開啟「' + n + '」。'); });
const addIcons = guard(async (key, files) => {
  const l = []; for (const f of files) if (f.type.startsWith('image/')) l.push(await shrink(f, 512, 512));
  if (!l.length) throw new Error('這個檔案讀不到圖片，換 PNG 或 JPG 試試。'); icons[key] = l; changed();
});
$('pick').onchange = e => { const l = [...e.target.files]; e.target.value = ''; addIcons(target, l); };
$('viewPick').onclick = () => $('viewFile').click(); $('viewReset').onclick = () => { setView(''); changed(); };
$('viewFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { setView(await shrink(f, 1280, 720, true)); changed(); } });
$('bgPick').onclick = () => $('bgFile').click(); $('bgReset').onclick = () => { customBg = ''; changed(); };
$('bgFile').onchange = guard(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { customBg = await shrink(f, 1242, 2208, true); changed(); } });
const SAMPLE = { 直: '標題\n重點：說明', 橫: '標題\n重點一：說明\n重點二：說明\n重點三：說明', 大字: '大字第一行\n第二行', 條: '段落標題\n補充一句' };
document.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => {
  const t = $('text'); t.value = (t.value.trimEnd() + '\n\n[' + b.dataset.tag + '] ' + SAMPLE[b.dataset.tag]).trimStart(); t.focus(); t.scrollTop = 1e6; changed();
});
$('allMov').onclick = guard(() => batch(cards.map((_, i) => i), 'mov')); $('allPng').onclick = guard(() => batch(cards.map((_, i) => i), 'png'));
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
`); tell('已複製。貼給 Claude，後面接上講稿或 SRT，再把結果貼回左邊的文字框。');
});

guard(async () => {
  new EventSource('/alive');
  const s = await api('state'); $('ver').textContent = 'v' + s.version; $('out').value = s.out;
  s.projects.forEach(n => $('open').add(new Option(n, n)));
  if (s.settings.last && s.projects.includes(s.settings.last)) await openProject(s.settings.last); else await render();
  loaded = true; if (!s.ffmpeg) tell('找不到 ffmpeg，目前只能存 PNG。重新雙擊「一鍵安裝並啟動.bat」就會安裝。', true);
  checkUpdate(true, s.settings.skip); document.body.dataset.ready = 1;
})();
