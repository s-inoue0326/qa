// まちがえっぱなしにしない・むずかしさを合わせる（js/naoshi.js、grow.js、core.js）の点検
var A = require('assert'), fs = require('fs'), D = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(D + 'data/' + f, 'utf8')); }, R = J('rules.json'), G = require('../js/engine.js'), K = require('../js/kyouka.js'), Q = require('../js/quiz.js'), H = require('../js/hint.js'), X = require('../js/naoshi.js'), C = require('../js/core.js').make(R, G, J('town.json'), K); C.Quiz = Q;
var N = C.T.nao, day = function (i) { return new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); }, rnd = G.rng(11), i;
function calc(t) { var v = 0, sg = 1; t.trim().split(/ (?=[＋−])/).forEach(function (p) { p = p.trim(); sg = 1; if (p[0] === '−') sg = -1; v += sg * p.replace(/^[＋−]/, '').split('×').reduce(function (a, b) { return a * Number(b); }, 1); }); return v; }

// 空欄：選択肢に答えが1つだけ・うめた式が正しい・もとの答えをそのまま聞かない
var made = {}, none = {}, siki = 0, onaji = 0;
for (i = 0; i < 44 * 60; i++) {
  var st = 1 + i % 44, x = Q.make(st, rnd), bad1 = x.c.filter(function (c) { return c !== x.a; })[0], ms = H.miss(st, x, bad1), b = X.blank(x, H.make(st, x), ms); if (!b) { none[st] = (none[st] || 0) + 1; continue; } made[st] = 1;
  A(b.c.length >= 2 && b.c.filter(function (c) { return c === b.a; }).length === 1, st + ' ' + x.k + JSON.stringify(b));
  var kp = /(.の位)[のを]/.exec(b.m); if (kp) { A(b.q.indexOf(kp[1]) === 0, '一言と小問題の位がちがう ' + b.m + b.q); onaji++; }   // 一言と、その下の小問題は、同じ所を指す
  if (/^\d+[-+x]\d+$/.test(x.k) && b.q.indexOf('□') > 0) { b.n.split(/。(?=.)/).forEach(function (t) { var e = t.replace(/^[^\d＝]*(?=\d)/, '').split('＝'); if (e.length === 2 && /^[\d ＋−×÷]+$/.test(e.join(''))) { A.strictEqual(calc(e[0]), calc(e[1]), b.n); siki++; } }); }
}
A(onaji > 100, '位をそろえた物が ' + onaji);
A(siki > 100, '式の検算が ' + siki + '件しかない');
console.log('空欄にできる段', Object.keys(made).length, '／ 44。できない問題（60問中）', JSON.stringify(none));
A.strictEqual(X.moji('きょうしつ'), 'きょ□しつ'); A.strictEqual(X.moji('12こ'), ''); A.strictEqual(X.moji('水の中'), '水の□'); A.strictEqual(X.moji('こん虫ではない'), 'こん□ではない'); A.strictEqual(X.moji('こん虫ではない', ['こん虫である', 'こん虫ではない']), 'こん虫では□い'); A.strictEqual(X.moji('木'), '');

// 別の日の出し直し：次の日→その3日あと。2回できたら終わり。その日のうちに合っても数えない
var s = C.newSave(1); N.done(s, 'ma|3|8+5', false, day(0), '8+5'); A.strictEqual(N.due(s, day(0), 'ma').length, 0); N.done(s, 'ma|3|8+5', true, day(0), '8+5'); A.strictEqual(N.due(s, day(1), 'ma')[0].k, '8+5');
N.done(s, 'ma|3|8+5', true, day(1), '8+5'); A.strictEqual(N.due(s, day(3), 'ma').length, 0); var z = N.due(s, day(4), 'ma')[0]; A.strictEqual(z.i, 1); N.give(s, z, '9+4'); N.done(s, 'ma|3|9+4', true, day(4), '9+4'); A.deepStrictEqual(s.nao.l, {});
N.done(s, 'ma|3|8+5', false, day(0), '8+5'); A.strictEqual(N.due(s, day(30), 'ma').length, 0, '古い物は片付ける');

// 算数：まちがえた問題が次の日に出る。4問に1回まで
s = C.newSave(2); C.T.setGrade(s.hero, 1, 6); C.quizDone(s, null, 0, { step: 3, k: '8+5', right: false, sec: 5 }, true, day(0));
var seen = 0; for (i = 0; i < 18; i++) if (C.maMake(s, s.hero.now, rnd, day(1)).x.k === '8+5') seen++; A(seen >= 1 && seen <= 5, '出し直し ' + seen);

// いまの段より上の問題は、出し直さない
s = C.newSave(2); C.T.setGrade(s.hero, 1, 6); C.quizDone(s, null, 0, { step: 3, k: '8+5', right: false, sec: 5 }, true, day(0)); s.hero.now = 1; for (i = 0; i < 30; i++) A.notStrictEqual(C.maMake(s, 1, rnd, day(1)).x.k, '8+5');

// ほかの教科：2問あとに、同じ種類のちがう問題
s = C.newSave(3); C.T.setGrade(s.hero, 1, 1); Object.keys(C.SUBS).forEach(function (b) { C.setSub(s, b, 0, true); }); var l = C.subOn(s); A(l.length, '教科'); console.log('教科', l.join());
var q = C.subMake(s, l[0], rnd, day(0)); C.subDone(s, { sub: l[0], step: q.id, k: q.x.k, right: false, sec: 5 }, day(0)); A.strictEqual(C.mixSub(s), ''); A.strictEqual(C.mixSub(s), l[0]); var q2 = C.subMake(s, l[0], rnd, day(0)); A.strictEqual(q2.id, q.id); A.notStrictEqual(q2.x.k, q.x.k);

// 番号の段（ほかの教科・小さい子）：2問続けて外れて下、5問続けて合って上、上げた直後に外れたら もとへ
var zz = {}, at = 2, go = function (ok, n) { while (n--) at = N.level(zz, at, 4, ok); return at; }; A.strictEqual(go(false, 1), 2); A.strictEqual(go(false, 1), 1); A.strictEqual(go(true, 4), 1); A.strictEqual(go(true, 1), 2); A.strictEqual(go(false, 1), 1); A.strictEqual(go(true, 5), 2); go(true, 2); A.strictEqual(go(false, 1), 2); A.strictEqual(go(true, 25), 4); at = 0; A.strictEqual(go(false, 4), 0);
// 早すぎる まちがい（hasty）だけでは段を下げない。ふつうの まちがいなら下がる
[1, 0].forEach(function (f) { s = C.newSave(4); C.T.setGrade(s.hero, 2, 3); for (var i = 0; i < 8; i++) C.quizDone(s, null, 0, { step: C.T.top(s.hero), k: '3' + i + '+9', right: false, hasty: f, sec: 1 }, true, day(0)); A.strictEqual(s.hero.now === C.T.top(s.hero), !!f); });

// 模型の子：power＝道の上の力の場所。先の段ほど合わない。30日・1日30問
function run(grade, power, learn, seed) {
  var s = C.newSave(seed), r = G.rng(seed), h = s.hero, road = [1, 2, 3, 4].reduce(function (a, g) { return a.concat(R.learn.grades[g]); }, []), n = 0, ok = 0, down = 0; C.T.setGrade(h, grade, 1);
  for (var d = 0; d < 30; d++) for (var j = 0; j < 30; j++) {
    var m = C.maMake(s, C.T.pick(h, r), r, day(d)), at = road.indexOf(m.step); if (at < 0) at = road.indexOf(R.learn.extra.filter(function (e) { return e.step === m.step; })[0].after);
    var p = 0.05 + 0.92 / (1 + Math.exp((at - power) * 1.1)), good = r() < p, was = h.now; C.quizDone(s, null, 0, { step: m.step, k: m.x.k, right: good, sec: 5 }, true, day(d)); if (road.indexOf(h.now) < road.indexOf(was)) down++;
    n++; if (good) ok++; power += good ? learn : learn / 2;
  }
  return { rate: Math.round(ok / n * 100), top: road.indexOf(C.T.top(h)), power: Math.round(power * 10) / 10, down: down };
}
[[1, 6, 0.004, 60, 'ちょうどの子'], [2, 4, 0.004, 60, '難しすぎる所から始めた子'], [1, 25, 0.004, 70, 'ずっと先までできる子']].forEach(function (a) {
  var l = [1, 2, 3, 4, 5].map(function (v) { return run(a[0], a[1], a[2], v); }), av = l.reduce(function (t, x) { return t + x.rate; }, 0) / 5; console.log(a[4], '平均', av + '%', JSON.stringify(l)); A(av >= a[3], a[4]);
});
// 10までの小さい たし算・ひき算：小さい問いの答えは、もとの答えと同じ（「5の1つ前の数は？」→ 4 を答えに入れて行き止まりになった。2027-01-02）
(function () { for (var p = 1; p < 11; p++) for (var q = 0; q < 11; q++) ['+', '-'].forEach(function (o) { var z = o === '+' ? p + q : p - q; if (z < 0 || z > 10) return; ['hiku', 'nokori', ''].forEach(function (u) { var b = X.blank({ k: p + o + q, q: p + o + q, a: String(z), c: [] }, { zu: u, steps: [{ q: 'a', a: '99', c: [] }, { q: 'b', a: String(z), c: [] }] }, ''); A(b && b.a === String(z) && b.c.indexOf(b.a) >= 0 && b.q.indexOf('□') >= 0, p + o + q); }); }); })();
console.log('naoshi: OK');
