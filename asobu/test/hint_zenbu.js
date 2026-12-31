// 手元の本物の紙（まとまりの JSON）の全部の問題に、ヒントが付くかを1問ずつ見る。 node asobu/test/hint_zenbu.js <JSONのフォルダか、ファイル…> [--list 型]
// 出る物：型ごとの数と、助けが何も無い問題。問題文は --list の時だけ画面に出す（本物の宿題の文は、公開の枝・ログに残さない）
var fs = require('fs'), path = require('path'), JS = process.env.JS || path.join(__dirname, '../js'), P = require(JS + '/pack.js'), Z = require(JS + '/zu.js'), K = require(JS + '/kakezu.js'), Q = require(JS + '/quiz.js'), A = process.argv.slice(2), li = A.indexOf('--list'), L = li < 0 ? null : A.splice(li, 2)[1], F = [], N = {}, n = 0, no = 0;
A.forEach(function (f) { if (fs.statSync(f).isDirectory()) fs.readdirSync(f).forEach(function (g) { if (/\.json$/.test(g)) F.push(path.join(f, g)); }); else F.push(f); });
module.exports = F.map(function (f) { var j = JSON.parse(fs.readFileSync(f, 'utf8')); return P.clean(j.packs ? j : { v: 1, packs: [j] }) || []; }).reduce(function (a, b) { return a.concat(b); }, []).map(function (p) {
  return p.q.map(function (_, i) {
    var x = P.make(p, i, Math.random), k, h, F1 = p.fam && P.fams(p); if (!x) return null; n++;
    var kk = Q.kaku && Q.kaku(x); if (kk) k = 'かん字（指で書く・なぞる）'; else if (K.of(x)) k = '絵：かけ算（指で動かす）'; else { h = Z.of(x); if (h && F1 && Z.moreru(h, F1, P.kumi)) h = null; if (!h && Z.yomu) { h = Z.yomu(x); if (h && F1 && Z.moreru(h, F1, P.kumi)) h = Z.yomu(x, true); } k = h ? (h.zu === 'yomu' ? '文を分ける：' : '絵：') + h.zu : 'なし'; }
    if (k === 'なし') no++; N[k] = (N[k] || 0) + 1; if (L && k.indexOf(L) >= 0) console.log(k, '|', x.k, '|', x.q, '|', x.a, '|', x.see.lines[0]); return { x: x, k: k, g: p.g };
  });
}).reduce(function (a, b) { return a.concat(b); }, []).filter(Boolean);
if (require.main === module) { console.log(F.length + 'まとまり・' + n + '問'); Object.keys(N).sort(function (a, b) { return N[b] - N[a]; }).forEach(function (k) { console.log(('   ' + N[k]).slice(-4), k); }); process.exit(no ? 1 : 0); }
