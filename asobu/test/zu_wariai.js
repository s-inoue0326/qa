// 取りこんだ問題の何割に「絵で ヒント」が出るかと、出ない問題の一覧（型を足す時に使う）。答えの照らし合わせに通った物だけを数える
// node asobu/test/zu_wariai.js <まとまりの JSON（1つか、packs の並び）…>  本物の宿題の文は、公開の枝・ログに残さない（手元だけで使う）
var fs = require('fs'), Z = require('../js/zu.js'), Kakezu = require('../js/kakezu.js'), Pack = require('../js/pack.js'), T = {}, no = [], n = 0, ok = 0, ms = 0;
process.argv.slice(2).forEach(function (f) {
  var j = JSON.parse(fs.readFileSync(f, 'utf8')), P = Pack.clean({ v: 1, packs: Array.isArray(j) ? j : j.packs || [j] }) || [];
  P.forEach(function (p) { p.q.forEach(function (q, i) { if (!q) return; var x = Pack.make(p, i, Math.random); if (!Z.hoshii(x) && !Kakezu.of(x)) return; n++; var t = process.hrtime(), k = Kakezu.of(x), h = k ? { zu: 'かけ算の絵（kakezu.js）' } : Z.of(x); t = process.hrtime(t); ms = Math.max(ms, t[0] * 1e3 + t[1] / 1e6); if (h) { ok++; T[h.zu] = (T[h.zu] || 0) + 1; } else no.push(x.k + ' ' + Z.plain(x.q) + ' → ' + x.a); }); });
});
Object.keys(T).sort(function (a, b) { return T[b] - T[a]; }).forEach(function (k) { console.log(k, T[k]); }); console.log('出る ' + ok + ' ／ 算数の問題 ' + n + '（' + (n ? Math.round(ok / n * 100) : 0) + '%）。1問を作る時間は、長くて ' + ms.toFixed(1) + 'ミリ秒'); if (no.length) console.log('出ない物：\n' + no.join('\n'));
