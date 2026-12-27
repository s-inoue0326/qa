// node asobu/test/kantan.js … 難しくてやめたくならないようにする決まり（rules.json の rest.write・learn.stay、core.js の trace・tooHard・askStep）
var A = require('assert'), fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); };
var R = J('data/rules.json'), G = require('../js/engine.js'), C = require('../js/core.js').make(R, G, J('data/town.json'), require('../js/kyouka.js')), i, s, g, D = '2027-01-01', D2 = '2027-01-02';
C.Quiz = require('../js/quiz.js');
function ans(k, ok, day) { return C.quizDone(s, null, 0, { step: k, k: 'q' + (++i), right: ok, sec: 5 }, true, day || D); }
i = 0;
// なぞり書き：2回続けて「ちがう」で出る。なぞれたら次は自分で。また外れたらなぞりへ
s = C.newSave(1); A(!C.trace(s)); C.wrote(s, 'miss', false); A(!C.trace(s)); C.wrote(s, 'miss', false); A(C.trace(s)); C.wrote(s, 'miss', true); A(C.trace(s)); C.wrote(s, 'ok', true); A(!C.trace(s)); C.wrote(s, 'miss', false); A(C.trace(s)); C.wrote(s, 'ok', true); C.wrote(s, 'ok', false); C.wrote(s, 'miss', false); A(!C.trace(s));
// 今までの記録で、書けた割合が半分より低い子は、はじめから なぞり
s = C.newSave(1); s.hero.kana = { 'く': { t: 5, o: 0, n: 5, b: 0, due: 0 }, 'も': { t: 3, o: 1, n: 3, b: 0, due: 0 } }; s.grade.from = 0; A.strictEqual(C.trace(s), !!C.kanaOn(s)); s = C.newSave(1); s.kanR = [0, 0, 1, 0, 0, 0]; if (!C.kanaOn(s)) A(C.trace(s));
// なぞって書けた字は「覚えた」に数えない（peek）
s = C.newSave(1); C.kanaDone(s, { g: 'ok', sec: 3, list: [{ k: 'く', g: 'ok', order: true, peek: true }] }, D); A.strictEqual(s.hero.kana['く'].b, 0); A.strictEqual(s.hero.kana['く'].o, 0);
// 手書きは1つの戦いに1回まで
s = C.newSave(1); s.friend = 'p1'; s.friends = ['p1']; for (var b = 0; b < 30; b++) { var B = C.startBattle(s, 0, 'e01', true), w = 0; for (var t = 0; t < 6; t++) if (!C.restQ(s, B, 'grd')) w++; A(w <= 1, '手書き ' + w); }
// 2問続けて外れたら、もとになる段へ。3問合うまで とどまる
s = C.newSave(1); g = s.hero; C.T.setGrade(g, 2, 1); var top = C.T.top(g), low = R.learn.easier[top]; ans(top, false); ans(top, false); for (var n = 0; n < 3; n++) { A.strictEqual(C.askStep(s, null, D), low, 'とどまる ' + n); ans(low, true); } A.strictEqual(g.now, top);
// 「やさしくする」を押した段は、その日は出ない。次の日は出る
s = C.newSave(2); g = s.hero; C.T.setGrade(g, 2, 2); top = C.T.top(g); C.tooHard(s, top, D); for (n = 0; n < 60; n++) A.notStrictEqual(C.askStep(s, null, D), top); var k = 0; for (n = 0; n < 60; n++) if (C.askStep(s, null, D2) === top) k++; A(k > 20);
// 次の段を先に混ぜる時も、押した段は出ない
s = C.newSave(3); g = s.hero; C.T.setGrade(g, 2, 1); top = C.T.top(g); g.st[top] = { n: 10, last: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0], first: [1, 0], other: 0, days: [D] }; var nx = C.T.next(g); k = 0; for (n = 0; n < 60; n++) if (C.askStep(s, null, D) === nx) k++; A(k > 5, '次の段 ' + k); C.tooHard(s, nx, D); for (n = 0; n < 60; n++) A.notStrictEqual(C.askStep(s, null, D), nx);
// 開いてすぐの問題は、いまの段より前（ボスの問題は変えない）
s = C.newSave(4); g = s.hero; C.T.setGrade(g, 2, 3); A.notStrictEqual(C.askStep(s, null, D, true), C.T.top(g)); g.st[5] = { n: 10, last: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], first: [], other: 3, days: [D] }; A.strictEqual(C.askStep(s, null, D, true), 5);
// いまの段がほとんど合っていない時は、前の段を多く出し、たまに試す
s = C.newSave(5); g = s.hero; C.T.setGrade(g, 2, 2); top = C.T.top(g); g.st[top] = { n: 10, last: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0], first: [0], other: 0, days: [D] }; k = 0; for (n = 0; n < 200; n++) if (C.askStep(s, null, D) === top) k++; A(k > 5 && k < 60, 'まだ早い段 ' + k);
console.log('kantan: OK');
