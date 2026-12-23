// 智能畫重點：全部在自己電腦上判斷，不連網。每一行最多挑兩處，已經有手動樣式的行不動
const NUM = /T\d{1,2}(?![\d%])|[+\-]?\d[\d,]*(?:\.\d+)?(?:\s*[~～到\-]\s*\d[\d,]*(?:\.\d+)?)?\s*(?:%|％|倍|萬|億|秒|分鐘|小時|天|週|級|層|顆|次|點|格|件|塊|元|神聖石?|崇高石?|混沌石?|D(?![a-z])|鏡)?(?:更多|更少|增加|減少|額外)?/g;
const WARN = /(?:千萬|絕對|真的)?(?:不要|不能|不可以?|別(?![人的墅處名])|禁止|小心|注意|務必|必須|一定要?|直接(?=丟|賣|跳過|換掉|刪))[^，。、；：！？,.!?\s()（）]{1,8}/g;
const PUNCH = /(?:超|最|非常|極度?|爆|很|真的)(?:便宜|重要|關鍵|好用|好打|划算|簡單|值得|賺錢?|穩|快|痛|貴|強|硬|肉|猛|香)|(?:超|最|爆)(?:大|多|高|低)|免費|關鍵|首選|必拿|必備|必點|核心裝?|神裝|翻倍|秒殺|無敵|零門檻|0\s?門檻|無腦/g;
function findMarks(s) { // 回傳 [{ a, b, kind }]，a～b 是在純文字裡的位置
  const hits = [], add = (a, b, kind, score) => { while (b > a && s[b - 1] === ' ') b--; if (b > a) hits.push({ a, b, kind, score }); };
  for (const m of s.matchAll(NUM)) { if (/^\s*$/.test(s.slice(0, m.index)) && /^\d{1,2}$/.test(m[0]) && /^[.、)）]/.test(s.slice(m.index + m[0].length))) continue; const t = m[0].trim(); if (/^\d$/.test(t)) continue; add(m.index, m.index + m[0].length, 'num', /\D/.test(t.slice(1)) ? 100 : 60); }
  for (const m of s.matchAll(WARN)) if (!(m[0][0] === '別' && /[特分類級區個識告性差]/.test(s[m.index - 1] || ''))) add(m.index, m.index + m[0].length, 'warn', 92);
  for (const m of s.matchAll(PUNCH)) add(m.index, m.index + m[0].length, 'punch', 75);
  for (let i = 0; i < s.length; i++) for (let n = Math.min(10, s.length - i); n > 1; n--) { const t = s.slice(i, i + n); if (NAMES_SET.has(t)) { add(i, i + n, 'name', 80 + n); break; } if (TERMS_SET.has(t)) { add(i, i + n, 'term', 40 + n); break; } }
  const out = []; let used = 0;
  for (const h of hits.sort((x, y) => y.score - x.score || x.a - y.a)) { const n = h.b - h.a; if (out.length >= 2 || out.some(o => h.a < o.b && o.a < h.b) || out.length && used + n > s.length * .6) continue; out.push(h); used += n; }
  return out;
}
const MARK_AS = { num: { hot: true, bold: true }, warn: { hot: true, bold: true, line: true }, punch: { hot: true, bold: true }, name: { bold: true, hot: true }, term: { bold: true } };
function autoMark(style, text) { // 標題不動。大字和標題條只在第二行畫一處螢光筆，任何底色都看得清楚
  let title = true;
  return text.split('\n').map(line => {
    if (!line.trim()) return line; if (title) { title = false; return line; } const cs = chars(line); if (cs.some(k => flagText(k.a))) return line;
    let from = 0; if (isList(style)) { const at = cs.findIndex(k => k.ch === '：' || k.ch === ':'); if (at > 0 && at < 15 && cs.slice(at + 1).some(k => k.ch.trim())) from = at + 1; }
    const s = cs.slice(from).map(k => k.ch).join(''); if ([...s].length !== s.length) return line; let m = findMarks(s); if (!isList(style)) m = m.filter(h => h.kind !== 'term').slice(0, 1);
    for (const h of m) for (let i = h.a; i < h.b; i++) cs[from + i].a = isList(style) ? { ...MARK_AS[h.kind] } : { bold: true, mark: true };
    return m.length ? rich(cs) : line;
  }).join('\n');
}
