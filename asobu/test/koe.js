// 声でつなぐバリアの計算（js/koe.js の Core）。node asobu/test/koe.js
var C = require('../js/koe.js'), bad = 0, ID = ['aaaaaaaaaa01', 'bbbbbbbbbb12', 'cccccccccc23', 'dddddddddd34'];
function ok(v, t) { if (!v) { bad++; console.log('NG', t); } } function hx() { return ('00000' + (Math.random() * 0xffffff | 0).toString(16)).slice(-6); }
var tell = {};
for (var n = 1; n <= 4; n++) for (var i = 0; i < 3; i++) for (var t = 0; t < 400; t++) {
  var w = ID.slice(0, n), S = { i: i, n: 1, w: w, s: hx() }, g = hx(), P = C.plan(S, g), Q = C.plan(JSON.parse(JSON.stringify(S)), g); ok(P.tg === Q.tg && P.tell === Q.tell && P.hit === Q.hit, '端末でちがう'); ok(C.good(S, ID), '札の形');
  ok(n === 1 ? !P.tell && P.hit === w[0] : P.tell !== P.hit && w.indexOf(P.tell) >= 0 && w.indexOf(P.hit) >= 0, '役'); if (n === 3 && i === 0) tell[P.tell] = (tell[P.tell] || 0) + 1;
  if (i < 2) w.forEach(function (id) { var o = P.ops(id); if (id === P.tell) return; ok(o.length === 4 && new Set(o).size === 4, 'ボタンが4つでない ' + o); ok((o.indexOf(P.tg) >= 0) === (id === P.hit), '弱点のボタンは1人だけ'); ok(o.join() === Q.ops(id).join(), '並び'); if (i === 1) ok(o.filter(function (x) { return x[0] === P.tg[0]; }).length === (id === P.hit ? 2 : 1), '②に同じ形が無い ' + o); });
}
console.log('伝える役の回数（3人）', JSON.stringify(tell)); ok(Object.keys(tell).length === 3, '役がかたよる');
// 札を出すか
var a = ID.slice(0, 2), S1 = { i: 0, n: 1, w: [ID[0]], s: 'aaaaaa' }, S2 = { i: 0, n: 1, w: a, s: 'aaaaaa' };
ok(!C.deal(null, 0, [ID[0]], 1000, false) && C.deal(null, 0, [ID[0]], C.WAIT + 1, false) && C.deal(null, 0, [ID[0]], 0, true) && C.deal(null, 0, a, 0, false), '始める時'); ok(C.deal(S1, 0, a, 0, false), '1人の所へ来た'); ok(!C.deal(S2, 0, ID.slice(0, 3), 0, false), '①は あとの子が来ても出し直さない'); ok(C.deal({ i: 2, n: 1, w: a, s: 'aaaaaa' }, 2, ID.slice(0, 3), 0, false), '③は出し直す'); ok(C.deal(S2, 0, [ID[0]], C.WAIT + 1, false), '相手がいなくなった'); ok(C.deal(S2, 1, a, 0, false), '次のバリア');
ok(C.newer({ i: 0, n: 2, s: 'b' }, { i: 0, n: 1, s: 'a' }) && C.newer({ i: 0, n: 1, s: 'a' }, { i: 0, n: 1, s: 'b' }) && !C.newer({ i: 0, n: 1, s: 'a' }, { i: 0, n: 1, s: 'a' }), '新しさ');
[null, {}, { i: 5 }, { i: 0, n: 1, w: ['x'], s: 'aaaaaa' }, { i: 0, n: 1, w: [], s: 'aaaaaa' }, { i: 0, n: 1, w: a, s: '<b>' }].forEach(function (s) { ok(!C.good(s, ID), 'へんな札'); });
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
