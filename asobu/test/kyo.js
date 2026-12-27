// みんなでバトルの計算（js/kyo.js の Core）：知らせが落ちても・順番が変わっても・途中で抜けても、全員が最後まで行けて、同じ終わりになるか
// node asobu/test/kyo.js
var K = require('../js/kyo.js'), bad = 0, seed = 7; function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function ok(v, t) { if (!v) { bad++; console.log('NG', t); } }
var ID = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccccccccccc', 'dddddddddddd'];
function run(n, o) {
  var ids = ID.slice(0, n), P = ids.map(function (i) { return K.make(ids, i); }), q = 0, asks = ids.map(function () { return 0; }), hits = 0, combos = 0, t;
  function fire(p) { var x, c = 0; while ((x = p.next()) && c++ < 60); }
  for (t = 0; t < 4000 && P.some(function (p, i) { return p.st < K.LAST && !(o.leave === i && t > 40); }); t++) {
    var i = rnd() * n | 0; if (o.leave === i && t > 40) { if (t > 60) P.forEach(function (p, j) { if (j !== i) { p.off[ids[i]] = 1; fire(p); } }); continue; }
    if (rnd() < (o.slow === i ? 0.1 : 0.5) && P[i].st < K.LAST) { var before = P[i].hp(P[i].st); P[i].answer(o.pts(i)); asks[i]++; fire(P[i]); ok(P[i].st >= K.LAST || P[i].st > 0 || P[i].hp(P[i].st) <= before, '体力が増えた'); }
    for (var j = 0; j < n; j++) if (j !== i && rnd() > o.drop) { var m = JSON.parse(JSON.stringify(P[i].pack())); if (rnd() < 0.2 && o.old && o.old[i]) P[j].merge(ids[i], o.old[i]); P[j].merge(ids[i], m); if (o.old) o.old[i] = m; fire(P[j]); }
  }
  P.forEach(function (p, i) { if (o.leave !== i) ok(p.st === K.LAST, o.name + ' ' + n + '人：終わらない ' + i + ' st' + p.st); }); combos = P[0].c.reduce(function (a, b) { return a + b; }); return { asks: asks, combos: combos };
}
function good() { return rnd() < 0.7 ? 2 : 1; }
for (var n = 2; n <= 4; n++) for (var r = 0; r < 60; r++) {
  var a = run(n, { name: 'ふつう', drop: 0, pts: good }); ok(a.combos >= 3, '敵1体に1回は、合体わざ'); if (!r) console.log(n + '人 1人の問題数', a.asks.join(','), '合体わざ', a.combos);
  run(n, { name: '落ちる', drop: 0.7, pts: good, old: [] }); run(n, { name: 'おそい子', drop: 0.3, slow: 1, pts: good }); run(n, { name: '抜ける', drop: 0.3, leave: 1, pts: good });
  var z = run(n, { name: '全部まちがい', drop: 0.2, pts: function () { return 0; } }); if (!r) console.log(n + '人 全部まちがい', z.asks.join(','));
}
// 待っている子がいる時は、体力0でも とどめに ならない。force で進む
var p = K.make(ID.slice(0, 2), ID[0]); for (var i = 0; i < 8; i++) { p.answer(2); while (p.next()); } ok(p.st === 0 && p.wait(), '1人だけで倒せてしまう'); ok(p.next(true) === 'down' && p.st === 1, 'force で進まない');
// へんな知らせで落ちない
[null, {}, { a: 1 }, { a: [1e9, -5, 'x'], h: [1e9, {}, null], c: [1e9], st: 99 }].forEach(function (m) { var k = K.make(ID.slice(0, 2), ID[0]); k.merge(ID[1], m); ok(k.st <= K.LAST && !isNaN(k.hp(0)), 'へんな知らせ'); });
ok(!K.good({ g: 'abcdef', ids: ID.slice(0, 2), who: [{}, {}], foes: [{ id: '<b>', s: 1 }, { id: 'e01', s: 1 }, { id: 'e01', s: 1 }] }, ID[0]), '敵の番号の形'); ok(K.good({ g: 'abcdef', ids: ID.slice(0, 2), who: [{}, {}], foes: [{ id: 'k01', s: 1 }, { id: 'e01', s: 1 }, { id: 'e01', s: 1 }] }, ID[0]), '正しい形');
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
