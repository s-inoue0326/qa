// 重い問題の次は軽い1問（js/karuku.js の omosa・omoi・karui）の点検：node asobu/test/karumi.js
var fs = require('fs'), J = function (n) { return JSON.parse(fs.readFileSync(__dirname + '/../data/' + n + '.json', 'utf8')); }, K = require('../js/karuku.js'), P = require('../js/pack.js'), G = require('../js/engine.js'), C = require('../js/core.js').make(J('rules'), G, J('town'), require('../js/kyouka.js')), R = J('rules').karumi, bad = 0, D = '2026-12-30';
function ok(n, v) { if (!v) bad++; console.log((v ? 'ok ' : 'NG ') + n); }
var w = K.omosa;
ok('くり上がりが多いほど重い', w('412 × 2 は？', '824') < w('237 × 2 は？', '474') && w('237 × 2 は？', '474') < w('497 × 7 は？', '3479')); ok('0のけたは軽い', w('300 × 3 は？', '900') < w('313 × 3 は？', '939'));
ok('読み・漢字は1、文章題と2けたをかける物は決めない', w('「船《》に のる」の「船《》」の よみは？', 'ふね') === 1 && w('1こ 815円の メロンを 3こ 買いました。だい金は？', '2445円') === null && w('23 × 14 は？', '322') === null);
ok('筆算の言い方・ひき算・わり算', w('227 × 4 をひっ算ですると、答えは？', '908') === w('227 × 4 は？', '908') && w('52 − 7 は？', '45') > w('58 − 7 は？', '51') && w('56 ÷ 8 は？', '7') === 2 && w('1000 − 1 は？', '999') > 0);
function q(a, b) { var v = a * b; return [a + ' × ' + b + ' は？', String(v), String(v + 10), String(v - 10), 'ひっ算']; }
function mk(g) { P.set({ v: 1, packs: [{ id: 'p261230a', d: D, g: g, t: 'かけ算', q: [q(497, 7), q(736, 6), q(885, 4), q(412, 2), q(768, 4), q(231, 3)] }] }); C.packs = P.all; var s = C.newSave(1); C.initSub(s, g); s.pack = { g: g, st: {} }; return s; }
function now(s) { return C.karui(s, C.owNow(s, D), D).map(function (z) { return z.i; }); } function ans(s, i, sec, right, quit) { C.subDone(s, { sub: 'pk', step: 'p261230a', k: 'p261230a:' + i, right: right !== false, quit: quit, sec: sec }, D); }
var s = mk(3), a = now(s); ok('はじめは、いつもの順', a.join() === '0,1,2,3,4,5'); ans(s, 0, 89); ok('89秒なら変えない', now(s).join() === '1,2,3,4,5');
ans(s, 1, 90); ok('90秒かかったら、次は軽い物。数は同じ', now(s).join() === '3,2,4,5' && C.owNow(s, D).length === 4 && C.owDay(s, D).N === 6); s = JSON.parse(JSON.stringify(s)); ok('読み込み直しても続く', now(s)[0] === 3);
ans(s, 3, 10); ok('1問で、いつもの順にもどる', now(s).join() === '2,4,5' && !s.omo); ans(s, 2, 120, false); ok('まちがえた時も、軽い物が先。同じ問題は続けて出ない', now(s)[0] === 5 && now(s).indexOf(2) > 0); ans(s, 5, 100); ok('軽い物が残っていなければ、いつもの順', now(s).join() === C.owNow(s, D).map(function (z) { return z.i; }).join());
s = mk(3); ans(s, 0, 100); s.ow.at = 'pk|p261230a:3'; ok('後回しにした問題は動かさない', now(s)[0] === 5 && now(s).slice(-1)[0] === 3); s = mk(3); ans(s, 0, 100, false, true); ok('とちゅうで やめた物では変えない', !s.omo);
s = mk(3); ans(s, 0, 100); ok('次の日には残らない', K.karui(s, C.owNow(s, D), '2026-12-31', R, function () { return null; }) && C.karui(s, C.owNow(s, D), '2026-12-31')[0].i === 1);
s = mk(2); ans(s, 0, 100); ok('小3のほかは変えない', !s.omo && now(s)[0] === 1);
s = mk(3); for (var n = 0, seen = {}; C.owNow(s, D).length && n < 50; n++) { var z = now(s)[0]; seen[z] = (seen[z] || 0) + 1; ans(s, z, 100); } ok('ずっと重くても、全部1回ずつで終わる', n === 6 && Object.keys(seen).length === 6);
s = mk(3); [3, 5, 0, 1, 2, 4].forEach(function (i) { ans(s, i, i === 4 ? 100 : 10); }); var m = C.karui(s, C.kamiMore(s, D, function () { return 0.5; }), D); ok('宿題の後の問題でも、軽い物が先', m[0].i === 3 || m[0].i === 5);
// 今日の紙が4問だけの日（2026-12-31、同じ4問が 11〜12回ずつ出た）：前の日の紙が混ざり、同じ問題ばかりにならない。前の日の紙が無ければ、今日の分だけ
function hi(old) {
  P.set({ v: 1, packs: (old ? [{ id: 'p261229a', d: '2026-12-29', g: 2, t: '前', q: [q(2, 3), q(2, 4), q(2, 5), q(2, 6), q(2, 7), q(2, 8), q(2, 9), q(3, 3), q(3, 4), q(3, 5), q(3, 6), q(3, 7)] }] : []).concat({ id: 'p261230b', d: D, g: 2, t: '今日', q: [q(5, 2), q(5, 3), q(5, 4), q(5, 5)] }) }); C.packs = P.all; var s = C.newSave(1), n = {}, same = 0, two = true, last = '', kyou = [], z, k, i; C.initSub(s, 2); s.pack = { g: 2, st: {} };
  if (old) for (i = 0; i < 12; i++) C.subDone(s, { sub: 'pk', step: 'p261229a', k: 'p261229a:' + i, right: true, sec: 9 }, '2026-12-29');
  C.owNow(s, D);
  for (i = 0; i < 4; i++) C.subDone(s, { sub: 'pk', step: 'p261230b', k: 'p261230b:' + i, right: true, sec: 9 }, D);
  for (i = 0; i < 40; i++) { z = C.kamiMore(s, D, Math.random)[0]; k = z.p.id + ':' + z.i; if (k === last) same++; last = k; n[k] = (n[k] || 0) + 1; if (old && i < 28 && n[k] + (z.p.id === 'p261230b' ? 1 : 0) > 2) two = false; if (i < 8) kyou.push(z.p.id); C.subDone(s, { sub: 'pk', step: z.p.id, k: k, right: true, sec: 9 }, D); }
  return { max: Math.max.apply(null, Object.keys(n).map(function (k) { return n[k]; })), same: same, kyou: kyou.filter(function (v) { return v === 'p261230b'; }).length >= 4, two: two, su: Object.keys(n).length };
}
var h = hi(true), h0 = hi(false); console.log(JSON.stringify([h, h0])); ok('今日の4問の後は、前の日の紙も混ざる（40問で、どの問題も5回まで）', h.max <= 5 && h.su === 16); ok('はじめの4問は、今日の紙', h.kyou); ok('同じ問題は、1日2回まで（出せる物がある間）', h.two); ok('続けて同じ問題は出ない', !h.same && !h0.same); ok('前の日の紙が無い日も、止まらない', h0.su === 4);
// 紙が少ない日（2027-01-02）：2回に届いていない物が、直前の1問だけにならない。今日 n 問・前の日 m 問・今日のまちがい w 問の、どの組み合わせでも
var tu = 0, su = 0;
for (var a1 = 2; a1 < 6; a1++) for (var b1 = 0; b1 < 5; b1++) for (var w1 = 0; w1 < 3; w1++) for (var t1 = 0; t1 < 25; t1++) (function () {
  P.set({ v: 1, packs: (b1 ? [{ id: 'p261229a', d: '2026-12-29', g: 2, t: '前', q: Array.from({ length: b1 }, function (_, i) { return q(3, i + 2); }) }] : []).concat({ id: 'p261230b', d: D, g: 2, t: '今日', q: Array.from({ length: a1 }, function (_, i) { return q(5, i + 2); }) }) }); C.packs = P.all; var s = C.newSave(1), c = {}, last = '', i, k, z; C.initSub(s, 2); s.pack = { g: 2, st: {} };
  function an(k, r, d) { if (d === D) { c[k] = (c[k] || 0) + 1; if (k === last) tu++; last = k; } C.subDone(s, { sub: 'pk', step: k.split(':')[0], k: k, right: r, sec: 9 }, d); }
  for (i = 0; i < b1; i++) an('p261229a:' + i, true, '2026-12-29'); C.owNow(s, D); for (i = 0; i < a1; i++) an('p261230b:' + i, i >= w1, D);
  for (i = 0; i < 14; i++) { z = C.kamiMore(s, D, Math.random)[0]; k = z.p.id + ':' + z.i; if (c[k] >= 2 && C.kamiMore(s, D, Math.random).some(function (y) { return !(c[y.p.id + ':' + y.i] >= 2); })) su++; an(k, true, D); }
})();
ok('紙が少ない日も、同じ問題が続けて出ない・2回に届いていない物が先', !tu && !su);
process.exit(bad ? 1 : 0);
