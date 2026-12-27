// 「同じ問題ばかり」になっていないかを数える。node asobu/test/kasanari.js
// 戦いを続けた形（5問に1問はほかの教科）で、学年ごとに 1日40問×14日×6人分を出し、同じ日に同じ問題・直前と同じ聞き方が出た割合を見る
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, R = J('data/rules.json'), G = require('../js/engine.js'), K = require('../js/kyouka.js'), Q = require('../js/quiz.js'), KJ = require('../js/kanji.js'), bad = 0;
var C = require('../js/core.js').make(R, G, J('data/town.json'), K), KAN = KJ.load(J('data/kanji.json')); C.Quiz = Q; C.packs = function () { return []; };
function ng() { bad++; console.log.apply(console, ['NG'].concat([].slice.call(arguments))); }
function dayOf(d) { return new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10); }
function run(g, p, seed, D, N) {
  var s = C.newSave(seed), r = G.rng(seed + 3), o = { ma: [], sub: [], top: [] }; C.setMath(s, g, 1); C.setKanji(s, g, 0); C.initSub(s, g); s.friend = 'p1'; s.friends = ['p1'];
  for (var d = 0; d < D; d++) {
    for (var i = 0; i < N; i++) {
      var z = C.mixMake(s, r, K.plain, dayOf(d)), ok = r() < p;
      if (z) { o.sub.push([d, z.id + z.x.k, z.x.q]); C.subDone(s, { sub: z.b, step: z.id, k: z.x.k, right: ok, sec: 9 }, dayOf(d)); }
      else { z = C.maMake(s, C.askStep(s, null), r, dayOf(d)); if (/undefined|null|\{/.test(z.x.q)) ng('文', z.x.q); o.ma.push([d, z.step + ':' + z.x.k, z.step + z.x.f]); C.quizDone(s, null, 0, { step: z.step, k: z.x.k, right: ok, sec: 9 }, true, dayOf(d)); }
      if (C.door(s).open && s.hero.won < 10) { var t0 = C.T.top(s.hero); C.T.bossWon(s.hero); if (C.T.past(s.hero).indexOf(C.T.top(s.hero)) >= 0) ng('ボスのあとで段がもどった', t0, C.T.top(s.hero)); }
    } o.top.push(C.T.top(s.hero));
  } return o;
}
function same(l) { var by = {}, n = 0; l.forEach(function (a) { var k = a[0] + '|' + a[1]; if (by[k]) n++; by[k] = 1; }); return Math.round(n / l.length * 1000) / 10; }
function row(l) { return Math.round(l.filter(function (a, i) { return i && l[i - 1][2] === a[2]; }).length / l.length * 1000) / 10; }
[1, 2, 3, 4].forEach(function (g) { [0.5, 0.7, 0.9].forEach(function (p) {
  var A = { ma: [], sub: [] }, t; for (var n = 1; n < 7; n++) { t = run(g, p, n * 31, 14, 40); ['ma', 'sub'].forEach(function (k) { A[k] = A[k].concat(t[k].map(function (a) { return [n * 100 + a[0], a[1], a[2]]; })); }); }
  var v = [same(A.ma), row(A.ma), same(A.sub)]; console.log(g + '年 正解' + p * 100 + '%　同じ日に同じ問題 ' + v[0] + '%　直前と同じ聞き方 ' + v[1] + '%　教科で同じ日に同じ問題 ' + v[2] + '%　段 ' + t.top.join(' ')); if (v[0] > 2 || v[1] > 5 || v[2] > 2) ng('同じ物が多い', g, p, v);
}); });
// 漢字：すぐ前の4字は出ない
var s = C.newSave(3), r = G.rng(4), h = []; C.setMath(s, 1, 1); C.setKanji(s, 1, 0); for (var i = 0; i < 400; i++) { var x = C.kanjiPick(s, KAN, dayOf(Math.floor(i / 40)), h[h.length - 1]); if (h.slice(-4).indexOf(x.k) >= 0) ng('漢字が近すぎる', x.k, i); h.push(x.k); C.kanjiDone(s, { g: r() < 0.8 ? 'good' : 'miss', k: x.k, peek: C.kanjiNew(s, x.k), sec: 9 }, dayOf(Math.floor(i / 40))); }
// 聞き方を変えても、答え・選ぶ物・名前は変わらない
for (var st = 1; st <= Q.MAX; st++) for (i = 0; i < 400; i++) { var a = Q.make(st, Math.random), b = [a.k, a.a, a.c.join()], v = Q.vary(st, a, Math.random); if (JSON.stringify(b) !== JSON.stringify([v.k, v.a, v.c.join()])) ng('答えが変わった', st, v.q); }
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
