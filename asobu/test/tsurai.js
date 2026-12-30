// node asobu/test/tsurai.js … つらい合図（でたらめな数字・足止め）と、やさしい1問・別の日にもどす決まりの計算。画面は tsurai_look.js
var T = require('../js/tsurai.js'), bad = 0, M = 60000, D = '2026-01-05', D2 = '2026-01-06';
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
[['534', '6', '2×3は？', 2], ['1223334', '18', '3×6は？', 2], ['886', '18', '3×6は？', 2], ['0', '18', '3×6は？', 1], ['777', '76', '48＋28は？', 1], ['99999こ', '12こ', '3こずつ 4さら', 2],
 ['17', '18', '3×6は？', 0], ['81', '18', '3×6は？', 0], ['9', '18', '3×6は？', 0], ['110', '100', '60＋40は？', 0], ['36', '6', '2×3は？', 0], ['0', '0', '5−5は？', 0], ['12', '赤', '何色？', 0], ['3あまり2', '3あまり1', '10÷3は？', 0], ['1234567', '12345678', '12340000＋5678は？', 0], ['100', '99', '33×3は？', 0], ['111', '111', '55＋56は？', 0]
].forEach(function (q) { is('点 ' + q[0] + '（答え ' + q[1] + '）', T.wild(q[0], q[1], q[2]), q[3]); });
var x = { q: '3×6は？', a: '18' }, s = {}, t = 1e12;
is('1回だけなら、もう一度入れてもらう', T.typed(s, '886', x, t, D), 1); is('ふつうの まちがい', T.typed(s, '16', x, t + M, D), 0); is('16分たつと忘れる', T.typed(s, '886', x, t + 17 * M, D), 1); is('続いたら助け手', T.typed(s, '0', x, t + 18 * M, D), 2);
s = {}; is('少し変は、2回までは ふつう', [T.typed(s, '0', x, t, D), T.typed(s, '0', x, t, D), T.typed(s, '0', x, t, D)], [0, 0, 2]);
s = { kimo: [{ t: t - 5 * M, w: 'swing' }] }; is('強くふった後は、1回で', T.typed(s, '886', x, t, D), 2); is('直後', [T.hot(s, t), T.hot(s, t + 6 * M), T.hot({ kimo: [{ t: t }] }, t)], [true, false, false]);
s = {}; is('足止め3回', [T.tome(s, t, D), T.tome(s, t + M, D), T.tome(s, t + 2 * M, D), T.tome(s, t + 3 * M, D)], [false, false, true, false]); s = {}; T.tome(s, t, D); T.tome(s, t + 9 * M, D); is('足止め：間があけば出ない', T.tome(s, t + 11 * M, D), false);
s = { rush: { n: 3 } }; T.came(s, 'p:1', t, D); T.came(s, 'p:2', t, D); is('その日ずっと やさしく、次の日は いつもどおり', [T.soft(s, D), T.soft(s, D2), !!s.rush], [true, false, false]);
is('今日は出さない', [T.skip(s, 'p:1', D), T.skip(s, 'p:3', D), T.back(s, 'p:1', D)], [true, false, false]); is('次の日は1問だけ もどす', [T.back(s, 'p:1', D2), T.skip(s, 'p:2', D2), T.back(s, 'p:2', D2), T.skip(s, 'p:1', D2)], [true, true, false, false]);
T.done(s, 'p:1'); is('できたら終わり。もう1つは さらに次の日', [T.skip(s, 'p:2', D2), T.back(s, 'p:2', '2026-01-07')], [true, true]); T.done(s, 'p:2'); is('印が残らない', s.tsuE, undefined);
s = {}; T.came(s, null, t, D, 'tome'); is('足止めでは、問題を やさしくしない', T.soft(s, D), false); is('リモコンに出す間', [T.near(s, t + M), T.near(s, t + 11 * M), T.near(null, t)], [true, false, false]);
var P = [{ id: 'p', q: [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['e', '5']] }], mk = function (p, i) { return { k: p.id + ':' + i, c: ['1', '2'] }; }; s = { pack: { st: { p: { 0: { r: 1, w: 0 }, 1: { r: 0, w: 2 }, 2: { r: 1, w: 0 }, 3: { r: 2, w: 0 }, 4: { r: 1, w: 3 } } } } };
var got = {}; for (var i = 0; i < 30; i++) got[T.sure(s, P, mk, Math.random, D, 'p:0').x.k] = 1; is('やさしい1問は、前に自分で解けた物だけ', Object.keys(got).sort(), ['p:2', 'p:3', 'p:4'].filter(function (k) { return got[k]; })); is('まちがえた物は出さない', !!got['p:1'], false); is('無ければ null', T.sure({ pack: { st: {} } }, P, mk, Math.random, D), null);
is('前の記録のでたらめを除く', T.clean({ q: '3×6は？', a: '18', c: ['18', '9'], w: ['886', '17', '9'] }), ['17', '9']);
var K = require('../js/kiroku.js'), S = K.sum([{ b: 'pk', st: 'p', k: 'p:1', q: '3×6は？', a: '18', c: ['18'], w: [], z: ['886'], ok: 0 }, { b: 'pk', st: 'p', k: 'p:2', q: '3×6は？', a: '18', c: ['18'], w: ['1223334'], ok: 1 }, { b: 'pk', st: 'p', k: 'p:3', q: '3×6は？', a: '18', c: ['18'], w: ['1223334'], ok: 0 }, { b: 'pk', st: 'p', k: 'p:4', q: '3×6は？', a: '18', c: ['18'], w: ['17'], ok: 1 }], function () { return '紙'; }); is('ふりかえり・分析に入らない', [S.n, S.o, S.d], [2, 1, 1]);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
