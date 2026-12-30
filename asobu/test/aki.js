// 地図の好きな所に家を建てる決まり（js/aki.js）の点検。node asobu/test/aki.js <qaフォルダ>
var path = require('path'), fs = require('fs'), D = path.resolve(process.argv[2] || '.', 'asobu'), K = require(D + '/js/aki.js'), G = require(D + '/js/field.js'), bad = 0;
function ck(k, ok, v) { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + k + (v == null ? '' : ' ' + JSON.stringify(v))); }
function map() { return G.make(JSON.parse(fs.readFileSync(D + '/data/field.json', 'utf8'))); }
var M = map(), F = M.F, A = K.make(M, []), all = [], x, y; for (y = 1; y < M.h; y++) for (x = 1; x < 31; x++) if (A.ok([x, y])) all.push([x, y]);
ck('建てられる所が 40か所以上', all.length >= 40, all.length); ck('町の中には建てられない', !all.some(function (a) { return K.foot(a).some(function (p) { return M.safe(p[0], p[1]); }); }));
ck('道・橋・石だたみ・水には重ならない', !all.some(function (a) { return K.foot(a).some(function (p) { return ':=~-#o'.indexOf(M.tile(p[0], p[1])) >= 0; }); }));
// でたらめに3軒建てて、どの出来事へも、どの空きマスへも、今までどおり行けるか（2000回）
function reach(m, ex, d) { var st = { done: function () { return d; }, extra: ex }, sol = m.solids(st), q = [m.F.start.slice()], s = {}; s[q[0]] = 1; while (q.length) { var c = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var n = [c[0] + d[0], c[1] + d[1]]; if (!s[n] && m.free(n[0], n[1], sol)) { s[n] = 1; q.push(n); } }); } return s; }
var B0 = [reach(M, [], true), reach(M, [], false)], r = 7, rnd = function () { return (r = r * 16807 % 2147483647) / 2147483647; }, ng = 0, few = 0, i, j; for (i = 0; i < 60; i++) { var H = [], ex = []; for (j = 0; j < K.MAX; j++) { var a = K.make(M, H), l = all.filter(function (p) { return a.ok(p); }); if (!l.length) { few++; break; } H.push(l[Math.floor(rnd() * l.length)]); } H.forEach(function (h) { ex = ex.concat(K.foot(h)); }); var e = {}; ex.forEach(function (p) { e[p] = 1; }); for (var d = 0; d < 2; d++) { var b = reach(M, ex, !d), b0 = B0[d]; for (var k in b0) if (!b[k] && !e[k]) ng++; } var B1 = reach(M, ex, true); H.forEach(function (h) { K.front(h).forEach(function (p) { if (!B1[p]) ng++; }); }); }
ck('3軒建てても、道がふさがらず、どの家の前にも立てる（60通り）', !ng && !few, [ng, few]);
var m2 = map(), S = { h1: { at: [13, 44] }, h2: { at: [7, 15] } }; ck('置ける所の家は動かない', K.put(m2, S) === false && S.h1.at + '' === '13,44'); m2.F.rows[44] = m2.F.rows[44].slice(0, 12) + ':::' + m2.F.rows[44].slice(15); ck('地図が変わったら、消えずに近くへ動く', K.put(m2, S) === true && K.make(m2, [S.h2.at]).ok(S.h1.at), S.h1.at); ck('家は2軒とも残る', m2.F.ev.filter(function (e) { return e.kind === 'aki'; }).length === 2);
ck('3軒あると、もう光らない', K.make(M, [[13, 44], [7, 14], [5, 16]]).here([22, 8]) === null);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
