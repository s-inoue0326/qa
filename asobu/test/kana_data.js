// kana.txt（単語と絵文字）と KanjiVG の線から data/kana.json を作る
// 使い方: node kana_data.js <KanjiVGのkanjiフォルダ>
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const dir = process.argv[2], N = 20, words = fs.readFileSync(path.join(__dirname, 'kana.txt'), 'utf8').split(/\s+/).filter(Boolean).map(t => { const m = /^([ぁ-ゖー]+)(.+)$/u.exec(t); return [m[1], m[2]]; });
  const list = [...new Set(words.map(w => w[0]).join(''))].sort().map(k => ({ k, d: [...fs.readFileSync(path.join(dir, k.codePointAt(0).toString(16).padStart(5, '0') + '.svg'), 'utf8').matchAll(/<path [^>]*?\sd="([^"]+)"/g)].map(m => m[1]) }));
  const b = await chromium.launch(), p = await b.newPage();
  const pts = await p.evaluate(([a, N]) => a.map(o => o.d.map(d => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d);
    const L = e.getTotalLength(), r = [];
    for (let i = 0; i < N; i++) { const q = e.getPointAtLength(L * i / (N - 1)); r.push(Math.round(q.x), Math.round(q.y)); }
    return r;
  })), [list, N]);
  await b.close();
  const c = n => String.fromCharCode(0xA1 + Math.max(0, Math.min(109, n))), out = { by: '線のデータ: KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net/ （線を20点に間引いて変更）', n: N, words, list: {} };
  list.forEach((o, i) => { out.list[o.k] = pts[i].map(s => s.map(c).join('')); });
  fs.writeFileSync(path.join(__dirname, '../data/kana.json'), JSON.stringify(out).replace(/("[^"]":\[)/g, '\n$1') + '\n');
  console.log(list.length, '字', words.length, '語', '入っていない字', [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん'].filter(k => !out.list[k]).join(''));
})();
