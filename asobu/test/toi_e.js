// まちがえた後の小さい問い（naoshi.js の blank・zu.js の ask）の全種類に、絵が付くか。 node asobu/test/toi_e.js
var Z = require('../js/zu.js'), N = require('../js/naoshi.js'), H = require('../js/hint.js'), K = require('../js/kurai.js'), T = {}, no = {}, n = 0;
function one(q, a) {
  var x = { k: 't1:0', q: q, a: String(a), c: [String(a), String(a + 1), String(a + 10), String(a + 2)] }, h = Z.of(x); if (!h) return;
  ['+1', '+10', '+100', '7'].forEach(function (d) { var v = String(d[0] === '+' ? a + +d : d), b; if (v === String(a)) return; b = h.max ? null : h.ask && h.ask(v) || N.blank(h.y, h, h.miss(v)); if (!b) return; n++; var k = !b.fig && K.of(h.y.k), f = k ? { t: 'kurai' } : b.fig || N.fig(b, h.y, h), nm = b.q.replace(/\d+/g, '0'); if (!f) no[nm] = q + ' ｜ ' + b.q; else { T[f.t] = T[f.t] || {}; T[f.t][nm] = b.q + ' ／ ' + JSON.stringify(f); } if (k && K.doko(k.a, k.o, k.b, v) === null) no['位 ' + q] = v; });
}
for (var a = 1; a < 999; a += a < 140 ? 1 : 37) for (var b = 1; b < 990; b += b < 60 ? 1 : 71) { one(a + ' ＋ ' + b + ' は？', a + b); if (a > b) { one(a + ' − ' + b + ' は？', a - b); one('石が ' + a + 'こ あります。' + b + 'こ くばりました。のこりは 何こですか。', a - b); } if (b < 60) one(a + ' × ' + b + ' は？', a * b); if (b > 1 && a % b === 0) one(a + ' ÷ ' + b + ' は？', a / b); }
Object.keys(T).forEach(function (t) { var l = Object.keys(T[t]); console.log(t, l.length + '通り'); if (process.argv[2]) l.forEach(function (k) { console.log('   ', T[t][k]); }); }); var l = Object.keys(no); console.log(l.length ? 'NG 絵が無い ' + l.length + '\n' + l.slice(0, 20).map(function (k) { return no[k]; }).join('\n') : 'OK ' + n + '問');
