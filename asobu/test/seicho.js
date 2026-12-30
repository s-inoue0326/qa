// node asobu/test/seicho.js … 成長の計算（できるようになった日・前は助けがいった物・始めた時と今）。out を渡すと、作った子の記録を JSON で書き出す（画面の点検用）
var fs = require('fs'), G = require('../js/engine.js'), K = require('../js/kyouka.js'), Q = require('../js/quiz.js'), San = require('../js/san.js'), Kir = require('../js/kiroku.js'), S = require('../js/seicho.js'), R = require('../data/rules.json'), A = require('../data/town.json'), KJ = require('../data/kanji.json'), bad = 0;
var C = require('../js/core.js').make(R, G, A, K); C.San = San; San.init(R.learn.steps, R.learn.grades[2], Q);
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function iso(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
var T0 = Math.floor(Date.parse((process.argv[3] || '2026-12-27') + 'T00:00:00Z') / 864e5);
function kid(gr) { var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, gr, 1); C.setKanji(s, gr, 0); C.initSub(s, gr); C.gotInit(s); return s; }
function ask(s, L, day, st, right, k, o) { var x = k ? { k: k, q: k + ' は？', a: '1', c: ['1', '2', '3'] } : Q.make(st, Math.random), r = Object.assign({ step: st, k: x.k, right: right, sec: 5 }, o); C.quizDone(s, null, 0, r, true, day); (L[day] = L[day] || []).push({ b: 'ma', st: st, k: x.k, q: x.q, a: x.a, c: x.c, w: right ? [] : ['2'], h: r.hint || 0, ok: 1, s: 5 }); }
var mk = function (s, L) { return S.make(s, L, { C: C, R: R, K: K, San: San, sum: Kir.sum, today: iso(T0) }); };

var s = kid(1), L = {}, d = iso(T0 - 9), e = iso(T0 - 1), r, i; r = mk(s, L); is('記録なし', [r.got.length, r.back.length, r.then.length, r.now.s, r.first], [0, 0, 0, 'none', '']);
for (i = 0; i < 10; i++) ask(s, L, d, 1, i > 3); is('10問中6問では まだ', mk(s, L).all.unit, 0); for (i = 0; i < 10; i++) ask(s, L, d, 1, true); r = mk(s, L); is('同じ日だけなら 確かめ待ち', [r.groups[0].l.filter(function (u) { return u.id === 1; })[0].s, r.all.unit], ['wait', 0]);   // 続けて合うと、出す段は次へ進んでいる。段1は、まだ「できた」に入れない
// 身についたら、ボスを待たずに次の単元へ進む（grow.js の forward）ので、「今」は次の単元＝none になる
for (i = 0; i < 3; i++) ask(s, L, e, 1, true); r = mk(s, L); is('別の日に3問で できるようになった', [r.now.s, r.week[0].unit, r.week[1].unit, s.got['ma|1'], (s.news || []).some(function (x) { return x.k === 'got' && x.id === 'ma|1'; })], ['none', 1, 0, e, true]); is('始めた時と今', r.then.map(function (x) { return [x.was, x.now]; }), [[6, 10]]);
for (i = 0; i < 10; i++) ask(s, L, e, 1, i < 4); r = mk(s, L); is('あとで下がっても 消えない・親には見直しと出す', [r.all.unit, r.dips.length], [1, 1]);
s = kid(1); L = {}; ask(s, L, d, 1, false, '8+7'); ask(s, L, d, 1, true, '8+7'); is('同じ日のやり直しは 数えない', mk(s, L).back.length, 0); ask(s, L, e, 1, true, '8+7'); ask(s, L, e, 1, true, '8+7'); r = mk(s, L); is('別の日に一人でできたら1つ', r.back.map(function (x) { return [x.t, x.w]; }), [['8+7 は？', 0]]);
s = kid(1); L = {}; ask(s, L, d, 1, true, '8+7', { hint: 1 }); ask(s, L, e, 1, true, '8+7', { hint: 1 }); is('ヒントのままなら 数えない', mk(s, L).back.length, 0);
s = kid(1); L = {}; ['2026-12-01', '2026-12-02', '2026-12-05'].forEach(function (x, i) { C.kanjiDone(s, { g: 'good', k: '山', peek: !i, sec: 3 }, x); }); is('漢字は 日をあけて2回で', s.got['kj|山'], '2026-12-05'); delete s.got; is('欄が無い記録でも 日が分かる', C.gotInit(s)['kj|山'], '2026-12-05');
s = kid(1); for (i = 0; i < 3; i++) C.subDone(s, { sub: 'q3', step: 'a03', k: 'x' + i, right: i > 0, sec: 3 }, d); is('3問だけ 2問なら まだ', s.got['sn|a03'], undefined); for (i = 0; i < 3; i++) C.subDone(s, { sub: 'q3', step: 'a03', k: 'x' + i, right: true, sec: 3 }, e); r = mk(s, {}); is('3問だけ 3問そろった', [s.got['sn|a03'], r.back.length, r.week[0].unit, r.week[0].sn], [e, 1, 0, 1]);
s = kid(3); for (i = 0; i < 10; i++) C.subDone(s, { sub: 'ri', step: 'ri01', k: 'a' + i, right: true, sec: 3 }, d); is('理科も 同じ日だけなら まだ', C.unitOk(s, 'ri', 'ri01'), false); for (i = 0; i < 3; i++) C.subDone(s, { sub: 'ri', step: 'ri01', k: 'b' + i, right: true, sec: 3 }, e); is('理科 別の日に3問', s.got['ri|ri01'], e);
s = kid(1); s.hero.st[2] = { n: 0, last: [], first: Array(10).fill(1), other: 0, days: [], old: 1 }; delete s.got; is('前の決まりで通っただけの段は 入れない', Object.keys(C.gotInit(s)), []);
s = kid(1); L = {}; for (i = 0; i < 10; i++) ask(s, L, iso(T0 - 40), 1, true); for (i = 0; i < 3; i++) ask(s, L, e, 1, true); delete s.got; delete s.since; r = mk(s, L); is('前からできていた物は この7日に入れない', [r.week[0].unit, r.all.unit, r.first, r.got[0].day], [0, 1, iso(T0 - 40), '']);
s = kid(1); L = {}; for (i = 0; i < 10; i++) ask(s, L, d, 1, i < 7); for (i = 0; i < 5; i++) ask(s, L, e, 1, false); r = mk(s, L); is('子どもの四角は 減らない', [r.now.hit, r.now.best], [2, 7]);
s = kid(1); L = {}; for (i = 0; i < 10; i++) ask(s, L, e, 1, true); is('はじめから できた', mk(s, L).got.map(function (g) { return g.quick; }), [true]);
s = kid(1); C.quizDay(s, e).n = 6; s.quiz.days[e].os = 1; L = {}; L[e] = [{ b: 'sm', st: 'kazu', os: 1, ok: 0 }, { b: 'ma', st: 1, k: 'a', q: 'a', w: ['1'], ok: 0, os: 1 }, { b: 'ma', st: 1, k: 'b', q: 'b', w: [], ok: 1, os: 1 }, { b: 'sm', st: 'kazu', os: 1, sk: 1 }, { b: 'kj', k: '山', os: 1, g: 'good' }, { b: 'ma', st: 1, k: 'c', q: 'c', w: [], ok: 1 }]; is('教えた数：まちがいで終わった物も数える。飛ばした物と字は数えない', mk(s, L).week[0].amt.os, 3); L[e].forEach(function (x) { delete x.os; }); is('印を外したら 0', mk(s, L).week[0].amt.os, 0); is('くわしい記録が無い日は 前の数', mk(s, {}).week[0].amt.os, 1);
is('教科の短い名前が全部ある', K.ids.filter(function (x) { return !/^sa/.test(x) && !S.KY[x]; }), []);
is('段の例が全部ある', S.EX.length, R.learn.steps.length); is('3問だけの例が全部ある', San.sets.filter(function (x) { return !S.SN[x.id]; }).length, 0);

// 画面の点検用：gr＝学年、n日分、p＝はじめの正解率
function play(gr, n, p, seed) {
  var s = kid(gr), L = {}, rnd = G.rng(seed), kj = Object.keys(KJ).filter(function (k) { return KJ[k].g === gr; }), skill = {}, old = Math.random; if (!kj.length) kj = '一二三十口日月木山川田人大小中上下手足目耳犬虫花草石金空雨車'.split(''); Math.random = rnd;
  for (var i = n; i >= 0; i--) { if (rnd() < 0.3 && i) continue; var day = iso(T0 - i), q = C.quizDay(s, day), at = 0; q.play = 600 + Math.round(rnd() * 900);
    for (var j = 0; j < 14; j++) { var st = C.askStep(s), z = skill[st] = (skill[st] || p) + 0.018; ask(s, L, day, st, rnd() < z, null, rnd() < 0.08 ? { hint: 1 } : {}); if (C.T.mastered(s.hero, C.T.top(s.hero)) && s.hero.won < 9 && rnd() < 0.3) C.T.bossWon(s.hero); }
    for (j = 0; j < 7; j++) { var k = kj[Math.floor(rnd() * Math.min(kj.length, 6 + (n - i) * 2))], f = C.kanjiNew(s, k), g = f || rnd() < 0.8 ? 'good' : 'miss'; C.kanjiDone(s, { g: g, k: k, peek: f, sec: 6 }, day); L[day].push({ b: 'kj', k: k, g: g, pk: f ? 1 : 0, fs: f ? 1 : 0 }); }
    if (gr < 3) for (j = 0; j < 3; j++) { var S1 = San.next(s, day); if (S1) C.subDone(s, { sub: 'q3', step: S1.id, k: 'q' + j, right: rnd() < 0.85, sec: 5 }, day); }
    if (gr > 1) for (j = 0; j < 4; j++) { var b = C.subOn(s)[j % C.subOn(s).length], y = C.subMake(s, b, rnd), ok = rnd() < 0.8; C.subDone(s, { sub: b, step: y.id, k: y.x.k, right: ok, sec: 6 }, day); L[day].push({ b: b, st: y.id, k: y.x.k, q: y.x.q, a: y.x.a, c: y.x.c, w: ok ? [] : ['x'], ok: 1, s: 6 }); }
  } Math.random = old; s.clear = 4; s.hero.name = gr === 1 ? 'アオ' : 'ミドリ'; s.hero.kind = gr === 1 ? 'boy' : 'girl'; return { v: s, days: L };
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ a: play(1, 24, 0.55, 3), b: play(3, 40, 0.6, 8), c: play(1, 1, 0.4, 5) })); r = play(1, 24, 0.55, 3); r = mk(r.v, r.days); console.log(JSON.stringify([r.week, r.all, r.now.s, r.groups.map(function (g) { return g.name + g.l.map(function (u) { return u.s; }).join(); })]));
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad);
