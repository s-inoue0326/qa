// まちがえた後の小さい問い（naoshi.js の blank・zu.js の ask）の全種類に、絵が付くか。 node asobu/test/toi_e.js
var Z = require('../js/zu.js'), N = require('../js/naoshi.js'), H = require('../js/hint.js'), K = require('../js/kurai.js'), T = {}, no = {}, n = 0;
function one(q, a) {
  var x = { k: 't1:0', q: q, a: String(a), c: [String(a), String(a + 1), String(a + 10), String(a + 2)] }, h = Z.of(x); if (!h) return;
  ['+1', '+10', '+100', '7'].forEach(function (d) { var v = String(d[0] === '+' ? a + +d : d), b; if (v === String(a)) return; b = h.max ? null : h.ask && h.ask(v) || N.blank(h.y, h, h.miss(v)); if (!b) return; n++; var k = !b.fig && K.of(h.y.k), f = k ? { t: 'kurai' } : b.fig || N.fig(b, h.y, h), nm = b.q.replace(/\d+/g, '0'); if (!f) no[nm] = q + ' ｜ ' + b.q; else { T[f.t] = T[f.t] || {}; T[f.t][nm] = b.q + ' ／ ' + JSON.stringify(f); } if (k && K.doko(k.a, k.o, k.b, v) === null) no['位 ' + q] = v; });
}
for (var a = 1; a < 999; a += a < 140 ? 1 : 37) for (var b = 1; b < 990; b += b < 60 ? 1 : 71) { one(a + ' ＋ ' + b + ' は？', a + b); if (a > b) { one(a + ' − ' + b + ' は？', a - b); one('石が ' + a + 'こ あります。' + b + 'こ くばりました。のこりは 何こですか。', a - b); } if (b < 60) one(a + ' × ' + b + ' は？', a * b); if (b > 1 && a % b === 0) one(a + ' ÷ ' + b + ' は？', a / b); }
Object.keys(T).forEach(function (t) { var l = Object.keys(T[t]); console.log(t, l.length + '通り'); if (process.argv[2]) l.forEach(function (k) { console.log('   ', T[t][k]); }); }); var l = Object.keys(no); console.log(l.length ? 'NG 絵が無い ' + l.length + '\n' + l.slice(0, 20).map(function (k) { return no[k]; }).join('\n') : 'OK ' + n + '問');
// 絵の数が、問いの式の数と同じか（絵を本当に描いて、ますと棒を数える。15 ＋ 2 なら 17）
var HB = require('../js/hintbox.js').HintBox, KZ = 0, bd = [], kn = function (s, re) { return (s.match(re) || []).length; };
function kazoe(f) { var h = HB.pic(f, String), u = kn(h, /<u>/g), ux = kn(h, /<u class="x">/g), i = kn(h, /<i(?: class="b?")?>/g), ix = kn(h, /<i class="x">/g); return { on: u * 10 + i, x: ux * 10 + ix }; }
function mi(q, a, x) { var b = { q: q, a: String(a), c: [] }, f = N.fig(b, x || { k: '' }, null), t = q.replace(/□/g, a), m = /(\d+) ([＋−]) (\d+)(?: ＝ (\d+))?$/.exec(t); if (!f || !m || f.t !== 'frame' && f.t !== 'rods') return; KZ++; var c = kazoe(f), u = +m[1], v = +m[3]; if (m[2] === '＋' ? c.on !== u + v || c.x : c.on !== u - v || c.x !== v) bd.push(q + ' ' + JSON.stringify([f, c])); }
for (a = 1; a < 100; a++) for (b = 1; b < 100; b++) { if (a + b < 100) { mi(a + ' ＋ ' + b + ' ＝ □', a + b); mi(a + ' ＋ □ ＝ ' + (a + b), b); } if (a > b) mi(a + ' − ' + b + ' ＝ □', a - b); }
[['15 ＋ 2 − 3 は？', 14, '15 ＋ 2'], ['18 − 12 ＋ 3 は？', 9, '18 − 12']].forEach(function (v) { var x = { k: 't1:0', q: v[0], a: String(v[1]), c: [String(v[1]), '1', '2', '3'] }, h = Z.of(x), q = h && (h.ask && h.ask('5') || N.blank(h.y, h, '')), f = q && N.fig(q, h.y, h); if (!q || q.q.indexOf(v[2]) < 0 || !f) return bd.push('3つの数 ' + v[0] + JSON.stringify([q, f])); mi(q.q, q.a); });
// 位の部屋：どの数でも、手を全部進めると、各部屋の数が答えの けたになり、途中で中身が増えも減りもしない。部屋の中は 10をこえて残らない
var nk = 0; for (a = 1; a < 1000; a += a < 130 ? 1 : 7) for (b = 1; b < 1000; b += b < 130 ? 1 : 7) ['+', '-'].forEach(function (o) {
  var S = K.plan(a, o, b); if (!S) return; nk++; var R = K.init(a, o, b), z = o === '+' ? a + b : a - b, tot = function () { return R.reduce(function (t, r, i) { return t + (r.n + r.k + r.b + r.c) * Math.pow(10, i); }, 0); }, w = tot(), o2 = '', e = null; S.forEach(function (p) { K.go(R, p); if (tot() !== w) e = '中身が変わった'; if (p.t === 'kazu') { var r = R[p.i], n = r.n + r.k + r.b + r.c - r.x; if (n !== p.a || p.a > 9 || p.a < 0) e = '数がちがう ' + p.i; o2 = p.a + o2; } });
  if (e || +o2 !== z) bd.push('部屋 ' + a + o + b + ' ' + e + ' ' + o2);
});
console.log(bd.length ? 'NG 絵の数 ' + bd.length + '\n' + bd.slice(0, 20).join('\n') : 'OK 絵の数 ' + KZ + '枚・部屋 ' + nk + '通り'); if (l.length || bd.length) process.exit(1);
