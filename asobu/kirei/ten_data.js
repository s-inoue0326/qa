// ひらがな・カタカナの お手本の線（data/kana.json と同じ詰め方）を作る。使い方: node ten_data.js <KanjiVGのkanjiフォルダ>
const fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const dir = process.argv[2], N = 20, J = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/kana.json'))), list = Object.assign({}, J.list);
  const add = [...'をぐざぜぢづべぱぷぺぽょぁぃぅぇぉー', ...Array.from({ length: 0x30f4 - 0x30a1 }, (_, i) => String.fromCharCode(0x30a1 + i))].filter(k => !list[k] && !'ヮヰヱヵヶ'.includes(k));
  const a = add.map(k => [...fs.readFileSync(path.join(dir, k.codePointAt(0).toString(16).padStart(5, '0') + '.svg'), 'utf8').matchAll(/<path [^>]*?\sd="([^"]+)"/g)].map(m => m[1]));
  const b = await chromium.launch(), p = await b.newPage();
  const pts = await p.evaluate(([a, N]) => a.map(d => d.map(d => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); const L = e.getTotalLength(), r = []; for (let i = 0; i < N; i++) { const q = e.getPointAtLength(L * i / (N - 1)); r.push(Math.round(q.x), Math.round(q.y)); } return r; })), [a, N]);
  await b.close(); const c = n => String.fromCharCode(0xA1 + Math.max(0, Math.min(109, n)));
  add.forEach((k, i) => { list[k] = pts[i].map(s => s.map(c).join('')); });
  fs.writeFileSync(path.join(__dirname, 'ten.json'), JSON.stringify({ by: J.by, list })); console.log(Object.keys(list).length, '字');
})();
