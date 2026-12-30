// node asobu/test/oshi.js … 「教えた」の印（oshi.js）：印の付いた1問が、段・連続・マスター・弱点に数えられないか。後から付けても外しても合うか。ごほうびは減らないか
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '../data/'), J = function (f) { return JSON.parse(fs.readFileSync(D + f, 'utf8')); }, R = J('rules.json'), G = require('../js/engine.js'), K = require('../js/kyouka.js'), Oshi = require('../js/oshi.js');
var C = require('../js/core.js').make(R, G, J('town.json'), K), O = Oshi.make(C), bad = 0, P = [{ id: 'a', t: '', g: 2, d: '2026-12-01', q: [] }]; for (var n = 0; n < 40; n++) P[0].q.push([(12 + n) + ' ＋ ' + (13 + n) + ' は？', String(25 + 2 * n), []]);
C.packs = function () { return P; };
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function day(n) { return new Date(Date.UTC(2027, 0, 1) + n * 864e5).toISOString().slice(0, 10); }
var clock = 1e12; Date.now = function () { return clock += 1000; };
function kid(g) { var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, g || 1, 1); return s; }
function small() { var s = kid(); s.small = { age: 5, adv: 1, lv: { kazu: 1, onaji: 1, kotoba: 1 } }; return s; }
function paper() { var s = kid(2); s.pack = { g: 2, st: {} }; s.think = 'norm'; return s; }
function sm(s, ok, d, os, kind) { kind = kind || 'kazu'; O.ask(s, 'q'); if (os) O.tap(s); return C.quizDone(s, null, 0, { small: kind, lv: s.small.lv[kind], k: 'q', right: ok, sec: 9 }, true, day(d || 0)); }
function pk(s, i, ok, d, os, x) { O.ask(s, 'a:' + i); if (os) O.tap(s); C.askLog(s, 'a:' + i, true, ok); return C.subDone(s, Object.assign({ sub: 'pk', step: 'a', k: 'a:' + i, right: ok, sec: 20 }, x), day(d || 0)); }
function ma(s, k, ok, d, os) { O.ask(s, k); if (os) O.tap(s); C.askLog(s, s.hero.now, true, ok); return C.quizDone(s, null, 0, { step: s.hero.now, k: k, right: ok, sec: 9 }, true, day(d || 0)); }
function learn(s) { var o = {}; Object.keys(s.pack && s.pack.st.a || {}).forEach(function (i) { Object.assign(o, Oshi.units(s, "a:" + i)); }); Object.assign(o, Oshi.units(s, "")); o.sm = JSON.stringify([s.small && s.small.lv, s.small && s.small.fl]); o.ms = JSON.stringify(s.ms || {}); Object.keys(o).forEach(function (u) { if (/^hero\tst/.test(u) && JSON.parse(o[u]).n === 0) delete o[u]; }); return o; } function norm(v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (o, k) { var x = norm(v[k]); if (x !== undefined && JSON.stringify(x) !== '{}') o[k] = x; return o; }, {}) : v; } function same(a, b) { var f = function (o) { return JSON.stringify(norm(Object.keys(o).reduce(function (r, k) { r[k] = o[k] === undefined ? undefined : JSON.parse(o[k]); return r; }, {}))); }; return f(a) === f(b); }
var last = function (s, i) { return O.list(s, day(0))[i || 0]; }, i, s, s2, a, b, e;

// 5さい：5問続けて合うと1つ上がる
s = small(); for (i = 0; i < 5; i++) sm(s, true); is('印が無ければ 5問で上がる', s.small.lv.kazu, 2);
s = small(); for (i = 0; i < 9; i++) sm(s, true, 0, true); is('教えた正解は 何問続いても 上がらない', [s.small.lv.kazu, (s.small.last || []).length], [1, 9]);
s = small(); for (i = 0; i < 4; i++) sm(s, true); sm(s, true, 0, true); is('4問のあとの教えた1問では 上がらない', s.small.lv.kazu, 1); sm(s, true); is('次に1人で合ったら 上がる（続いた数は切れない）', s.small.lv.kazu, 2);
s = small(); sm(s, false); sm(s, false, 0, true); is('教えた まちがいは、下げる数に入らない', s.small.lv.kazu, 1); sm(s, false); is('1人の2問で 下がる', s.small.lv.kazu, 0);
s = small(); for (i = 0; i < 5; i++) sm(s, true); O.mark(s, last(s).t, true); is('後から付けると、上がった段が もどる', s.small.lv.kazu, 1); O.mark(s, last(s).t, false); is('外すと、また上がる', s.small.lv.kazu, 2);
s = small(); for (i = 0; i < 5; i++) sm(s, true); O.mark(s, last(s, 3).t, true); is('途中の1問に付けても、後の問題を数え直す', [s.small.lv.kazu, s.small.fl.kazu.run], [1, 4]);
s = small(); for (i = 0; i < 5; i++) sm(s, true); s.small.lv.kazu = 0; O.mark(s, last(s).t, true); is('間に外から変えた段は 触らない', s.small.lv.kazu, 0);
s = small(); s2 = small(); for (i = 0; i < 6; i++) { a = sm(s, true, 0, true); b = sm(s2, true); } is('経験値・コイン・解いた数は 減らない', [s.hero.exp, s.hero.lv, s.coin, s.quiz.all, s.ow.ok], [s2.hero.exp, s2.hero.lv, s2.coin, s2.quiz.all, s2.ow.ok]);
is('その日の正解の数は 分けて数える', [s.quiz.days[day(0)].ok, s.quiz.days[day(0)].os, s2.quiz.days[day(0)].ok], [0, 6, 6]);

// 紙
s = paper(); s2 = paper(); C.owDay(s, day(0)); pk(s, 0, true, 0, true); pk(s2, 0, true); is('紙：1回目で合った日に 数えない', [s.pack.st.a[0].r, s2.pack.st.a[0].r], [0, 1]);
is('紙：今日はもう出ない・次の日に もう一度', [0, 1].map(function (d) { return C.packDue(s, day(d)).some(function (q) { return q.i === 0; }); }), [false, true]); is('紙：コインと経験値は 同じ', [s.coin, s.hero.exp], [s2.coin, s2.hero.exp]);
a = Object.keys(s.ms); is('種類のマスターは 0のまま・次の日', [s.ms[a[0]].b, s.ms[a[0]].l.length], [0, 0]);
s = paper(); pk(s, 0, true); pk(s, 1, true); is('1人で2問なら 1回分', s.ms[a[0]].b, 1); O.mark(s, last(s, 1).t, true); is('1問が教えた物なら 1回分にならない', s.ms[a[0]].b, 0); pk(s, 2, true); is('その日は もう上がらず、次の日に', [s.ms[a[0]].b, C.fk.maDue(s, day(1)).length], [0, 1]);
s = paper(); C.owDay(s, day(0)); pk(s, 0, false); is('紙のまちがいは 出し直しに入る', [s.ow.rt, s.pack.st.a[0].w], [['pk|a:0'], 1]); O.mark(s, last(s).t, true); is('教えた物なら まちがいに数えない（今日の分は そのまま）', [s.ow.rt, s.pack.st.a[0].w], [['pk|a:0'], 0]); O.mark(s, last(s).t, false); is('外すと もどる', [s.ow.rt, s.pack.st.a[0].w], [['pk|a:0'], 1]);
s = paper(); pk(s, 0, true, 0); pk(s, 0, true, 1, true); is('前に1人でできた日は 残る', s.pack.st.a[0].r, 1);

// 算数の段
s = kid(1); a = s.hero.now; for (i = 0; i < 5; i++) ma(s, (i + 1) + '+1', true); b = s.hero.now; s2 = kid(1); for (i = 0; i < 5; i++) ma(s2, (i + 1) + '+1', true, 0, i === 4); is('算数の段も 教えた1問では上がらない', [b !== a, s2.hero.now], [true, a]);
is('教えた問題は 次の日の出し直しへ', C.T.nao.due(s2, day(1), 'ma').map(function (x) { return x.k; }), ['5+1']); is('できるようになった物に 入れない', Object.keys(s2.got || {}).length, 0);

// 付けて外すと、もとの記録とぴったり同じ（いろいろな並びで）
var seed = 7, rnd = function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, ng = 0, ng2 = 0; for (var t = 0; t < 120; t++) {
  var ty = t % 3; s = ty === 0 ? small() : ty === 1 ? paper() : kid(1); for (i = 0; i < 12; i++) { var ok = rnd() < 0.7; if (ty === 0) sm(s, ok, 0, false, ['kazu', 'onaji'][Math.floor(rnd() * 2)]); else if (ty === 1) pk(s, Math.floor(rnd() * 6), ok); else ma(s, Math.ceil(rnd() * 5) + '+' + Math.ceil(rnd() * 4), ok); }
  a = learn(s); var l = O.list(s, day(0)), seq = [0, 1, 2, 3].map(function () { return l[Math.floor(rnd() * l.length)].t; }).filter(function (x, j, y) { return y.indexOf(x) === j; }); seq.forEach(function (x) { O.mark(s, x, true); }); seq.reverse().forEach(function (x) { O.mark(s, x, false); }); var z = learn(s); Object.keys(z).forEach(function (u) { if (!(u in a) && z[u] === '{}') delete z[u]; }); if (!same(a, z)) { ng++; if (ng < 3) Object.keys(Object.assign({}, a, z)).forEach(function (u) { if (a[u] !== z[u]) console.log(ty, u, a[u], z[u]); }); }
} is('付けて外すと もとどおり（120通り）', ng, 0);
// 解いている時に付けたのと、後から付けたのは 同じ
for (t = 0; t < 60; t++) { var w = Math.floor(rnd() * 5), oks = [0, 1, 2, 3, 4, 5].map(function () { return rnd() < 0.8; }), run = function (now) { var v = small(); oks.forEach(function (o, j) { sm(v, o, 0, now && j === 1 + w); }); if (!now) O.mark(v, last(v, 4 - w).t, true); return learn(v); }; if (!same(run(true), run(false))) ng2++; } is('その時に付けても 後から付けても 同じ（60通り）', ng2, 0);

// 途中でやめた・もどった問題
s = paper(); O.ask(s, 'a:3'); O.tap(s); C.pend(s, { sub: 'pk', step: 'a', k: 'a:3', sec: 5, right: false }, day(0)); s = JSON.parse(JSON.stringify(s)); C.settle(s); is('教えて途中でやめた問題は まちがいに数えない・一覧に出さない', [s.pack.st.a[3].w, O.list(s, day(0)).length], [0, 0]);
s = paper(); O.ask(s, 'a:3'); O.tap(s); O.ask(s, 'a:3'); is('同じ問題にもどったら 印は残る', O.now(s), true); O.ask(s, 'a:4'); is('次の問題には 付かない', O.now(s), false);
s = small(); for (i = 0; i < 12; i++) sm(s, true); is('控えは12問・一覧は5問', [s.osh.length, O.list(s, day(0)).length], [12, 5]); sm(s, true, 1); is('次の日には 前の日の物を出さない', [s.osh.length, O.list(s, day(1)).length], [1, 1]); console.log('   控えの大きさ', JSON.stringify(s.osh).length, 'バイト（1問）');
s = kid(3); s.pack = { g: 3, st: {} }; O.ask(s, '荷'); C.kanjiDone(s, { g: 'ok', k: '荷', sec: 5 }, day(0)); is('漢字も 後から付けられる', s.hero.kan['荷'].b, 1); O.mark(s, last(s).t, true); is('漢字：0回にもどり 次の日', [s.hero.kan['荷'].b, s.hero.kan['荷'].due - Date.UTC(2027, 0, 1) / 864e5], [0, 1]);

// Astra3 の指摘（2026-12-30）
var o1, st = function (i) { var z = s.pack.st.a[i] || {}; return [z.r, z.w]; };
s = paper(); C.owDay(s, day(0)); pk(s, 0, true); pk(s, 1, true); b = JSON.stringify([s.pack.st.a[0], s.pack.st.a[1]]); O.ask(s, 'a:2'); O.mark(s, last(s).t, true); O.tap(s); C.askLog(s, 'a:2', true, true); C.subDone(s, { sub: 'pk', step: 'a', k: 'a:2', right: true, sec: 9 }, day(0));
is('1 答える途中で前の問題と今の問題に付けても、ほかの紙は そのまま', [st(0), st(1), st(2), s.ms[Object.keys(s.ms)[0]].b], [[1, 0], [0, 0], [0, 0], 0]);
var nt = function (id, k) { O.note({ id: id }, k, k, 3); }; s = paper(); nt('x1', 'a:0'); pk2(s, 0); nt('x1', 'a:0'); pk2(s, 1); nt('x2', 'zz'); pk2(s, 2); nt('x3', 'a:3'); pk2(s, 3); is('2 くわしい記録の鍵は、ちがう問題に まざらない', s.osh.map(function (e) { return e.ids; }), [['x1'], [], [], ['x3']]);
function pk2(s, i) { return C.subDone(s, { sub: 'pk', step: 'a', k: 'a:' + i, right: true, sec: 9 }, day(0)); }
s = kid(1); C.startSub && 0; s.sub = { ri: { at: 0, on: true, last: [], miss: [] } }; o1 = C.subIds('ri')[0]; var ri = function (k, ok, os) { O.ask(s, k); if (os) O.tap(s); return C.subDone(s, { sub: 'ri', step: o1, k: k, right: ok, sec: 5 }, day(0)); }; ri('q1', false, true); ri('q2', false); is('3 はじめての教科に付けた後、まちがえても止まらない', s.sub.ri.miss.length, 1); O.mark(s, last(s).t, true); O.mark(s, last(s).t, false); ri('q3', false); is('3 外した後も', s.sub.ri.miss.length, 2);
s = paper(); C.owDay(s, day(0)); pk(s, 0, false); pk(s, 0, true); b = JSON.stringify(s.ow); O.mark(s, last(s, 1).t, true); O.mark(s, last(s, 1).t, false); is('4 付けて外しても、今日の分は変わらない', JSON.stringify(s.ow), b);
s = small(); s2 = small(); for (i = 0; i < 10; i++) { sm(s, true, 0, i === 4); sm(s2, true); } is('5 扉は 同じに開く', [s.hero.pass === s.hero.won, s.small.last], [s2.hero.pass === s2.hero.won, s2.small.last]);
s = kid(3); s.pack = { g: 3, st: {} }; C.kanjiDone(s, { g: 'ok', k: '荷', sec: 5 }, day(0)); b = s.quiz.days[day(0)].kok; O.mark(s, last(s).t, true); is('6 漢字の 合った数も もどる', [b, s.quiz.days[day(0)].kok], [1, 0]);
s = small(); for (i = 0; i < 5; i++) sm(s, true); s.small.lv.kazu = 5; for (i = 0; i < 2; i++) sm(s, true); O.mark(s, last(s, 4).t, true); is('計画で決めた段は 変えない', s.small.lv.kazu, 5); O.mark(s, last(s).t, true); is('計画の後の問題も、計画の段から数える', [s.small.lv.kazu, s.small.fl.kazu.run], [5, 1]);
// 2回目の指摘
s = kid(1); ma(s, '1+1', true); ma(s, '1+2', true); a = learn(s); b = O.list(s, day(0)).map(function (e) { return e.t; }); b.forEach(function (x) { O.mark(s, x, true); }); b.forEach(function (x) { O.mark(s, x, false); }); is('同じ順に付けて同じ順に外しても もとどおり', same(learn(s), a), true);
s = paper(); pk(s, 0, true); O.mark(s, last(s).t, true); O.ask(s, 'a:1'); C.askLog(s, 'a:1', true, false); C.pend(s, { sub: 'pk', step: 'a', k: 'a:1', right: false }, day(0)); O.mark(s, last(s).t, false); O.tap(s); C.subDone(s, { sub: 'pk', step: 'a', k: 'a:1', right: false, sec: 9 }, day(0)); s2 = paper(); pk(s2, 0, true); is('解き直しの途中で 前の印を外しても、前の正解は残る', [s.pack.st.a[0].r, s.ms[Object.keys(s.ms)[0]].l], [1, s2.ms[Object.keys(s2.ms)[0]].l]);
s = paper(); pk(s, 0, true, 0, true); pk(s, 0, false); O.mark(s, last(s, 1).t, false); is('印で正解→まちがい→外す：正解した日は 0', [s.pack.st.a[0].r, s.pack.st.a[0].w], [0, 1]);
s = paper(); O.ask(s, 'a:0'); O.tap(s); C.kanjiPaper(s, [{ k: '荷', g: 'ok' }], day(0)); C.subDone(s, { sub: 'pk', step: 'a', k: 'a:0', right: true, sec: 9 }, day(0)); is('紙の漢字も、段が上がらない', s.hero.kan['荷'].b, 0);
is('熟語の名前', Oshi.key({ list: [{ k: '荷' }, { k: '物' }] }), '荷物');
s = kid(1); s.nao = { l: {}, q: [], g: 0 }; for (i = 0; i < 40; i++) s.nao.l['ma|x|' + i] = { d: 1e4 + i, i: 0, w: 1 }; a = JSON.stringify(s.nao.l); O.ask(s, '9+9'); O.tap(s); C.quizDone(s, null, 0, { step: s.hero.now, k: '9+9', right: false, sec: 9 }, true, day(0)); b = Object.keys(s.nao.l); is('復習が いっぱいの時も 40問のまま・ほかの日は変わらない', [b.length, b.every(function (k) { return JSON.stringify(s.nao.l[k]) === JSON.stringify(JSON.parse(a)[k]); })], [40, true]);
// 解きながら でたらめに付け外しして、最後に全部外すと、1度も付けなかった子と同じ。残した印が同じなら、付けた順番に関係なく同じ
// 3回目の指摘
var Ki3 = require('../js/kiroku.js'), Q3 = function (k, w, ok, os) { return { t: ++clock, b: 'pk', st: 'a', k: k, q: k, a: '1', w: w, ok: ok, os: os }; };
var z3 = Ki3.sum([Q3('1', ['9'], 0), Q3('1', [], 1, 1), Q3('1', [], 1)], function () { return 'x'; }); is('もどる前のまちがいが、次に1人で解いた問題に まざらない', [z3.n, z3.o, z3.d, z3.x, z3.os.length], [1, 1, 0, 0, 1]); z3 = Ki3.sum([Q3('1', ['9'], 0), Q3('1', [], 1)], function () { return 'x'; }); is('印が無ければ、今までどおり「直して正解」', [z3.n, z3.o, z3.d], [1, 0, 1]);
var wq = { list: [{ k: '荷', g: 'ok' }, { k: '物', g: 'ok' }], sec: 9 }, W3 = function (mk) { var v = kid(3); v.pack = { g: 3, st: {} }; O.ask(v, '荷'); if (mk) O.tap(v); C.kanjiDone(v, { g: 'ok', k: '荷', sec: 5 }, day(0)); O.ask(v, '荷'); if (mk) O.tap(v); C.kanjiDone(v, { g: 'ok', k: '荷', sec: 5 }, day(0)); C.kanjiWordDone(v, JSON.parse(JSON.stringify(wq)), day(0)); if (mk) { O.mark(v, last(v, 1).t, false); O.mark(v, last(v, 2).t, false); } return ['n', 't', 'o'].map(function (k) { return v.hero.kan['荷'][k]; }); };
is('字と熟語が重なっても、出た回数と書けた回数は 同じ', W3(true), W3(false));
s = kid(1); s.nao = { l: {}, q: [], g: 0 }; for (i = 0; i < 39; i++) s.nao.l['ma|x|' + i] = { d: 1e6 + i, i: 0, w: 1 }; ma(s, '1+1', true); ma(s, '1+2', false); O.mark(s, last(s, 1).t, true); is('復習39件から付けても、40件まで', Object.keys(s.nao.l).length, 40); O.mark(s, last(s, 1).t, false); is('外しても 40件', Object.keys(s.nao.l).length, 40);
ng = 0; ng2 = 0; var sh = function (v) { v.hero.kan = v.hero.kan || {}; return learn(v); }, what = {}; for (t = 0; t < 400; t++) {
  var A = [0, 1, 3, 1][t % 4], B = [0, 1, 2].map(function () { return A === 0 ? small() : A === 1 ? paper() : kid(A === 3 ? 3 : 1); }), did = {}, one = function (v, i, n, ok, os) { return A === 0 ? sm(v, ok, 0, os, ['kazu', 'onaji'][n % 2]) : A === 1 ? pk(v, n % 3, ok, 0, os) : A === 2 ? ma(v, (n + 1) + '+1', ok, 0, os) : (O.ask(v, '荷'), C.kanjiDone(v, { g: ok ? 'ok' : 'miss', k: ['荷', '物', '重'][n % 3], sec: 5 }, day(0))); };
  for (i = 0; i < 7; i++) { var N1 = Math.floor(rnd() * 5), K1 = rnd() < 0.7, O1 = A !== 3 && rnd() < 0.3; one(B[0], i, N1, K1, O1); one(B[1], i, N1, K1, false); one(B[2], i, N1, K1, false); if (rnd() < 0.6) { var li = B[0].osh, pi = li[Math.floor(rnd() * li.length)]; O.mark(B[0], pi.t, !pi.os); } }
  var on = B[0].osh.map(function (e) { return !!e.os; }); B[2].osh.forEach(function (e, j) { if (on[j]) O.mark(B[2], e.t, true); }); if (A !== 3 && !same(sh(B[0]), sh(B[2]))) { ng2++; if (ng2 < 4 || A === 0 && what[0] < 2) { var y0 = sh(B[0]), y2 = sh(B[2]); Object.keys(Object.assign({}, y0, y2)).forEach(function (u) { if (y0[u] !== y2[u]) console.log('  o', A, on.join(), u, y0[u], '≠', y2[u]); }); } what[A] = (what[A] || 0) + 1; }
  B[0].osh.slice().sort(function () { return rnd() - 0.5; }).forEach(function (e) { O.mark(B[0], e.t, false); }); var za = sh(B[0]), zb = sh(B[1]); if (A === 3 ? Object.keys(B[1].hero.kan).some(function (k) { var x = B[0].hero.kan[k], y = B[1].hero.kan[k]; return x.b > y.b || (x.t || 0) !== (y.t || 0) || (x.o || 0) !== (y.o || 0) || x.n !== y.n; }) : !same(za, zb)) { ng++; if (ng < 4) { Object.keys(Object.assign({}, za, zb)).forEach(function (u) { if (za[u] !== zb[u]) console.log('   ', A, u, za[u], '≠', zb[u]); }); } }
} is('でたらめに付け外しして、全部外すと もとどおり（400通り。同じ漢字を1日に何度も書いた時は、多く数えないだけ）', ng, 0); is('付けた順番に よらない（400通り）', [ng2, what], [0, {}]);
s = paper(); for (i = 0; i < 3000; i++) (s.pack.st['p' + Math.floor(i / 30)] = s.pack.st['p' + Math.floor(i / 30)] || {})[i % 30] = { r: 1, d: '2026-12-01', n: 2, w: 0 }; for (i = 0; i < 8; i++) pk(s, i, true); is('紙が3000問あっても、控えは小さい', JSON.stringify(s.osh).length < 6000, true); var t0 = process.hrtime.bigint(); for (i = 0; i < 200; i++) O.mark(s, last(s).t, i % 2 === 0); console.log('   付け外し1回', (Number(process.hrtime.bigint() - t0) / 2e8).toFixed(2), 'ミリ秒・控え8問', JSON.stringify(s.osh).length, 'バイト');

// くわしい記録のまとめ（kiroku.js の sum）と、親の画面
var Ki = require('../js/kiroku.js'), q = function (k, w, os) { return { t: ++clock, b: 'pk', st: 'a', k: k, q: k, a: '1', w: w, ok: 1, os: os }; }, z1 = Ki.sum([q('1', []), q('2', [], 1), q('3', ['9'], 1), q('4', ['9']), { b: 'sm', st: 'kazu', x: {}, ok: 1, os: 1 }], function () { return 'x'; });
is('正解率と 見直す問題に入れず、数は分ける', [z1.n, z1.o, z1.d, z1.look.length, z1.sm.length, z1.os.length], [2, 1, 1, 1, 0, 3]);
var Kb = require('../js/kabe.js'), dd = {}; dd[day(0)] = [q('a:1', ['9'])]; dd[day(1)] = [q('a:1', [], 1)]; is('花は 教えた正解では 咲かない', Kb.make(dd, day(1)).bloom.length, 0); dd[day(1)] = [q('a:1', [])]; is('1人でできたら 咲く', Kb.make(dd, day(1)).bloom.length, 1);
// 親のリモコンから（board・far）
s = small(); O.ask(s, 'q0', 'かず<b>'); a = s.osn.t; b = O.board(s, day(0)); is('いまの問題が見える', [b.length, b[0][0] === a, b[0][1], b[0][3]], [1, true, 'かず b', 4]);
var A1 = {}; A1[a] = 1000; is('答える前に付く', [O.far(s, A1), O.now(s), O.far(s, A1)], [1, true, 0]); s = small(); O.ask(s, 'zz', 'x'); a = s.osn.t; C.smallDone(s, 'kazu', { small: 'kazu', lv: 1, k: 'zz', right: true, sec: 3 }, day(0)); is('答えた後も、同じ番号', [last(s).t === a, s.osn === undefined], [true, true]);
A1 = {}; A1[a] = 1000; is('答え終わった後に届いても付く', [O.far(s, A1), last(s).on], [1, true]); O.mark(s, a, false); is('iPadで外した後、同じ合図では付かない', [O.far(s, A1), last(s).on], [0, false]); A1[a] = 2000; O.far(s, A1); A1[a] = -3000; is('付けて外せる', [O.far(s, A1), last(s).on], [1, false]); is('無い番号は何もしない', O.far(s, { 1700000000000: 5 }), 0);
s = paper(); C.owDay(s, day(0)); O.ask(s, 'a:0', 'ひみつの文'); is('いまの問題の言葉は、保存に残らない', JSON.stringify(s).indexOf('ひみつの文') < 0 && O.board(s, day(0))[0][1] === 'ひみつの文', true); for (i = 0; i < 6; i++) pk(s, i, true);
var old = s.osh[0].t; is('一覧は5問', [O.board(s, day(0)).length, s.osh.length], [5, 6]); A1 = {}; A1[old] = 9000; O.far(s, A1); l = O.board(s, day(0)); is('届く前に1問進んでも、付いた物は一覧に残る', [l.length, l[5][0] === old, l[5][3] & 1, l[5][5]], [6, true, 1, 6]); A1[old] = -9500; is('外せる', [O.far(s, A1), s.osh[0].os], [1, undefined]);
// 印が遅れて届き（0〜6問）、さらに進んでから（0〜24問）外しても、はじめから印が無かった時と同じになる。印のままの時は、答えた時に付けたのと同じ
var lost = 0, cases = 0, play = function (n, ok, mark0) { var v = small(); for (var j = 0; j < n; j++) sm(v, ok(j), 0, mark0 === j); return v; };
[function () { return true; }, function (j) { return j % 5 !== 4; }, function (j) { return j % 3 !== 1; }].forEach(function (ok) { [7, 9].forEach(function (at) { for (var late = 0; late <= 6; late++) [0, 1, 4, 8, 24].forEach(function (more) {
  cases++; var v = play(at + 5, ok), e0 = v.osh[v.osh.length - 5].t, n = at + 5, m = {}, go = function (c) { while (c--) { sm(v, ok(n)); n++; } }, seen = function () { return O.board(v, day(0)).some(function (x) { return x[0] === e0; }); };
  go(late); m[e0] = 1000; var a = O.far(v, m), s1 = seen(); go(more); var s2 = seen(), on = same(learn(v), learn(play(n, ok, at))); m[e0] = -2000; var b = O.far(v, m), off = same(learn(v), learn(play(n, ok))); if (a !== 1 || b !== 1 || !s1 || !s2 || !on || !off || !seen()) { lost++; if (lost < 4) console.log(at, late, more, [a, b, s1, s2, on, off]); }
}); }); }); is('遅れて付いた印も、いつでも外せて、計算も合う（' + cases + '通り）', lost, 0); s = small(); for (i = 0; i < 40; i++) { sm(s, true); if (i === 0) O.mark(s, last(s).t, true); } var T0 = process.hrtime.bigint(); O.mark(s, last(s, 4).t, true); console.log('   控え', s.osh.length, '問', JSON.stringify(s.osh).length, 'バイト', Number(process.hrtime.bigint() - T0) / 1e6, 'ミリ秒'); is('控えは40問まで', s.osh.length, 40); sm(s, true); is('印の問題が40問より前になったら、12問にもどる', s.osh.length > 12, true); s = small(); for (i = 0; i < 30; i++) sm(s, true); is('印が無ければ12問', s.osh.length, 12);

// 「教わりながら」の単元：解き終わると自動で印が付き、押した時と同じ結果になる。画面のボタンは光らない
P.push({ id: 'k', t: '', g: 3, d: '2026-12-01', q: [['43 × 26 は？', '1118', []], ['32 × 38 は？', '1216', []], ['214 × 3 は？', '642', []], ['12 ＋ 3 は？', '15', []]] });
function kk(v, i, ok, d, os, x) { O.ask(v, 'k:' + i, P[1].q[i][0]); if (os) O.tap(v); var lit = O.now(v); C.askLog(v, 'k:' + i, true, ok); O.note({ id: 'p4|x|' + clock }, 'k:' + i, P[1].q[i][0]); C.subDone(v, Object.assign({ sub: 'pk', step: 'k', k: 'k:' + i, right: ok, sec: 20 }, x), day(d || 0)); return lit; }
var U3 = { u: { m22: 1 }, l: [{ id: 'aaaaaa' }] }, us = function (v) { return U3; }, marks = []; O.on = function (e, on) { marks.push([e.ids.length, on, e.au || 0]); };
function p3() { var v = kid(3); v.pack = { g: 3, st: {} }; v.think = 'norm'; return v; } function lean(v) { var w = JSON.parse(JSON.stringify(v)); ['osh', 'osu', 'osx', 'osd', 'osr'].forEach(function (k) { delete w[k]; }); return JSON.stringify(w); }
var pair = function (seq) { clock = 1e12; O.us = null; var a = p3(); seq.forEach(function (q) { kk(a, q[0], q[1], q[2], q[0] < 2, q[3]); }); clock = 1e12; O.us = us; var b = p3(), lit = false; seq.forEach(function (q) { lit = kk(b, q[0], q[1], q[2], false, q[3]) || lit; }); O.us = null; return [a, b, lit]; };
var pr = pair([[0, true, 0], [2, true, 0], [1, false, 0], [3, true, 0], [0, true, 1], [1, true, 1], [2, false, 1], [1, true, 2]]);
is('自動の印は、押した時と同じ記録になる', lean(pr[0]) === lean(pr[1]), true); is('子どもの画面のボタンは光らない', pr[2], false); is('2けた×2けたの段は 上がらない', pr[1].ms.m22.b, 0);
marks = []; O.us = us; s = p3(); kk(s, 0, true); kk(s, 2, true); is('印は その単元だけ', [s.osh.map(function (x) { return [x.os || 0, x.au || 0]; }), marks], [[[1, 1], [0, 0]], [[1, true, 1]]]); O.mark(s, s.osh[0].t, false); is('手で外せる', [s.osh[0].os, s.osh[0].au, s.quiz.days[day(0)].os], [undefined, undefined, undefined]);
O.ask(s, 'k:1', 'x'); O.tap(s); kk(s, 1, true); is('自分で押した印は 自動の印と分ける', [s.osh[2].os, s.osh[2].au], [1, undefined]);
kk(s, 0, true, 0, false, { like: '56 × 34 は？' }); is('数を変えた類題も', s.osh[3].au, 1); U3 = { u: {}, l: [{ id: 'bbbbbb' }] }; kk(s, 1, true); is('単元を外すと、もう付かない', [s.osu, s.osh[4].os], [undefined, undefined]);
U3 = { u: { 'ma:7': 1 }, l: [{ id: 'cccccc' }] }; s = kid(2); O.ask(s, '2x3', '2 × 3 は？'); C.quizDone(s, null, 0, { step: 7, k: '2x3', right: true, sec: 5 }, true, day(0)); O.ask(s, '8+3', ''); C.quizDone(s, null, 0, { step: 8, k: '8+3', right: true, sec: 5 }, true, day(0)); is('算数の段でも選べる', s.osh.map(function (x) { return x.au || 0; }), [1, 0]);
U3 = { u: { m22: 1 }, l: [{ id: 'd1' }] }; s = p3(); kk(s, 0, false, 0, false, { quit: true }); is('途中でやめた問題には 付けない', [s.osh[0].os, s.osh[0].au], [undefined, undefined]); kk(s, 0, true); is('続きを解き終わったら 付く', s.osh[1].au, 1);
C.pend(s, { sub: 'pk', step: 'k', k: 'k:2', like: '56 × 34 は？' }, day(0)); is('書きとめに 類題の式を残す', s.pend.like, '56 × 34 は？'); delete s.pend;
O.note({ id: 'p4|x|9' }, 'k:2', '56 × 34 は？'); O.ask(s, 'k:2'); O.note({ id: 'p4|x|9' }, 'k:2', '56 × 34 は？'); C.subDone(s, { sub: 'pk', step: 'k', k: 'k:2', right: true, sec: 9 }, day(0)); is('出ていた式で見分ける', s.osh[2].au, 1);
marks = []; var far = {}; far[s.osh[1].t] = 5000; O.far(s, far); is('自動の印の後に 親が押すと、人の印になる', [s.osh[1].os, s.osh[1].au, marks[0][2], s.quiz.days[day(0)].os], [1, undefined, 0, 2]);
U3 = { u: {}, l: [{ id: 'e0' }] }; s = p3(); kk(s, 0, true); kk(s, 1, true); var ky = s.osh[0].ids[0], sB = JSON.parse(JSON.stringify(s)); O.mark(sB, sB.osh[0].t, true); U3 = { u: {}, l: [{ id: 'e0' }, { id: 'e1', keys: [ky], on: 1 }, { id: 'e2', keys: [], on: 0 }] }; is('後から届いた印は、控えも 押した時と同じに', [O.sync(s), O.sync(s), lean(s) === lean(sB), O.mark(s, s.osh[0].t, true), s.quiz.days[day(0)].os], [true, false, true, false, 1]);
U3.l.push({ id: 'e3', keys: [ky], on: 0 }); O.sync(s); is('後から外す', [s.osh[0].os, s.quiz.days[day(0)].os], [undefined, undefined]); O.us = function () { throw new Error('x'); }; var ce = console.error; console.error = function () {}; is('設定が読めなくても止まらない', O.sync(s), false); console.error = ce; O.us = null;
O.ask(s, 'k:0', ''); O.help(s); is('たすけを出した事を覚える', s.osn.tk, 1);
var Ki = require('../js/kiroku.js'), kt = C.fk.kata, tq = 0, te = function (o) { return Object.assign({ t: ++tq, b: 'pk', st: 'k', q: '43 × 26 は？', w: [], ok: 1, os: 1, au: 1 }, o); }, tt = function (D) { return Ki.teach(D, { m22: 1 }, kt)[0]; };
is('1日だけ続いても まだ', tt({ a: [te(), te(), te(), te(), te(), te()] }), { k: 'm22', n: 6, run: 6, may: false, day: '' }); is('日をまたいで5問続いたら', tt({ a: [te(), te(), te()], b: [te(), te(), te()] }), { k: 'm22', n: 6, run: 6, may: true, day: 'b' });
[{ w: ['1'] }, { h: 1 }, { tk: 1 }, { au: undefined }, { ok: 0 }].forEach(function (o) { is('切れる ' + JSON.stringify(o), tt({ a: [te(), te(), te()], b: [te(), te(o), te(), te()] }).may, false); }); is('式のちがう類題は 続きにしない', tt({ a: [te(), te(), te({ k: 'z', ok: 0, w: ['1'] })], b: [te({ k: 'z', q: '44 × 26 は？' }), te(), te(), te(), te()] }).run, 5); is('まちがえて もどった問題の続きは 数えない', tt({ a: [te(), te(), te({ k: 'z', ok: 0, w: ['1'] })], b: [te({ k: 'z' }), te(), te(), te(), te()] }), { k: 'm22', n: 8, run: 4, may: false, day: '' }); is('ほかの種類は見ない', tt({ a: [te(), te(), te(), te({ q: '7 × 8 は？', w: ['1'] })], b: [te(), te()] }).run, 5);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
