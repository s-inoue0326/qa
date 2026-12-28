// 話の点検。 node check.js <asobu/js/jiji.js の場所> … 形・ふりがなの抜け・番号の重なり・写真の有無・出典の数を見る
const fs = require('fs'), J = require(require('path').resolve(process.argv[2])), j = JSON.parse(fs.readFileSync(__dirname + '/jiji.json', 'utf8')); let bad = 0, ids = {}, ds = {};
const ng = (x, t) => { bad++; console.log('NG', x.id, t); }, all = x => [x.k, x.t, ...x.s, ...x.w, x.ask, ...x.q, x.c[0], ...x.c[1].map(a => a[1]), x.c[2]];
if (j.v !== 1) ng({ id: '' }, 'v');
j.l.forEach(x => { const w = J.why(x); if (w) return ng(x, w); if (ids[x.id]) ng(x, '番号が重なる'); ids[x.id] = 1; if (!x.y) { if (ds[x.d]) ng(x, '同じ日が2つ'); ds[x.d] = 1; if (x.id.slice(1, 7) !== x.d.slice(2).replace(/-/g, '')) ng(x, '番号と日付がちがう'); }
  all(x).forEach(t => { const m = t.replace(/[一-龥々]+《[ぁ-んー]+》/g, '').match(/[一-龥々《》]/); if (m) ng(x, 'ふりがなが無い漢字：' + t); }); if (/[ァ-ヶ]/.test(x.kid.join('') + JSON.stringify(x.kc))) console.log('注意', x.id, '5歳用にカタカナ');
  if (new Set(x.src.map(a => new URL(a[1]).host)).size < 2) ng(x, '出典が同じサイトだけ'); if (x.img && !fs.existsSync(__dirname + '/' + x.img)) ng(x, '写真が無い'); });
console.log(bad ? 'NG ' + bad : 'OK', j.l.length + '話・予備' + j.l.filter(x => x.y && !x.off).length); process.exit(bad ? 1 : 0);
