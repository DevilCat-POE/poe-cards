// 從字幕（SRT／VTT／SBV）找適合上字卡的地方。候選格式跟「一次貼上」一樣：{ style, text, t 秒數 }
const TIME_OF = s => s.trim().replace(',', '.').split(':').reduce((a, b) => a * 60 + parseFloat(b), 0);
function parseSrt(raw) {
  const out = []; let cur = null;
  for (const l of raw.replace(/\ufeff/g, '').replace(/\r\n?/g, '\n').split('\n')) {
    const m = /^\s*((?:\d+:)?\d{1,2}:\d{1,2}[.,]\d{1,3})\s*(?:-->|,)\s*((?:\d+:)?\d{1,2}:\d{1,2}[.,]\d{1,3})/.exec(l);
    if (m) { cur = { t: TIME_OF(m[1]), e: TIME_OF(m[2]), text: '' }; out.push(cur); } else if (!l.trim()) cur = null; else if (cur) cur.text += (cur.text ? ' ' : '') + l.trim().replace(/<[^>]+>/g, '');
  }
  return out.filter(c => c.text);
}
const HEAD_JUNK = /^(?:然後呢?|那麼?(?![條個些隻把套種麼])|所以(?:說)?|就是說?|其實|基本上|大概|應該說|老實說|換句話來?說|好|欸|誒|阿|啊|蛤|哎呀|對|而且|但是?|不過|可是|因為|如果|以至於|以及|你看|看到嗎|OK|再來呢?|首先呢?|當然|反正|剛剛|這時候)+[ ，]*(?=.{3})/i;
const tidy = s => { s = s.replace(/[(（][^)）]*[)）]/g, '').trim(); for (let i = 0; i < 3; i++) s = s.replace(HEAD_JUNK, ''); return s.replace(/(.{2,8})[ ，]?\1+/g, '$1').replace(/(?:的話|左右而已|而已|啊|喔|齁|啦|嘛|耶|呢|吧|對不對|對吧|有沒有|看到嗎|這樣子?|好不好|OK)+$/i, '').replace(/^[，。、 %的嘛]+|[，。、,. ]+$/g, '').trim(); };
const cutTo = (s, n) => [...s].length <= n ? s : [...s].slice(0, n).join('');
const DENSITY = { few: 50, mid: 24, many: 11 }; // 平均幾秒一張
const SAY = /^(?:這(?:邊|裡|個|把|隻|條|東西|件)|那(?:個|邊|把)|它|他|你|我們?|我這?把?|我的)+(?:本身|現在|這邊|可以|就|會|是|有|還是|還|也|都|只)*的?(?=.{3})/;
const fact = s => { // 「78%全抗」→「全抗：78%」；句子太長或只有數字就放棄
  s = s.replace(SAY, '').trim(); const m = /^([+\-]?\d[\d.,~到\-]*(?:%|倍|萬|D|C|秒|根|點|級|孔|插槽))(?:的)?(更多|更少|增加|減少)?(?:的)?([^\d%]{2,9})$/i.exec(s); if (m) return `${m[3]}：${m[2] || ''}${m[2] ? ' ' : ''}*${m[1]}*`;
  const n = [...s].length; return n >= 5 && n <= 20 && /[\u4e00-\u9fff]{2}/.test(s) ? s : '';
};
function pickCards(cues, dense = 'mid', memeNames = []) { // 不用 AI 的版本：條列、連續數值、提問、結論、警告、前後對比、情緒
  const u = []; for (const c of cues) { const s = tidy(c.text); if (!s) continue; const l = u.at(-1); if (l && l.n < 5 && c.t - l.e < .5 && !/[？?]$/.test(l.s)) { l.s = tidy(l.s + s); l.e = c.e; l.raw += c.text; } else u.push({ t: c.t, e: c.e, s, raw: c.text }); u.at(-1).n = [...u.at(-1).s].length; }
  u.forEach(x => { x.m = findMarks(x.s); }); const unit = x => x.m.some(h => h.kind === 'num' && /%|倍|萬|秒|D$|精魂|點|孔|插槽/.test(x.s.slice(h.a, h.b + 2)));
  const cand = [], add = (i, j, style, text, score) => { if (text && !/^\s*$/.test(text)) cand.push({ i, j, style, text, t: u[i].t, score, end: u[j].e }); }, near = (i, d = 1) => u[i + d] && Math.abs(u[i + d].t - u[i].e) < 1.2 ? u[i + d].s : '';
  const topic = (a, b) => { const n = {}; for (let i = Math.max(0, a); i <= Math.min(u.length - 1, b); i++) for (const h of u[i].m) { const w = u[i].s.slice(h.a, h.b); if (h.kind !== 'name' && h.kind !== 'term' || /^(?:傷害|擊中|增加|召喚|物理傷害|效用|力量|範圍|存在範圍|攻擊傷害|生命|魔力|暴擊|插槽|裂痕)$/.test(w)) continue; n[w] = (n[w] || 0) + (h.kind === 'name' ? 1.6 : 1) + [...w].length * .12; } return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0]; };
  const ORD = /^第?([一二三四五六七八九])(?:個|點|件事?|種|步)?(?:結果|就?是|呢)?[，、 ]?/, INTRO = /^.*?(?:接下來|我們|先|就)*(?:來看|來講|來說|介紹|講講|看看|講)(?:一下)?/;
  for (let i = 0; i < u.length; i++) { // 第一、第二、第三…
    if (!/^第一(?:個|點|件|種|步|，|就|是)/.test(u[i].s)) continue; const items = [i]; let want = 1; for (let j = i + 1; j < u.length && u[j].t - u[items.at(-1)].t < 90; j++) { const m = /^(?:再來|然後|接著)?第([一二三四五六七八九])/.exec(u[j].s); if (m && '一二三四五六七八九'.indexOf(m[1]) === want) { items.push(j); want++; } }
    if (items.length < 2) continue; const line = j => { let s = u[j].s.replace(/^(?:再來|然後|接著)/, '').replace(ORD, ''); if ([...s].length < 9 && u[j + 1] && !items.includes(j + 1)) s = (s ? s + '：' : '') + (u[j + 1].s.startsWith(s) ? u[j + 1].s.slice(s.length) : u[j + 1].s); return cutTo(s, 24); };
    const pre = [u[i - 1], u[i - 2]].filter(Boolean), head = pre.map(x => INTRO.test(x.s) ? x.s.replace(INTRO, '') : /[二兩三四五六幾]\s*(?:個|點|件|種|步)/.test(x.s) ? x.s : '').find(Boolean); add(i, items.at(-1), items.length > 2 ? 'wide' : 'panel', [cutTo(head || topic(i - 4, items.at(-1)) || '重點整理', 10), items.map(line).join('\n\n')].join('\n'), 24 + items.length);
  }
  for (let i = 0; i < u.length; i++) { // 一小段時間裡連續講好幾個數值 → 整理卡
    if (!unit(u[i]) || !fact(u[i].s)) continue; const g = []; for (let j = i; j < u.length && u[j].t - u[i].t < 22 && g.length < 4; j++) { const f = unit(u[j]) && fact(u[j].s); if (f && !g.some(q => q.f === f || q.f.slice(0, 5) === f.slice(0, 5))) g.push({ j, f }); }
    const ti = topic(i - 7, (g.at(-1)?.j ?? i) + 2); if (g.length >= 3 && ti) add(i, g.at(-1).j, 'panel', ti + '\n' + g.map(q => q.f).join('\n\n'), 13 + g.length);
  }
  let lastMood = ''; u.forEach((x, i) => {
    const has = k => x.m.some(h => h.kind === k), nx = near(i), two = nx && [...nx].length <= 18 && [...nx].length >= 3 ? nx : '', with2 = s => s + (two ? '\n' + two : ''); let m;
    if (m = /^(.{0,8}?)從(\d[\d.]*(?:%|萬)?.{0,4}?)(?:變成?|到)(\d[\d.]*(?:%|萬)?)(.{0,6})$/.exec(x.s)) add(i, i, 'pop', `${m[2].trim()} → ${m[3]}${m[4]}` + (topic(i - 5, i + 1) ? '\n' + topic(i - 5, i + 1) : ''), 11);
    if (/怎麼(?!說|樣)|為什麼.{2}|是什麼|怎麼辦|要怎麼|哪一?[個把種]/.test(x.s) && x.n >= 5 && x.n <= 15 && !/^(?:為什麼|怎麼)[他你我]|知道|覺得|我懂|可以怎麼/.test(x.s)) add(i, i, 'bar', x.s.replace(/[呢嗎啊]+$/, '') + '？' + (two ? '\n' + two : ''), 12);
    if (/結論|重點是|最重要|關鍵是|總結/.test(x.s) && x.n <= 18) { const s = x.s.replace(/^.*?(?:結論(?:就)?是?|重點是|關鍵是|總結)/, '') || two; if ([...s].length >= 4) add(i, i, 'pop', cutTo(s, 14) + (s !== two && two ? '\n' + two : ''), 12); }
    if (/接下來|我們來看|介紹一下|跟大家講/.test(x.s) && x.n <= 16 && topic(i, i + 5)) add(i, i, 'bar', topic(i, i + 5) + (two ? '\n' + two : ''), 7);
    if (has('warn') && x.n >= 5 && x.n <= 14) add(i, i, i % 3 ? 'bar' : 'pop', with2(x.s), 10);
    if (has('punch') && x.n >= 4 && x.n <= 11) add(i, i, 'pop', with2(x.s), 8);
    if (has('num') && unit(x) && x.n >= 5 && x.n <= 14) { const f = x.s.replace(SAY, ''), ti = topic(i - 4, i + 1); if ([...f].length >= 4) ti && !f.includes(ti) ? add(i, i, 'bar', ti + '\n' + f, 6) : add(i, i, 'pop', f, 5); }
    else if (has('name') && x.n >= 3 && x.n <= 10) add(i, i, 'bar', with2(x.s), 4);
    const mood = MOODS.find(q => q[0].test(x.raw)); if (mood && mood[1] !== lastMood) { lastMood = mood[1]; const mm = memeNames.filter(n => mood[2].test(n)), cap = x.n <= 9 ? x.s : ''; mm.length && i % 3 === 0 ? add(i, i, 'meme', mm[i % mm.length], 6.5) : add(i, i, 'stick', mood[1] + (cap ? '\n' + cap : ''), 6); }
  });
  const gap = DENSITY[dense] || 24, max = Math.max(4, Math.round((u.at(-1)?.e || 0) / gap)), out = [], used = new Map(), fun = c => c.style === 'stick' || c.style === 'meme';
  for (const c of cand.sort((a, b) => b.score - a.score)) { if (out.length >= max) break; const key = fun(c) ? c.text.split('\n')[0] : c.text; if ((used.get(key) || 0) >= (fun(c) ? 2 : 1) || fun(c) && out.filter(fun).length > max * .25) continue; if (out.some(o => c.i <= o.j + 1 && o.i <= c.j + 1 || c.t < o.end + gap * .22 && o.t < c.end + gap * .22)) continue; used.set(key, (used.get(key) || 0) + 1); out.push(c); }
  return out.sort((a, b) => a.t - b.t).map(({ style, text, t }) => ({ style, text, t }));
}
const clock = t => { t = Math.max(0, Math.round(t)); const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const cueLines = cues => cues.map(c => `[${clock(c.t)}] ${c.text}`);
const askFor = (lines, n, memeNames = []) => `你是遊戲影片的剪輯助理。下面是流亡黯道影片的字幕，每行開頭是時間。請做出 ${n} 張字卡：觀眾需要記住的數值、步驟、裝備比較、前後對比、警告、結論、提問、段落開頭，還有適合做效果的吐槽。閒聊、重複、鋪陳不用。

只輸出字卡，照這個格式，每張之間空一行，不要加任何說明：

[直 3:12] 標題（最多 6 字，放畫面旁邊的整理卡，2 到 4 點）
重點（最多 5 字）：說明（最多 20 字，最重要的詞用 *星號* 包起來）
重點：說明

[橫 5:40] 標題（最多 6 字，全螢幕段落卡，3 到 4 點，整支影片只用幾次）
重點：說明

[大字 7:05] 結論、驚嘆或吐槽（最多 8 字）
第二行（可省略）

[條 8:30] 段落標題或提問（最多 10 字）
補充一句（最多 18 字，可省略）

[貼圖 9:15] 貼圖名稱
配的短句（最多 8 字，可省略）
${memeNames.length ? `
[迷因 9:40] 迷因名稱
` : ''}
規則：
- 方括號裡的時間照字幕抄，用那段話開始的時間，並且照時間排序。
- 數值和遊戲名詞照字幕寫，不要自己補充字幕沒有的資訊。字幕是語音辨識來的，明顯的錯字可以依上下文改正。講者說錯又改口的，用最後講的那個。
- 不要把口語原句整句搬上去，改寫成觀眾一眼看懂的短句。
- 大部分用 [條]、[直]、[大字]；[貼圖]${memeNames.length ? '和 [迷因]' : ''} 合計不超過五分之一，只放在有情緒的地方。
- 貼圖名稱只能從這裡選：${[...Object.keys(SYMS), ...Object.keys(EMOJI)].join('、')}${memeNames.length ? `
- 迷因名稱只能從這裡選，照抄：${memeNames.slice(0, 90).join(' ｜ ')}` : ''}

字幕：
${lines.join('\n')}`;
