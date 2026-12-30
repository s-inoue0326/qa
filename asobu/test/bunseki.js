// node asobu/test/bunseki.js … 弱点の分析の計算
var B = require('../js/bunseki.js'), K = require('../js/kiroku.js'), Q = require('../js/quiz.js'), bad = 0;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
var nm = function (b, st) { return b + st; }, mk = function (d) { return B.make(d, { unit: nm, sum: K.sum }); }, q = function (st, k, a, c, w, o) { return Object.assign({ b: 'ma', st: st, k: k, q: k, a: a, c: c, see: {}, w: w, ok: 1, s: 4 }, o); };
is('記録なし', [mk({}).n, mk({}).powers, mk({}).weak], [0, [], null]);
var bad10 = [], good10 = []; for (var i = 0; i < 10; i++) { bad10.push(q(3, '8+' + i, String(20 + i), [String(20 + i), String(10 + i), String(22 + i)], i < 6 ? [String(10 + i)] : [])); good10.push(q(3, '7+' + i, '15', ['15', '16', '14'], i < 1 ? ['14'] : [])); }
var r = mk({ '2026-12-01': bad10, '2026-12-02': good10 });
is('前より伸びた段', [r.grew && r.grew.name, r.grew.up], ['ma3', 5]); is('少ない時は くせを出さない', r.habits, []); r = mk({ a: bad10.concat(bad10) }); is('くせ 10ちがい', r.habits.map(function (h) { return [h.name, h.n, h.pick]; }), [['10ちがいを選ぶ', 12, 12]]); is('秒の平均', r.units[0].s, 4);
r = mk({ '2026-12-01': [q(7, '2x3', '6', ['6', '8', '5'], ['8'])], '2026-12-03': [q(7, '2x3', '6', ['6', '8', '5'], ['8'])] }); is('同じ問題を2回', r.again.map(function (a) { return [a.q, a.miss, a.pick]; }), [['2x3', 2, { 8: 2 }]]); is('少ない段は にがてに出さない', r.weak, null);
r = mk({ '2026-12-01': [q(7, '2x3', '6', ['6'], ['8']), q(7, '2x3', '6', ['6'], ['8']), q(7, '2x3', '6', ['6'], [])] }); is('最後に合えば 一覧から外す', r.again, []);
r = mk({ d: [q(7, '2x3', '6', ['6'], [], { ts: 1 }), q(7, '2x3', '6', ['6'], [], { ok: 0, e: 1 })] }); is('調べる問題と やさしくする は数えない', r.n, 0); is('A4 にも出さない', K.sum([q(7, 'a', '6', ['6'], [], { ts: 1 }), q(7, 'b', '6', ['6'], [], { ok: 0, e: 1 })], nm).n, 0);
is('ヒントで正解は 正解に数えない', mk({ d: [q(7, '2x3', '6', ['6'], [], { h: 1 })] }).ok, 0);
is('くせの分け方', [B.slip({ k: '7x8', a: '56' }, '63'), B.slip({ k: '7x8', a: '56' }, '48'), B.slip({ k: '7x8', a: '56' }, '55'), B.slip({ k: 'x', a: '3あまり1' }, '4')], ['row', 'row', 'one', '']);
var L = []; for (i = 0; i < 400; i++) { var x = Q.make(7, Math.random), w = x.c.filter(function (c) { return c !== x.a; })[Math.floor(Math.random() * 2)]; L.push(q(7, x.k, x.a, x.c, [w])); } is('でたらめに まちがえると くせは出ない', mk({ d: L }).habits, []);
var all = {}; B.GROUP.forEach(function (g) { (g.ma || []).forEach(function (n) { all[n] = (all[n] || 0) + 1; }); }); var R = require('../data/rules.json'); is('どの段も1つのまとまりに入る', R.learn.steps.filter(function (_, i) { return all[i + 1] !== 1; }), []);
is('漢字：はじめての字は数えない', mk({ d: [{ b: 'kj', k: '山', g: 'good', fs: 1 }].concat([1, 2, 3, 4, 5].map(function (n) { return { b: 'kj', k: '川', g: n < 5 ? 'good' : 'miss' }; })) }).powers, [{ id: 'kj', name: '漢字', n: 5, v: 0.8 }]);
r = B.make({ d: [q('p', 'p:0', '6', ['6'], ['1'], { b: 'pk', q: '43 × 26 は？', os: 1 }), q('p', 'p:1', '6', ['6'], [], { b: 'pk', q: '43 × 27 は？', os: 1 }), q(7, '2x3', '6', ['6'], [], { os: 1 }), q(7, '2x4', '8', ['8'], [])] }, { unit: nm, sum: K.sum, kata: function (t) { return /43/.test(t) ? '2けた×2けた' : ''; } }); is('教わって解いた単元', [r.n, r.os, r.taught], [1, 3, [{ name: '2けた×2けた', n: 2 }, { name: 'ma7', n: 1 }]]);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad);
