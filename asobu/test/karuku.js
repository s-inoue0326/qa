// 手前で軽くする（js/karuku.js）の点検：node asobu/test/karuku.js
var K = require('../js/karuku.js'), P = require('../js/pack.js'), R = JSON.parse(require('fs').readFileSync(__dirname + '/../data/rules.json', 'utf8')).karuku, bad = 0, D = '2026-12-28'; P = P.Pack || P;
function ok(n, v) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n); }
function go(s, l, d) { l.split('').forEach(function (c) { K.log(s, { right: c === 'o', hasty: c === 'h', quit: c === 'q' }, d || D, R); }); return K.on(s, d || D); }
ok('2問では出ない・3問続けて外れたら出る', !go({}, 'xx') && go({}, 'xxx')); ok('早いまちがい・途中でやめた分は数えない', !go({}, 'hhhhqqq') && !go({}, 'xxhq') && go({}, 'xxhx'));
ok('間に合うと数え直し', !go({}, 'xxoxx')); ok('2問続けて合うと元に戻る', go({}, 'xxxoxo') && !go({}, 'xxxoxoo')); ok('1日3回まで・次の日は出る', (function () { var s = {}; go(s, 'xxxooxxxooxxxoo'); return !go(s, 'xxx') && go(s, 'xxx', '2026-12-29'); })());
var pk = [{ id: 'p261226a', d: D, g: 2, t: 't', q: [['8 × 7 は？', '56', '54', '63', '九九'], ['1こ 6円の あめを 4こ 買うと？', '24円', '20円', '10円', '6 × 4 ＝ 24'], ['1こ 5円の あめを 3こ 買うと？', '15円', '20円', '8円', '5 × 3 ＝ 15']] }], S = { pack: { st: { p261226a: { 1: { r: 1 } } } } }, no = function () { return false; }, z = [];
for (var i = 0; i < 300; i++) z.push(K.rei(S, pk, P.make(pk[0], 0, Math.random), P, Math.random, no)); ok('計算は数を変えたれい。今の問題と答えが同じにならない', z.every(function (r) { return r && r.q !== '8 × 7 は？' && r.a !== '56'; }));
var w = K.rei(S, pk, P.make(pk[0], 2, Math.random), P, Math.random, no); ok('文章題は、もう解けた問題をれいに', w && w.a === '24円' && /24/.test(w.how)); ok('解けた問題が無い・今日の残りの問題は、れいにしない', K.rei({ pack: { st: {} } }, pk, P.make(pk[0], 2, Math.random), P, Math.random, no) === null && K.rei(S, pk, P.make(pk[0], 2, Math.random), P, Math.random, function () { return true; }) === null);
var B = { saved: 2, enemy: { hp: 101 } }, s = {}; ok('2回かばったら1度だけ弱る・ボスは弱らない', K.tired(s, B, D, R) && B.enemy.hp === 51 && !K.tired(s, B, D, R) && !K.tired({}, { saved: 2, lamp: {}, enemy: { hp: 9 } }, D, R) && !K.tired({}, { saved: 1, enemy: { hp: 9 } }, D, R));
process.exit(bad ? 1 : 0);
