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
process.exit(bad ? 1 : 0);
