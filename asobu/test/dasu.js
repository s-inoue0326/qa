// node asobu/test/dasu.js … 「問題を出す」の選び方（js/dasu.js の plan・report）と、ゲームが印刷した紙の見分け（hantei.js の mine）
var D = require('../js/dasu.js'), H = require('../js/hantei.js'), K = require('../js/kiroku.js'), P = require('../js/pack.js'), bad = 0, sum = K.sum;
function is(k, a) { if (!a) { bad++; console.log('NG', k); } }
function rnd(n) { return function () { n = n * 16807 % 2147483647; return n / 2147483647; }; }
function rec(k, ok, sec, r, d, i) { var x = D.one(k, 'm', r); return { t: i, b: 'pk', st: 'p', k: d + k + i, q: x[2], a: x[3], c: [x[3], x[4], x[5]], w: ok ? [] : [x[4]], ok: 1, s: sec }; }
function days(g, r) {                            // g＝{ 型: [正解の割合, 1日の問題数, 何日前から] }
  var o = {}; Object.keys(g).forEach(function (k) { g[k][2].forEach(function (n) { var d = new Date(Date.UTC(2027, 0, 20 - n)).toISOString().slice(0, 10); o[d] = o[d] || []; for (var i = 0; i < g[k][1]; i++) o[d].push(rec(k, i < g[k][0] * g[k][1], 8, r, d, i)); }); }); return o;
}
var DAY = '2027-01-20', r = rnd(7), op = { '＋': 1, '−': 1, '×': 1, '÷': 1 };
Object.keys(D.T).forEach(function (k) { for (var i = 0; i < 3000; i++) { var x = D.one(k, 'm', r), t = x.slice(2); is('型 ' + k + ' ' + x[2] + ' → ' + D.kata(x[2]), D.kata(x[2]) === k); is('形 ' + t + ' ' + P.why(t), !P.why(t)); if (H.eq(x[2])) is('答え ' + t, P.calc(t) === true); else is('10 ' + t, +x[2][0] + +x[3] === 10); } });
[[2, { s32d: [0.35, 8, [1, 3]], m10: [0.9, 6, [2, 5]], a1u: [1, 5, [4, 6]] }, 's32d'], [3, { m31u: [0.4, 10, [1, 2]], m69: [1, 6, [5, 6]], d1: [1, 5, [7, 9]] }, 'm31u'], [2, {}, null], [3, {}, null], [1, {}, null]].forEach(function (z) {
  for (var i = 0; i < 300; i++) {
    var d = days(z[1], r), past = [], p; for (var n = 0; n < 5; n++) {
      p = D.plan({ g: z[0], days: d, sum: sum, past: past, day: DAY, r: r }); var u = {}; p.l.forEach(function (x) { u[x[2]] = 1; }); is(z[0] + '年 10問 ' + p.l.length, p.l.length === 10 && Object.keys(u).length === 10); if (z[2]) is(z[0] + '年 苦手 ' + p.main, p.main === z[2]);
      is(z[0] + '年 学年 ' + p.l.map(function (x) { return x[0]; }), p.l.every(function (x) { return x[0] === 'w' || D.T[x[0]].g <= z[0] && D.T[x[0]].g >= z[0] - 1; })); is('比べる2問', p.l.filter(function (x) { return x[1] === 'c'; }).length === (p.cmp ? 2 : 0)); is('比べる型は練習しない', !p.l.some(function (x) { return x[1] !== 'c' && x[0] === p.cmp; }));
      if (z[2]) is('前にできた型', p.l.some(function (x) { return x[1] === 'b'; })); if (z[2]) is('やさしい型', p.l.some(function (x) { return x[1] === 'e'; }));
      past = D.keep(past, { id: 'k' + n, t: '問題の紙 1/20-' + n, d: DAY, l: p.l }); if (i === 0) console.log(z[0] + '年', n + 1 + '枚目', p.l.map(function (x) { return x[1] + ':' + x[2].replace(' は？', ''); }).join(' / '));
    }
    is('見分け', H.mine(past, p.l.map(function (x) { return x[2].replace(' は？', '＝').replace(/ /g, ''); })) === past[4]); is('ほかの紙', !H.mine(past, ['3＋4', '5＋6', '12−7', '9×9', '8×7'])); is('問いだけの古い紙', past[0].l[0].length === 3 && past[4].l[0].length === 7);
  }
});
// 早すぎる答えは数えない・できるようになった型は外れる・漢字のまちがいは入る（選ぶ物が要る問題は入らない）
var a = {}; a['2027-01-18'] = []; for (var i = 0; i < 9; i++) a['2027-01-18'].push(rec('s2d', false, 1, r, 'x', i)); is('早い答え', !D.look(a, sum).S.s2d);
a = days({ s2d: [1, 5, [2, 4]] }, r); is('できる型', D.look(a, sum).S.s2d.fin && D.plan({ g: 2, days: a, sum: sum, past: [], day: DAY, r: r }).main !== 's2d');
a['2027-01-18'].push({ t: 99, b: 'pk', st: 'p', k: 'w', q: '「教室《》」の 読みは？', a: 'きょうしつ', c: ['きょうしつ', 'きょしつ', 'きようしつ'], w: ['きょしつ'], ok: 1, s: 9 }, { t: 98, b: 'pk', st: 'p', k: 'v', q: '正しい 漢字は どれ？', a: '木', c: ['木', '本', '未'], w: ['本'], ok: 1, s: 9 }); var pl = D.plan({ g: 2, days: a, sum: sum, past: [], day: DAY, r: r }); is('漢字', pl.l.filter(function (x) { return x[0] === 'w'; }).length === 1 && pl.l.length === 10);
// 結果：食べさせた紙の記録（題名と問い）から数える
var s = { id: 'k1', t: '問題の紙 1/20-1', d: DAY, l: pl.l }, z = {}; z[DAY] = pl.l.map(function (x, i) { return { t: i, b: 'pk', st: 't', k: 't:' + i, pt: s.t, q: x[2], a: x[3], c: [], w: x[1] === 'c' ? ['1'] : [], ok: 1, s: 9 }; }); var R = D.report([s], z, sum)[0]; is('結果 ' + JSON.stringify(R), R.n === 10 && R.c[0] === 0 && R.c[1] === 2 && R.m[0] === R.m[1] && R.m[1] + R.b[1] === 8);
console.log(bad ? 'NG ' + bad : 'ok'); process.exit(bad ? 1 : 0);
