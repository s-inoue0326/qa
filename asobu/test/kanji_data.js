// kanji.txt（学年・読み・短い文）と KanjiVG の線から data/kanji.json を作る
// 使い方: node kanji_data.js <KanjiVGのkanjiフォルダ>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const dir = process.argv[2], list = []; let g = 0;
  for (const l of fs.readFileSync(path.join(__dirname, 'kanji.txt'), 'utf8').split('\n')) {
    if (!l) continue;
    if (l[0] === '#') { g = +l.slice(1); continue; }
    const [k, t] = l.split('|');
    const svg = fs.readFileSync(path.join(dir, k.codePointAt(0).toString(16).padStart(5, '0') + '.svg'), 'utf8');
    list.push({ k, g, t, d: [...svg.matchAll(/<path [^>]*?\sd="([^"]+)"/g)].map(m => m[1]) });
  }
  const b = await chromium.launch(), p = await b.newPage();
  const pts = await p.evaluate(a => a.map(o => o.d.map(d => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d);
    const L = e.getTotalLength(), r = [];
    for (let i = 0; i < 12; i++) { const q = e.getPointAtLength(L * i / 11); r.push(Math.round(q.x), Math.round(q.y)); }
    return r;
  })), list);
  await b.close();
  // 1つの数（0〜109）を1文字に: '0'(48) から順に。" と \ は使わない位置へずらす
  const c = n => String.fromCharCode(0xA1 + Math.max(0, Math.min(109, n)));
  const out = { by: '線のデータ: KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net/ （線を12点に間引いて変更）', n: 12, list: {} };
  list.forEach((o, i) => { out.list[o.k] = [o.g, o.t, pts[i].map(s => s.map(c).join(''))]; });
  fs.writeFileSync(path.join(__dirname, '../data/kanji.json'), JSON.stringify(out).replace(/("[^"]":\[)/g, '\n$1') + '\n');
  console.log(list.length, '字');
})();
