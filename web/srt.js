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
function pickCards(cues, dense = 'mid', memeNames = [], strict = false) { // 不用 AI 的版本：條列、連續數值、提問、結論、警告、前後對比、情緒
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
    if (m = /^(.{0,8}?)從(\d[\d.]*(?:%|萬)?.{0,4}?)(?:變成?|到)(\d[\d.]*(?:%|萬)?)(.{0,6})$/.exec(x.s)) add(i, i, 'count', (topic(i - 5, i + 1) || '數值變化') + `\n${m[2].trim()} → ${m[3]}${m[4]}`, 11);
    if (/訂閱|小鈴鐺/.test(x.s) && /按|記得|幫|開啟|歡迎|可以/.test(x.s) && !/訂閱制|取消/.test(x.s)) add(i, i, 'subs', '頻道名稱\n訂閱', 14);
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
  for (const c of cand.sort((a, b) => b.score - a.score)) { if (strict && !(c.score >= 24 || c.style === 'count' || c.style === 'subs' || c.style === 'bar' && c.score === 12 && !/[他你我這那]|一下|怎麼那麼/.test(c.text.split('\n')[0]))) continue; if (out.length >= max) break; const key = fun(c) ? c.text.split('\n')[0] : c.text; if ((used.get(key) || 0) >= (fun(c) ? 2 : 1) || fun(c) && out.filter(fun).length > max * .25) continue; if (out.some(o => c.i <= o.j + 1 && o.i <= c.j + 1 || c.t < o.end + gap * .22 && o.t < c.end + gap * .22)) continue; used.set(key, (used.get(key) || 0) + 1); out.push(c); }
  return out.sort((a, b) => a.t - b.t).map(({ style, text, t }) => ({ style, text, t }));
}
const clock = t => { t = Math.max(0, Math.round(t)); const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const cueLines = cues => cues.map(c => `[${clock(c.t)}] ${c.text}`);
const FORMATS = names => `[直 3:12] 標題（最多 6 字，放畫面旁邊的整理卡，2 到 4 點）
重點（最多 5 字）：說明（最多 16 字，最重要的詞用 *星號* 包起來）

重點：說明

[橫 5:40] 標題（最多 6 字，全螢幕段落卡，3 到 4 點，整支影片最多 3 次，用在流程或總整理）
重點：說明

重點：說明

[大字 7:05] 結論、驚嘆或吐槽（最多 8 字）
第二行（最多 12 字，可省略）

[條 8:30] 段落標題或提問（最多 10 字）
答案或補充（最多 16 字，可省略）

[數字 8:50] 這個數字是什麼（最多 8 字）
3000 萬 → 1.2 億（有前後就這樣寫，只有一個數字就只寫那個）

[對比 9:00] 標題（最多 8 字）
前面的名稱：數值

後面的名稱：數值

[排行 9:05] 標題（最多 8 字，3 到 5 名，每一名都要有數值）
名稱：數值

名稱：數值

[貼圖 9:15] 貼圖名稱
配的短句（最多 8 字，可省略）
${names.length ? `
[迷因 9:40] 迷因名稱
` : ''}`;
// 每種字卡要多少：0 不要、1 少量、2 普通、3 多用。標題條預設少量
const MIX = { panel: ['側邊整理卡', '直', 3], pop: ['綜藝大字', '大字', 2], bar: ['標題條', '條', 1], wide: ['全螢幕段落卡', '橫', 1], motion: ['數字、對比、排行', '數字', 2] }, MIX_LV = ['不要', '少量', '普通', '多用'], MIX_CAP = [0, .1, .35, 1];
const mixKey = s => isMotion(s) ? 'motion' : s, mixOf = mix => Object.fromEntries(Object.entries(MIX).map(([k, v]) => [k, mix?.[k] ?? v[2]])), capOf = (lv, total) => lv ? Math.max(lv === 3 ? total : 1, Math.round(total * MIX_CAP[lv])) : 0;
function mixRule(mix, n) { // 寫進提示，讓 AI 一開始就照比例寫
  const m = mixOf(mix), tag = k => k === 'motion' ? '[數字]、[對比]、[排行]' : `[${MIX[k][1]}]`, by = lv => Object.keys(MIX).filter(k => m[k] === lv).map(tag).join('、'), few = Object.keys(MIX).filter(k => m[k] === 1).map(k => `${tag(k)} 最多 ${capOf(1, n)} 張`).join('，');
  return `- 種類比例要照做：${[by(3) && `以 ${by(3)} 為主`, by(2) && `${by(2)} 適量`, few && `${few}，只用在非它不可的地方`, by(0) && `完全不要用 ${by(0)}`].filter(Boolean).join('；')}。${m.bar < 2 && m.panel ? '同一段講了兩件以上的事，就合成一張 [直]，不要拆成好幾張 [條]。' : ''}`;
}
function recast(text, from, to) { // 換種類時把文字換成那一種的寫法
  if (from === to) return text; const p = readCard(isList(from) && !/\n\n/.test(text) ? eachLine(from, text) : text), t = rich(chars(p.title));
  if (isList(from) && !isList(to)) { const q = p.items[0]; return [t, q && (q.head ? q.head + '：' + q.body : q.body).split('\n')[0]].filter(Boolean).join('\n'); }
  if (!isList(from) && isList(to)) return [t, p.lines.join('\n\n')].filter(Boolean).join('\n'); return text;
}
function applyMix(list, mix) { // 超過比例的：標題條改成大字或整理卡，不適合改的就拿掉
  const m = mixOf(mix), real = list.filter(c => !isFun(c)), total = real.length, over = new Set();
  for (const k of Object.keys(MIX)) { const l = real.filter(c => mixKey(c.style) === k), cap = capOf(m[k], total); if (l.length <= cap) continue; const keep = new Set([...Array(cap)].map((_, i) => l[Math.floor((i + .5) * l.length / cap)])); l.forEach(c => keep.has(c) || over.add(c)); }
  const room = k => capOf(m[k], total) - real.filter(c => mixKey(c.style) === k && !over.has(c)).length, left = { pop: room('pop'), panel: room('panel') };
  return list.flatMap(c => { if (!over.has(c)) return [c]; if (isMotion(c.style)) return []; const p = readCard(c.text), n = [...plain(p.title)].length, two = isList(c.style) ? p.items.length : p.lines.length, to = c.style !== 'panel' && left.panel > 0 && two > 1 ? 'panel' : c.style !== 'pop' && left.pop > 0 && n <= 9 ? 'pop' : ''; if (!to) return []; left[to]--; return [{ ...c, style: to, text: recast(c.text, c.style, to) }]; });
}
// 口語原句 → 可以上畫面的字卡。給 AI 看差別在哪
const GOOD = `字幕：「我們現在常駐護甲大概就是四萬左右嘛」「然後你看這邊承受傷害有百分之二十五會套用到魔力」「每秒回血回百分之七」
不行：[直] 護甲／然後你看這邊承受傷害：25%／四萬左右嘛
可以：[直 3:00] 防禦面
承傷轉魔力：*25%*

護甲：常駐 *4 萬*

生命回復：每秒 *7%*

字幕：「聰明的你一定會問了 那你不拿權杖不是很虧嗎」「其實真的還好 因為我們的傷害不是從那邊來的」
不行：[條] 聰明的你一定會問了
可以：[條 5:50] 不拿權杖很虧？
傷害不是從權杖來的

字幕：「欸這個東西真的蠻扯的」「等一下喔我看一下」「好像是這樣子」
可以：不做。沒有觀眾需要記住的東西。`;
const planAsk = lines => `你是遊戲影片的企劃。下面是一支流亡黯道影片的語音辨識字幕，每行開頭是時間，會有很多同音錯字。先讀完整支，只輸出下面四段，不要其他說明：

主題：這支影片在講什麼（一句話）
段落：照時間列出 4 到 12 個段落，每行「時間 段落名稱（最多 10 字）」
重點：觀眾看完最該記住的 8 到 20 件事，每行「時間 內容」，數值照字幕抄，講者說錯又改口的用最後講的那個
錯字：同一個名詞被辨識成不同寫法的，列出「錯的 → 對的」。只列你有把握的，沒有就寫「無」

字幕：
${lines.join('\n')}`;
const askFor = (lines, n, memeNames = [], plan = '', mix = null) => `你是遊戲影片的剪輯師，要幫一支流亡黯道影片做字卡。下面是字幕，每行開頭是時間。${plan ? '\n\n這支影片的整理（已經讀過整支）：\n' + plan.trim() + '\n' : ''}
做${/^\d/.test(n) ? '最多 ' : ' '}${n} 張字卡。寧可少，也不要湊數：每一張都要能直接放進影片，不用再改字。

一張好字卡要同時符合：
1. 觀眾只看字卡、沒聽聲音也懂。
2. 講的是數值、步驟、裝備比較、前後對比、警告、結論、提問，或真的好笑的吐槽。
3. 是改寫過的短句，不是口語原句。不能有「就是」「然後」「這個東西」「我們這邊」「的話」「看一下」，也不能是講到一半的句子。
4. 標題寫出主題是誰或什麼，不能只寫「閃避」「護甲」這種看不出在講什麼的詞。

範例：
${GOOD}

只輸出字卡，照這個格式，每張之間空一行，不要加任何說明：

${FORMATS(memeNames)}
規則：
- 方括號裡的時間照字幕抄，用那段話開始的時間，並且照時間排序。兩張至少隔 6 秒。
- 數值一定要在字幕那段時間附近真的有講到，不要自己算、不要補充。不確定就不做。
- 明顯的錯字依上下文改正${plan ? '，名詞用上面「錯字」整理好的寫法' : ''}。同一件事只做一張。
${mixRule(mix, parseInt(n) || 20)}
- 講到數值變化用 [數字]，兩邊比較用 [對比]，三個以上能比大小的數值才用 [排行]。[貼圖]${memeNames.length ? '和 [迷因]' : ''} 合計不超過六分之一，只放在有情緒的地方。
- 貼圖名稱只能從這裡選：${[...Object.keys(CATS), ...Object.keys(SYMS)].join('、')}${memeNames.length ? `
- 迷因名稱只能從這裡選，照抄：${memeNames.slice(0, 90).join(' ｜ ')}` : ''}
- 輸出前自己檢查一次：每張拿掉前後文還看得懂嗎？數值對得上嗎？不行的就刪掉。

字幕：
${lines.join('\n')}`;
const reviewAsk = (list, cues, plan, mix) => `你是很挑剔的影片總監。下面是剪輯師交來的字卡，每張附上那段時間的字幕原文。請審稿：
- 刪掉：看不懂在講誰、口語原句、講到一半的句子、沒有資訊的、跟別張重複的。
- 修正：數值或名詞跟字幕原文對不上的、太長的、標題太籠統的。字幕原文沒有的數值一律拿掉。
- 好的照原樣留著。不要新增字卡，也不要改時間。可以換標記、把相鄰又同主題的幾張合成一張 [直]。
${mixRule(mix, list.length)}

${plan ? '影片整理：\n' + plan.trim() + '\n\n' : ''}只輸出留下來的字卡，格式跟交來的完全一樣（[標記 時間] 開頭，重點之間空一行），不要附字幕，不要說明。

${list.map(c => `[${Object.entries(TAGS).find(q => q[1] === c.style)[0]} ${clock(c.t ?? 0)}] ${c.text}\n（字幕原文：${cues.filter(q => q.t >= (c.t ?? 0) - 6 && q.t < (c.t ?? 0) + 26).map(q => q.text).join(' ').slice(0, 260)}）`).join('\n\n')}`;
// 電腦自己再檢查一次：格式不對的丟掉、太擠的錯開、數值在字幕裡找不到的標出來
const flatNum = s => s.replace(/,/g, '').replace(/百分之/g, '').replace(/[零一二兩三四五六七八九十百千]+(?=[萬億倍點%秒根個件])/g, w => { let n = 0, d = 0; for (const c of w) { const u = { 十: 10, 百: 100, 千: 1000 }[c]; if (u) { n += (d || 1) * u; d = 0; } else d = '零一二三四五六七八九'.indexOf(c === '兩' ? '二' : c); } return n + d; });
function vet(list, cues) {
  const out = [], seen = new Set(), all = cues.map(q => { const s = flatNum(q.text); return { t: q.t, s: s + ' ' + [...s.matchAll(/(\d+(?:\.\d+)?)\s*萬\s*(\d(?!\d))?/g)].map(m => Math.round(m[1] * 1e4 + (+m[2] || 0) * 1e3)).join(' ') }; }); let last = -99;
  for (const c of [...list].sort((a, b) => (a.t ?? 0) - (b.t ?? 0))) {
    let text = c.text.replace(/\n?（字幕原文：[\s\S]*$/, '').trim(); const p = readCard(isList(c.style) && !/\n\n/.test(text) ? eachLine(c.style, text) : text), t = plain(p.title), key = c.style + t, fun = c.style === 'stick' || c.style === 'meme'; if (!t || seen.has(key) && !fun) continue;
    if (['panel', 'wide'].includes(c.style) && p.items.length < 2 || c.style === 'versus' && p.items.length < 2 || c.style === 'rank' && p.items.filter(q => readNum(q.body)).length < 3 || c.style === 'count' && !readNum(p.lines[0])) continue;
    if (!fun && [...t].length > 16 || c.t != null && c.t - last < (fun ? 2 : 4)) continue; if (c.t != null) last = c.t; seen.add(key);
    const near = all.filter(q => c.t == null || q.t >= c.t - 45 && q.t < c.t + 75).map(q => q.s).join(' '), nums = fun ? [] : flatNum(plain(text)).match(/\d+(?:\.\d+)?/g) || []; out.push({ ...c, text, chk: nums.some(n => n.length > 1 && !near.includes(n)) });
  }
  return out;
}
