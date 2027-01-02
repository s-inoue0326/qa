// 同じ問題は、どんな時も 元の形で1日2回まで（本人の決まり。Astra3 2027-01-02 の高2）。出せる物が無い時は、行き止まりにせず今日の分を終わる：node asobu/test/nikai.js
var fs = require('fs'), J = function (n) { return JSON.parse(fs.readFileSync(__dirname + '/../data/' + n + '.json', 'utf8')); }, P = require('../js/pack.js'), R = J('rules'), C = require('../js/core.js').make(R, require('../js/engine.js'), J('town'), require('../js/kyouka.js')), bad = 0, D = '2027-01-02', Y = '2027-01-01';
function ok(n, v, x) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n, v || x === undefined ? '' : JSON.stringify(x)); }
function kan(i, t) { return ['「字' + t + i + '」の 読みは？', 'よ' + t + i, 'み' + i, 'ろ' + i, '考える。']; } function kei(a, b) { var v = a * b; return [a + ' × ' + b + ' は？', String(v), String(v + 10), String(v + 7), '考える。']; }
function rnd(n) { return Math.floor(Math.random() * n); }
// 画面（ui.js の kamiAny・dasuX）と同じ選び方：今日の分 → kamiMore。2回解いた物は類題だけ
function pick(s) {
  var w = C.owNow(s, D), l = w.length ? w : C.kamiMore(s, D, Math.random), i, q, x; for (i = 0; i < l.length; i++) { q = l[i]; x = q.like && P.like(q.p, q.i, Math.random) || (C.kamiSu(s, q.p, q.i, D) ? P.like(q.p, q.i, Math.random) : P.make(q.p, q.i, Math.random)); if (x) return { p: q.p, x: x, ow: w.length > 0 }; } return null;
}
var max = 0, tomari = [], nai = 0, tu = 0, kazu = 0, kara = 0;
for (var t = 0; t < 1500; t++) (function () {
  var n = 1 + rnd(6), m = rnd(4), kx = t % 3, mk = function (i, s0) { return kx === 0 ? kan(i, s0) : kx === 1 ? kei(12 + i, 3 + i % 5) : i % 2 ? kan(i, s0) : kei(12 + i, 3 + i % 5); }, packs = [{ id: 't270102aaaaaa', d: D, g: 2, t: 'きょう', n: n, q: Array.from({ length: n }, function (_, i) { return mk(i, 'a'); }) }], s = C.newSave(1), c = {}, i, z, k, r, last = '', no = 0, tori = false;
  if (m) packs.push({ id: 't270101bbbbbb', d: Y, g: 2, t: 'まえ', n: m, q: Array.from({ length: m }, function (_, i) { return mk(i + 20, 'b'); }) }); P.set({ v: 1, packs: packs }); C.packs = P.all; C.initSub(s, 2); s.pack = { g: 2, st: {} }; s.friend = 'p1';
  for (i = 0; i < m; i++) { C.owNow(s, Y); C.subDone(s, { sub: 'pk', step: packs[1].id, k: packs[1].id + ':' + i, right: Math.random() < 0.6, sec: 9 }, Y); }
  for (i = 0; i < 60; i++) {
    if (i === 12 && t % 4 === 0) { tori = true; packs = packs.concat({ id: 't270102cccccc', d: D, g: 2, t: '撮り直し', n: n, q: packs[0].q.map(function (x) { return x.slice(); }) }); P.set({ v: 1, packs: packs }); C.packs = P.all; C.owEat(s, D, 't270102cccccc'); }   // 同じ面を撮り直した
    z = pick(s); if (!z) { nai++; var o = C.owDay(s, D); if (o.left) tomari.push([t, 'left', o.left, o.k]); if (C.owPaper(s, D)) tomari.push([t, 'paper']); if (!C.kamiNai(s, D)) tomari.push([t, 'nai']); break; }
    k = z.x.k; if (!z.x.like) { var h = z.x.q + z.x.a; c[h] = (c[h] || 0) + 1; max = Math.max(max, c[h]); } else if (z.x.q === last) tu++; last = z.x.q; kazu++; r = Math.random();
    if (r < 0.1) { C.subDone(s, { sub: 'pk', step: z.p.id, k: k, right: false, quit: true, like: z.x.like ? z.x.q : undefined, sec: 9 }, D); C.subDone(s, { sub: 'pk', step: z.p.id, k: k, right: false, cnt: 1, like: z.x.like ? z.x.q : undefined, sec: 9 }, D); }   // まちがえて とじ、開き直して解き終えた
    else C.subDone(s, { sub: 'pk', step: z.p.id, k: k, right: r < 0.75, like: z.x.like ? z.x.q : undefined, sec: 9 }, D);
    o = C.owDay(s, D); if (!o.left && !o.end) { o.end = 1; if (i % 2) C.owMore(s, D); }
  }
  if (kx !== 0 && i < 60 && packs.some(function (p) { return p.q.some(function (x) { return / × /.test(x[0]); }); })) tomari.push([t, '計算があるのに 無くなった']);
  if (kx === 0 && i === 60) kara++;
})();
ok('元の形の問題は、どの子も1日2回まで（1500通り・' + kazu + '問）', max <= 2, max); ok('出せる物が無い時は、今日の分が終わり、次の紙も残っていない（行き止まりなし）', !tomari.length, tomari.slice(0, 5)); ok('漢字だけの紙は、2回ずつで無くなる', nai > 300 && !kara, [nai, kara]);
// 1面だけの子・紙の無い日（今日の分は20問）
(function () {
  var q = [0, 1, 2, 3, 4].map(function (i) { return kan(i, 'z'); }), s = C.newSave(1), n = 0, z; P.set({ v: 1, packs: [{ id: 't270101dddddd', d: Y, g: 2, t: 'x', n: 5, q: q }] }); C.packs = P.all; C.initSub(s, 2); s.pack = { g: 2, st: {} }; s.friend = 'p1'; C.owNow(s, Y); q.forEach(function (_, i) { [0, 1].forEach(function () { C.subDone(s, { sub: 'pk', step: 'x', k: 't270101dddddd:' + i, right: true, sec: 9 }, Y); }); });
  while ((z = pick(s)) && n < 99) { n++; C.subDone(s, { sub: 'pk', step: 'x', k: z.x.k, right: true, sec: 9 }, D); } var o = C.owDay(s, D); ok('前の日の5問しか無い日は、10問で今日の分が終わる（20問に とどかなくても）', n === 10 && o.left === 0 && C.owHi(s, D) === 9, [n, o.left, o.k]);
  ok('次の日は、また出る', C.kamiMore(s, '2027-01-03', Math.random).length === 5 && !C.kamiNai(s, '2027-01-03'));
  var k = s.hero.kp; ok('ボスの扉の数は、今日合った問題の数だけ 進んでいる', k && k.n === 5 + 5, k);
})();
// 5歳には関係しない
(function () { var s = C.newSave(1); s.small = { age: 5, y: 2021 }; s.friend = 'p1'; ok('5歳は、いつも「出せる物が無い」にならない', !C.kamiNai(s, D)); s.kq = { d: D, a: {}, n: {}, c: { 'x:1': 9 }, last: '' }; ok('5歳は、いつも「出せる物が無い」にならない（記録があっても）', !C.kamiNai(s, D)); })();
// 速さ：紙が150枚ある子
(function () { var l = Array.from({ length: 150 }, function (_, j) { return { id: 't270101' + ('00000' + j.toString(16)).slice(-6), d: Y, g: 2, t: 'x', n: 8, q: Array.from({ length: 8 }, function (_, i) { return i % 2 ? kan(j * 10 + i, 'q') : kei(11 + j % 80, 2 + i); }) }; }), s = C.newSave(1), t0, i; P.set({ v: 1, packs: l }); C.packs = P.all; C.initSub(s, 2); s.pack = { g: 2, st: {} }; s.friend = 'p1'; l.forEach(function (p) { s.pack.st[p.id] = {}; p.q.forEach(function (_, i) { s.pack.st[p.id][i] = { r: 2, d: Y, n: 1, w: 0 }; }); }); s.kq = { d: D, a: {}, n: {}, c: {}, last: '' }; s.kq.c[l[0].id + ':0'] = 1; C.owDay(s, D); t0 = Date.now(); for (i = 0; i < 300; i++) C.kamiNai(s, D); var t1 = (Date.now() - t0) / 300; t0 = Date.now(); for (i = 0; i < 30; i++) C.kamiMore(s, D, Math.random); console.log('   1200問の子：kamiNai ' + t1.toFixed(2) + ' ミリ秒・kamiMore ' + ((Date.now() - t0) / 30).toFixed(1) + ' ミリ秒'); ok('紙が多い子でも、毎回は重くない', t1 < 2); })();
process.exit(bad ? 1 : 0);
