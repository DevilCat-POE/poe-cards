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
const tidy = s => s.replace(/^(?:然後|那麼?|所以|就是說?|其實|好|欸|誒|阿|啊|對|而且|但是|不過)+(?=.{4})/, '').replace(/(?:的話|啊|喔|齁|啦|對不對|這樣子?|好不好)$/, '').replace(/[，。、,.]+$/, '').trim();
const cutTo = (s, n) => [...s].length <= n ? s : [...s].slice(0, n).join('');
function pickCards(cues) { // 不用 AI 的版本：看數值、警告、強調、名詞、條列用語
  const u = []; for (const c of cues) { const l = u.at(-1); if (l && [...l.text].length < 6 && c.t - l.e < .6) { l.text += c.text; l.e = c.e; } else u.push({ ...c }); }
  u.forEach(x => { x.s = tidy(x.text); x.m = findMarks(x.s); x.n = [...x.s].length; });
  const cand = [], add = (i, j, style, text, score) => cand.push({ i, j, style, text, t: u[i].t, score }), topic = (a, b) => { const n = {}; for (let i = Math.max(0, a); i <= Math.min(u.length - 1, b); i++) for (const h of u[i].m) if (h.kind === 'name') { const w = u[i].s.slice(h.a, h.b); if (/(?:速度|傷害|率|抗性|生命|護甲|效果)$/.test(w)) continue; n[w] = (n[w] || 0) + 1; } return Object.entries(n).sort((x, y) => y[1] - x[1])[0]?.[0]; };
  const ORD = /^第?([一二三四五六七八九])(?:個|點|件事?|種|步)?(?:就?是|呢)?[，、 ]?/;
  for (let i = 0; i < u.length; i++) { // 第一、第二、第三…
    if (!/^第一(?:個|點|件|種|步|，|就|是)/.test(u[i].s)) continue; const items = [i]; let want = 1; for (let j = i + 1; j < u.length && u[j].t - u[items.at(-1)].t < 90; j++) { const m = /^(?:再來|然後|接著)?第([一二三四五六七八九])/.exec(u[j].s); if (m && '一二三四五六七八九'.indexOf(m[1]) === want) { items.push(j); want++; } }
    if (items.length < 2) continue; const line = j => { let s = u[j].s.replace(/^(?:再來|然後|接著)/, '').replace(ORD, ''); if ([...s].length < 8 && u[j + 1] && !items.includes(j + 1)) s += '：' + (u[j + 1].s.startsWith(s) ? u[j + 1].s.slice(s.length) : u[j + 1].s); return cutTo(s, 26); }, INTRO = /^.*?(?:接下來|我們|先|就)*(?:來看|來講|來說|介紹|講講|看看|講)(?:一下)?/, head = [u[i - 1], u[i - 2]].filter(Boolean).map(x => INTRO.test(x.s) ? { s: x.s.replace(INTRO, '') } : x).find((x, n) => x.s && (x.s !== [u[i - 1], u[i - 2]].filter(Boolean)[n]?.s || /[二兩三四五六幾]\s*(?:個|點|件|種|步)/.test(x.s)));
    add(i, items.at(-1), items.length > 2 ? 'wide' : 'panel', [cutTo(head?.s || topic(i - 4, items.at(-1)) || '重點整理', 10), items.map(line).join('\n\n')].join('\n'), 20 + items.length);
  }
  for (let i = 0; i < u.length; i++) { // 一小段時間裡連續講好幾個數值
    const g = []; for (let j = i; j < u.length && u[j].t - u[i].t < 24; j++) if (u[j].n >= 5 && u[j].m.some(h => h.kind === 'num' && h.b - h.a > 1)) g.push(j); if (g[0] !== i || g.length < 3) continue;
    add(i, g.at(-1), 'panel', [topic(i - 6, g.at(-1) + 2) || '數值整理', g.slice(0, 4).map(j => cutTo(u[j].s, 24)).join('\n\n')].join('\n'), 12 + g.length);
  }
  u.forEach((x, i) => { const has = k => x.m.some(h => h.kind === k), next = u[i + 1] && u[i + 1].t - x.e < 1 ? u[i + 1].s : '', two = [...next].length <= 22 ? next : '';
    if (/接下來|我們來看|來講|先講|進入|開始介紹|重點是|總結/.test(x.s) && x.n <= 16) add(i, i, 'bar', x.s + (two ? '\n' + two : ''), 7);
    if (has('warn') && x.n <= 18) add(i, i, 'bar', x.s + (two ? '\n' + two : ''), 9); if (has('punch') && x.n <= 9) add(i, i, 'pop', x.s + ([...two].length <= 12 && two ? '\n' + two : ''), 8);
    else if ((has('punch') || has('num')) && has('name') && x.n <= 20) add(i, i, 'bar', topicLine(x) + '\n' + x.s, 6); else if (has('num') && x.n <= 14 && x.m[0].b - x.m[0].a > 1) add(i, i, 'pop', x.s, 4); });
  function topicLine(x) { const h = x.m.find(q => q.kind === 'name'); return x.s.slice(h.a, h.b); }
  const max = Math.max(4, Math.round((u.at(-1)?.e || 0) / 28)), out = []; for (const c of cand.sort((a, b) => b.score - a.score)) { if (out.length >= max) break; if (out.some(o => c.i <= o.j + 1 && o.i <= c.j + 1 || Math.abs(o.t - c.t) < 10 || o.text === c.text)) continue; out.push(c); }
  return out.sort((a, b) => a.t - b.t).map(({ style, text, t }) => ({ style, text, t }));
}
const clock = t => { t = Math.max(0, Math.round(t)); const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const cueLines = cues => cues.map(c => `[${clock(c.t)}] ${c.text}`);
const askFor = (lines, n) => `你是遊戲影片的剪輯助理。下面是流亡黯道影片的字幕，每行開頭是時間。請挑出最值得上字卡的 ${n} 個地方：觀眾需要記住的數值、步驟、裝備比較、警告、段落開頭，還有適合做效果的一句話。閒聊、重複、鋪陳都不要。

只輸出字卡，照這個格式，每張之間空一行，不要加任何說明：

[直 3:12] 標題（最多 6 字，放畫面旁邊的整理卡，2 到 4 點）
重點（最多 5 字）：說明（最多 20 字，最重要的詞用 *星號* 包起來）
重點：說明

[橫 5:40] 標題（最多 6 字，全螢幕段落卡，3 到 4 點，整支影片只用幾次）
重點：說明

[大字 7:05] 驚嘆或吐槽（最多 8 字）
第二行（可省略）

[條 8:30] 段落標題（最多 10 字）
補充一句（最多 18 字，可省略）

規則：
- 方括號裡的時間照字幕抄，用那段話開始的時間，並且照時間排序。
- 數值和遊戲名詞照字幕寫，不要自己補充字幕沒有的資訊。字幕是語音辨識來的，明顯的錯字可以依上下文改正。
- 四種字卡混著用，大部分用 [條] 和 [直]。

字幕：
${lines.join('\n')}`;
