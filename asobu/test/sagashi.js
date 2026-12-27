// node asobu/test/sagashi.js … 宿題の合間の苦手さがし（js/sagashi.js）の決まりと、模型の子で苦手を見つけられるか
var A = require('assert'), fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), K = require('../js/kyouka.js'), C = require('../js/core.js').make(R, require('../js/engine.js'), J('data/town.json'), K), V = R.learn.sagashi, T = C.T; C.Quiz = require('../js/quiz.js');
function day(n) { return new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10); }
var seed = 7, rnd = function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, fit = function (x) { return K.plain(x.q).length <= 26 && x.c.every(function (c) { return K.plain(c).length <= 9; }); };
function kid() { var s = C.newSave(3); T.setGrade(s.hero, 2, 6); C.initSub(s, 2); return s; }
// 1つ目は宿題3問の後、2つ目からは5問ごと、1日3問まで。最後の問題の後には出さない
var s = kid(), at = []; for (var i = 1; i <= 40; i++) if (C.sg.turn(s, day(0), true, 40 - i)) { at.push(i); C.sg.give(s, day(0)); } A.deepStrictEqual(at, [3, 8, 13]); A(C.sg.turn(s, day(1), true, 5) === false); s = kid(); for (i = 0; i < 9; i++) A(!C.sg.turn(s, day(0), true, 0));
// 外れた直後は出さない。2問続けて外れた日は、もう出さない。次の日は出る。はさんだ問題が2回外れた日も終わり
s = kid(); C.sg.turn(s, day(0), true, 9); C.sg.turn(s, day(0), true, 9); A(!C.sg.turn(s, day(0), false, 9)); A(C.sg.turn(s, day(0), true, 9)); C.sg.turn(s, day(0), false, 9); C.sg.turn(s, day(0), false, 9); for (i = 0; i < 20; i++) A(!C.sg.turn(s, day(0), true, 9)); for (i = 0; i < 3; i++) at = C.sg.turn(s, day(1), true, 9); A(at);
s = kid(); C.sg.done(s, 'ma', '5', false, day(0)); C.sg.done(s, 'ma', '6', false, day(0)); for (i = 0; i < 20; i++) A(!C.sg.turn(s, day(0), true, 9));
// 1問・1日では決めない。4問・2日で外れが3つなら苦手。早すぎるまちがいは数えない。続けて合えば消える
var dn = function (ok, d, skip) { C.sg.done(s, 'ma', '5', ok, day(d), skip); }, st5 = function () { return C.sg.state(s, 'ma|5'); };
s = kid(); [0, 0, 0, 0].forEach(function () { dn(false, 0); }); A.strictEqual(st5(), 'yet'); s = kid(); dn(false, 0); dn(true, 1); dn(false, 2); A.strictEqual(st5(), 'yet'); dn(false, 2, true); A.strictEqual(st5(), 'yet'); dn(false, 2); A.strictEqual(st5(), 'weak'); A.deepStrictEqual(s.hero.wk, { 5: day(2) });
// 分かった次の日から、おさらいで多く出る
s.hero.now = T.top(s.hero); var cnt = function (d) { var n = 0; for (var i = 0; i < 2000; i++) if (T.pick(s.hero, rnd, d) === 5) n++; return n; }, c0 = cnt(day(2)), c1 = cnt(day(3)); if (T.past(s.hero).indexOf(5) >= 0) A(c1 > c0 * 2, c0 + '→' + c1); console.log('苦手な段が出る回数（2000問中） その日', c0, '次の日', c1);
[3, 4, 5].forEach(function (d) { C.sg.done(s, 'ma', '5', true, day(d)); }); A.strictEqual(C.sg.state(s, 'ma|5'), 'ok'); A.deepStrictEqual(s.hero.wk, {});
// いまの段より先は出さない。はさんだ問題では、段が上がりも下がりもしない。やめても同じ
s = kid(); for (i = 0; i < 200; i++) { var y = C.sg.make(s, day(i), rnd, fit); if (!y) break; if (y.b === 'ma') A(T.within(s.hero, +y.id) && +y.id !== T.top(s.hero), y.id); else A(C.subIds(y.b).indexOf(y.id) <= s.sub[y.b].at); }
s = kid(); var now = T.top(s.hero); s.hero.now = now; for (i = 0; i < 6; i++) { C.pend(s, { probe: 1, step: 5, k: 'z' + i, sec: 3, right: false }, day(0)); C.settle(s); } A.strictEqual(s.hero.now, now); A.strictEqual(s.hero.miss.length, 0); A(!Object.keys(s.nao && s.nao.l || {}).length); A(s.sg.l['ma|5'].length > 0);   // 「前にまちがえた問題」と出し直しには入れない。途中でやめても、まちがいとして残る
// 前の形の記録（s.sg が無い）でも動く。保存できる形か
A.deepStrictEqual(C.sg.list({}), { weak: [], ok: 0, yet: 0, n: 0 }); JSON.parse(JSON.stringify(s));
// 模型の子：前の段のうち2つと、国語の1つだけ苦手（3割）。ほかは8割。毎日 宿題10問（9割）・戦い15問。30日で、見つけた数・まちがえて苦手とした数
var hit = 0, all = 0, fp = 0, q = 0, days = 30, W = 40; for (var w = 0; w < W; w++) {
  s = kid(); var past = T.past(s.hero), bad = {}; bad['ma|' + past[Math.floor(rnd() * past.length)]] = 1; bad['kk|' + C.subIds('kk')[Math.floor(rnd() * Math.max(1, s.sub.kk.at))]] = 1; var can = function (k) { return rnd() < (bad[k] ? 0.3 : 0.8); }, ever = {};
  for (var d = 0; d < days; d++) { for (i = 1; i <= 10; i++) if (C.sg.turn(s, day(d), rnd() < 0.9, 10 - i)) { y = C.sg.make(s, day(d), rnd, fit); if (!y) continue; q++; C.sg.give(s, day(d), y.b + '|' + y.id); var ok = can(y.b + '|' + y.id), r = { sub: y.b === 'ma' ? undefined : y.b, probe: 1, step: y.b === 'ma' ? +y.id : y.id, k: y.x.k, right: ok, sec: 5 }; if (r.sub) C.subDone(s, r, day(d)); else C.quizDone(s, null, 0, r, true, day(d)); C.sg.done(s, y.b, y.id, ok, day(d)); }
    for (i = 0; i < 15; i++) { var st = C.askStep(s, null, day(d)), m = C.maMake(s, st, rnd, day(d)); C.quizDone(s, null, 0, { step: m.step, k: m.x.k, right: can('ma|' + m.step), sec: 5 }, true, day(d)); } C.sg.list(s).weak.forEach(function (x) { ever[x.b + '|' + x.id] = 1; }); }
  Object.keys(bad).forEach(function (k) { all++; if (ever[k]) hit++; }); Object.keys(ever).forEach(function (k) { if (!bad[k]) fp++; });
}
console.log('模型の子' + W + '人・' + days + '日：苦手' + all + 'のうち見つけた', hit, ' まちがえて苦手とした（1人あたり）', (fp / W).toFixed(2), ' はさんだ数（1日）', (q / W / days).toFixed(2)); A(hit / all > 0.6); A(fp / W < 0.6);
console.log('sagashi: OK');
