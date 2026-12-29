// みんなでバトルの計算（js/kyo.js の Core）：知らせが落ちても・順番が変わっても・途中で抜けても、全員が最後まで行けて、同じ終わりになるか
// node asobu/test/kyo.js
var K = require('../js/kyo.js'), bad = 0, seed = 7; function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function ok(v, t) { if (!v) { bad++; console.log('NG', t); } }
var ID = ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccccccccccc', 'dddddddddddd'];
function run(n, o) {
  var ids = ID.slice(0, n), P = ids.map(function (i) { return K.make(ids, i); }), q = 0, asks = ids.map(function () { return 0; }), hits = 0, combos = 0, t;
  function fire(p) { var x, c = 0; while ((x = p.next()) && c++ < 60); if (p.up() && rnd() < 0.3 && !o.shut) { p.open(p.o); while ((x = p.next()) && c++ < 60); } }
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
// だれも待たせない：1人が1問も答えていなくても、ほかの子だけで最後まで進む。とどめは、かならず合体わざ
var p = K.make(ID.slice(0, 3), ID[0]), nq = 0; while (p.st < K.LAST && nq < 200) { p.answer(2); nq++; while (p.next()); if (p.up()) { p.open(p.o); while (p.next()); } } ok(p.st === K.LAST && p.c.every(Boolean), '1人の子を待ってしまう'); console.log('3人の分を1人で', nq);
// 1人で始めて、助っ人が2人来る：敵の体力は増えない・来ると減る・最後は同じになる
for (r = 0; r < 60; r++) {
  var A = K.make([ID[0]], ID[0], 1), top = A.max(0), was; A.answer(2); while (A.next()); was = A.hp(A.st); var l2 = [ID[0], ID[1]], B = K.make(l2.slice(), ID[1], 1); B.merge(ID[0], A.pack()); B.gift(); A.add(ID[1]); A.merge(ID[1], B.pack()); while (A.next()); while (B.next()); ok(A.st > 0 || A.hp(0) < was, '助っ人が来ても減らない'); ok(A.max(0) === top, '敵が強くなった');
  A.add(ID[2]); B.add(ID[2]); var Z = K.make(l2.concat(ID[2]), ID[2], 1); Z.merge(ID[0], A.pack()); Z.merge(ID[1], B.pack()); Z.gift(); var G = [A, B, Z]; for (t = 0; t < 2000 && G.some(function (q) { return q.st < K.LAST; }); t++) { var w = rnd() * 3 | 0; if (G[w].st < K.LAST && rnd() < 0.5) { G[w].answer(good()); while (G[w].next()); if (G[w].up()) { G[w].open(G[w].o); while (G[w].next()); } } G.forEach(function (q, k) { if (k !== w && rnd() < 0.5) { q.merge([ID[0], ID[1], ID[2]][w], JSON.parse(JSON.stringify(G[w].pack()))); while (q.next()); } }); } ok(G.every(function (q) { return q.st === K.LAST; }), '助っ人がいると終わらない');
}
// バリア：開くまで倒れない・開けた数は戻らない・開くとためた攻撃がまとめて効く
var W = K.make(ID.slice(0, 2), ID[0]); for (r = 0; r < 80 && W.st < K.LAST; r++) { W.answer(2); while (W.next()); } ok(W.st === K.LAST - 1 && W.up() && W.hp(W.st) === W.max(W.st), 'バリアの前に けずれた'); ok(!W.open(1), '順番をとばして開いた'); for (r = 0; r < 3; r++) ok(W.open(r), '開かない ' + r); while (W.next()); ok(W.st === K.LAST, '開いても効かない'); W = K.make(ID.slice(0, 2), ID[0]); W.merge(ID[1], { a: [], h: [], c: [], o: 99 }); ok(W.o === K.WALL, 'へんな数');
// へんな知らせで落ちない
[null, {}, { a: 1 }, { a: [1e9, -5, 'x'], h: [1e9, {}, null], c: [1e9], st: 99 }].forEach(function (m) { var k = K.make(ID.slice(0, 2), ID[0]); k.merge(ID[1], m); ok(k.st <= K.LAST && !isNaN(k.hp(0)), 'へんな知らせ'); });
ok(!K.good({ g: 'abcdef', ids: ID.slice(0, 2), who: [{}, {}], foes: [{ id: '<b>', s: 1 }, { id: 'e01', s: 1 }, { id: 'e01', s: 1 }] }, ID[0]), '敵の番号の形'); ok(K.good({ g: 'abcdef', ids: ID.slice(0, 2), who: [{}, {}], foes: [{ id: 'k01', s: 1 }, { id: 'e01', s: 1 }, { id: 'e01', s: 1 }] }, ID[0]), '正しい形');
// 途中で1人抜けても、次のバリアは、残った人数の体力で決まる（0の攻撃で続けて出ない）。待っている間に人数が変わっても開けられる
(function () { var a = 'aaaaaaaaaa01', b = 'bbbbbbbbbb12', G = K.make([a, b], a); G.st = 2; ok(G.up() && G.open(0), '①が開かない'); G.off[b] = 1; ok(!G.up(), '抜けたら すぐ②が出る'); ok(!G.open(1) && G.open(1, true) && G.o === 2, '待っている間に開けられない'); ok(!G.open(1, true), '2回開く'); })();
// 抜けて戻っても、数がそろえば、バリアがあるかは どの端末でも同じ（片方だけ②が始まらない）
for (var q9 = 0; q9 < 3000; q9++) (function () { var a = 'aaaaaaaaaa01', b = 'bbbbbbbbbb12', A = K.make([a, b], a), B = K.make([a, b], b), n = 0; A.st = B.st = 2; function sy() { A.merge(b, B.pack()); B.merge(a, A.pack()); A.merge(b, B.pack()); } function hit(X) { X.answer(rnd() * 3 | 0); while (X.next() === 'combo'); X.hp(2); }
  for (var k = 0; k < 14; k++) { var z = rnd(); if (z < 0.2) { A.off[b] = 1; A.hp(2); } else if (z < 0.4) delete A.off[b]; else hit(z < 0.7 ? A : B); if (A.up() && rnd() < 0.5) A.open(A.o); if (!A.off[b]) { sy(); if (A.st === 2 && B.st === 2) { ok(A.o === B.o && A.up() === B.up(), '戻った後、端末で バリアがちがう'); if (bad) return; } } } })();
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
