// node asobu/test/kantan.js … 難しくてやめたくならないようにする決まり（rules.json の rest.write・learn.stay、core.js の trace・askStep）
var k, KN = 'kn', A = require('assert'), fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), G = require('../js/engine.js'), C = require('../js/core.js').make(R, G, J('data/town.json'), require('../js/kyouka.js')), i, s, g, D = '2027-01-01', D2 = '2027-01-02';
C.Quiz = require('../js/quiz.js');
function ans(k, ok, day) { return C.quizDone(s, null, 0, { step: k, k: 'q' + (++i), right: ok, sec: 5 }, true, day || D); }
i = 0;
// なぞり書き：2回続けて「ちがう」で出る。なぞれたら次は自分で。また外れたらなぞりへ
s = C.newSave(1); function W(g) { return { g: g }; } A(!C.trace(s, KN)); C.wrote(s, KN, W('miss'), false); A(!C.trace(s, KN)); C.wrote(s, KN, W('miss'), false); A(C.trace(s, KN)); C.wrote(s, KN, W('miss'), true); A(C.trace(s, KN)); A.strictEqual(s.wm.kn, 3); C.wrote(s, KN, W('ok'), true); A(!C.trace(s, KN)); C.wrote(s, KN, W('miss'), false); A(C.trace(s, KN)); C.wrote(s, KN, W('ok'), true); C.wrote(s, KN, W('ok'), false); C.wrote(s, KN, W('miss'), false); A(!C.trace(s, KN));
// 今までの記録で、書けた割合が半分より低い子は、はじめから なぞり
s = C.newSave(1); s.hero.kana = { 'く': { t: 5, o: 0, n: 5, b: 0, due: 0 }, 'も': { t: 3, o: 1, n: 3, b: 0, due: 0 } }; A(C.trace(s, 'kn')); A(!C.trace(s, 'kj')); s = C.newSave(1); s.wm = 2; s.kanR = [0, 0, 1, 0, 0, 0]; A(C.trace(s, 'kj')); A(!C.trace(s, 'kn'));
// なぞって書けた字は「覚えた」に数えない（trace）
s = C.newSave(1); C.kanaDone(s, { g: 'ok', sec: 3, list: [{ k: 'く', g: 'ok', order: true }] }, D); var kb = JSON.stringify([s.hero.kana['く'].b, s.hero.kana['く'].o, s.hero.kana['く'].t]); C.kanaDone(s, { g: 'ok', sec: 3, list: [{ k: 'く', g: 'ok', order: true, peek: true, trace: true }, { k: 'も', g: 'ok', order: true, peek: true, trace: true }] }, D2); A.strictEqual(JSON.stringify([s.hero.kana['く'].b, s.hero.kana['く'].o, s.hero.kana['く'].t]), kb); A(!s.hero.kana['も']);
C.kanjiDone(s, { k: '山', g: 'ok', trace: true, peek: true, sec: 3 }, D); A(!(s.hero.kan || {})['山']); A(!(s.kanR || []).length);
// 手書きは1つの戦いに1回まで
var n; s = C.newSave(1); s.friend = 'p1'; s.friends = ['p1']; for (var b = 0; b < 30; b++) { var B = C.startBattle(s, 0, 'e01', true), w = 0; for (var t = 0; t < 6; t++) if (!C.restQ(s, B, 'grd')) w++; A(w <= 1, '手書き ' + w); }
// 2問続けて外れたら1つ下の段へ。5問続けて合ったら1つ上へ。上がった直後は、できている段を2問はさむ。その後すぐ外れたら、もとの段へ
s = C.newSave(1); g = s.hero; C.T.setGrade(g, 2, 3); var top = C.T.top(g), road = R.learn.grades[1].concat(R.learn.grades[2]), low; function many(k, ok, c) { while (c--) ans(k, ok); }
ans(top, false); A.strictEqual(g.now, top); ans(top, false); low = g.now; A(road.indexOf(low) < road.indexOf(top)); many(low, true, 4); A.strictEqual(g.now, low); ans(low, true); A(road.indexOf(g.now) > road.indexOf(low));
for (n = 0; n < 2; n++) { A.strictEqual(C.askStep(s, null, D), low); ans(low, true); } var hi = g.now; ans(hi, false); A.strictEqual(g.now, low, 'すぐ外れたら もとの段');
// いまの段で5問続いたら、いまの段そのものが1つ進む。すぐ外れたら、もどる
s = C.newSave(1); g = s.hero; C.T.setGrade(g, 2, 3); top = C.T.top(g); many(top, true, 5); var t2 = C.T.top(g); A.strictEqual(road.indexOf(t2), road.indexOf(top) + 1); many(top, true, 2); A.strictEqual(g.now, t2); ans(t2, false); A.strictEqual(C.T.top(g), top); A.strictEqual(g.now, top); many(top, true, 5); many(top, true, 2); many(t2, true, 2); ans(t2, false); A.strictEqual(g.now, t2, '2問合った後は、1回外れても そのまま');
// 途中で1問外れたら、続いた数は0から。読めないほど早い正解は、続いた数に入れない
s = C.newSave(1); g = s.hero; C.T.setGrade(g, 2, 3); top = C.T.top(g); many(top, true, 4); ans(top, false); many(top, true, 4); A.strictEqual(C.T.top(g), top); s = C.newSave(1); g = s.hero; C.T.setGrade(g, 2, 3); for (n = 0; n < 8; n++) C.quizDone(s, null, 0, { step: top, k: 'e' + n, right: true, early: true, sec: 1 }, true, D); A.strictEqual(C.T.top(g), top);
// 「やさしくする」を押した段は、その日は出ない。次の日は出る
s = C.newSave(2); g = s.hero; C.T.setGrade(g, 2, 2); top = C.T.top(g); (g.skip = g.skip || {})[top] = D; for (n = 0; n < 60; n++) A.notStrictEqual(C.askStep(s, null, D), top); k = 0; for (n = 0; n < 60; n++) if (C.askStep(s, null, D2) === top) k++; A(k > 20);
// 開いてすぐの問題は、いまの段より前（ボスの問題は変えない）
s = C.newSave(4); g = s.hero; C.T.setGrade(g, 2, 3); A.notStrictEqual(C.askStep(s, null, D, true), C.T.top(g)); g.st[5] = { n: 10, last: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], first: [], other: 3, days: [D] }; A.strictEqual(C.askStep(s, null, D, true), 5);
// 下がった先でも「やさしくする」を押した段は、その日は出ない
s = C.newSave(6); g = s.hero; C.T.setGrade(g, 2, 3); top = C.T.top(g); ans(top, false); ans(top, false); low = g.now; (g.skip = g.skip || {})[top] = D; (g.skip = g.skip || {})[low] = D; for (n = 0; n < 60; n++) { var q1 = C.askStep(s, null, D, n % 2 === 0); A(q1 !== top && q1 !== low, '押した段 ' + q1); }
console.log('kantan: OK');
