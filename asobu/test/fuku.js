// node asobu/test/fuku.js … 復習の決まり（fuku.js）：別の日に3回でマスター・間隔・まちがい・下書き・計算の種類・1日の上限・前の記録の移しかえ
var fs = require('fs'), path = require('path'), D = path.join(__dirname, '../data/'), J = function (f) { return JSON.parse(fs.readFileSync(D + f, 'utf8')); }, R = J('rules.json'), G = require('../js/engine.js'), K = require('../js/kyouka.js'), Kanji = require('../js/kanji.js'), Pack = require('../js/pack.js'), Kiroku = require('../js/kiroku.js');
var C = require('../js/core.js').make(R, G, J('town.json'), K), KAN = Kanji.load(J('kanji.json')), KW = Kanji.kana(J('kana.json')), WORDS = Kanji.words(J('words.json'), KAN, KW.ch), bad = 0;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function day(n) { return new Date(Date.UTC(2027, 0, 1) + n * 864e5).toISOString().slice(0, 10); }
function kid(g) { var s = C.newSave(5); s.friend = 'p1'; s.friends = ['p1']; C.setMath(s, g, 1); C.setKanji(s, g, 0); s.pack = { g: g, st: {} }; return s; }
function wr(s, k, d, o) { return C.kanjiDone(s, Object.assign({ g: 'ok', k: k, sec: 5 }, o), day(d)); } var b = function (s, k) { return s.hero.kan[k].b; }, due = function (s, k) { return s.hero.kan[k].due - Date.UTC(2027, 0, 1) / 864e5; };
function due0(n) { return Date.UTC(2027, 0, 1) / 864e5 + n; }
var s = kid(3), k = '荷'; wr(s, k, 0, { peek: true }); is('お手本をまねた字は 0回、同じ日にもう一度', [b(s, k), due(s, k)], [0, 0]);
wr(s, k, 0); is('お手本を見た日のうちに書けても 数えない、次の日', [b(s, k), due(s, k)], [0, 1]);
s = kid(3); wr(s, k, 0); is('見ないで書けた＝1回目、3日後', [b(s, k), due(s, k)], [1, 3]); wr(s, k, 0); wr(s, k, 1); is('間があく前に書けても進まない', [b(s, k), due(s, k)], [1, 3]);
wr(s, k, 3); is('2回目、2週間後', [b(s, k), due(s, k)], [2, 17]); wr(s, k, 17); is('3回目＝マスター、60日後に確かめ', [b(s, k), due(s, k)], [3, 77]); is('マスターは ふだん出ない', !!(C.fk.kanji(s, KAN, day(30), '') || {}).k && C.fk.kanji(s, KAN, day(30), '').k !== k, true);
wr(s, k, 77); is('確かめもできたら、もう出ない', b(s, k), 4);
s = kid(3); wr(s, k, 0, { g: 'miss' }); wr(s, k, 0); is('まちがえた日のうちに書けても 数えない', b(s, k), 0); wr(s, k, 1); is('次の日なら数える', b(s, k), 1);
// 単語の中のマスターした字は、書かせない
s = kid(2); s.hero.kan = {}; ['学', '校'].forEach(function (c, i) { s.hero.kan[c] = { b: i ? 1 : 3, due: due0(i ? 0 : 50), n: 3, day: day(-9), k: 1 }; }); var kw = null; for (var z0 = 0; z0 < 30 && !kw; z0++) kw = C.wordFor(s, WORDS.filter(function (w) { return w.w === '学校'; }), KAN, '校', day(0)); is('マスターした字は はじめから書いてある', kw && kw.list.map(function (v) { return !!v.given; }), [true, false]);
s = kid(2); C.setKana(s, 1); s.hero.kana = {}; C.fk.kanaAll(KW).forEach(function (c) { s.hero.kana[c] = { b: 3, due: due0(50), n: 3, w: 1 }; }); is('ひらがなが全部マスターなら 出ない', C.fk.next(Object.assign(s, { fk: { d: day(0), n: 0, nw: 0, m: 0, last: 'kj' } }), { KAN: {}, WORDS: [], KW: KW, packs: [], Pack: Pack, day: day(0), rand: Math.random, last: '' }), null); s.hero.kana['い'].due = due0(0); var wd = C.kanaWord(s, KW, day(0), true); is('出るのは 確かめの日の字だけ', wd.list.filter(function (v) { return !v.given; }).map(function (v) { return v.x.k; }).filter(function (v, i, a) { return a.indexOf(v) === i; }), ['い']);
is('表に載る ひらがなは 出る字ぜんぶ', C.fk.sheet(s, KAN, KW, day(0)).kn.length, C.fk.kanaAll(KW).length);
// 「いつも出す」の子：手がかり付きで書けたら、次は手がかり無し
s = kid(3); C.setAns(s, 'pick'); wr(s, k, 0, { peek: true }); var c1 = C.kanjiCue(s, KAN[k]); wr(s, k, 1, { cue: c1 }); is('手がかりは数えない・次は無し', [c1 > 0, b(s, k), C.kanjiCue(s, KAN[k])], [true, 0, 0]); wr(s, k, 2); is('「いつも出す」でも進む', b(s, k), 1);
s = kid(3); wr(s, k, 0); wr(s, k, 3); wr(s, k, 17, { g: 'miss' }); is('まちがえたら1回分もどって 次の日', [b(s, k), due(s, k) <= 18], [1, true]); wr(s, k, 17); is('まちがえた日のうちは 進まない', b(s, k), 1); wr(s, k, 18); is('次の日に書けたら 進む', b(s, k), 2);
s = kid(3); wr(s, k, 0, { peek: true }); wr(s, k, 0, { g: 'rough', raw: 'ok', aid: 1 }); is('下書きを見た字は 数えない・もどさない・次の日', [b(s, k), due(s, k)], [0, 1]);
s = kid(3); wr(s, k, 0, { raw: 'rough' }); is('形がくずれても、読めれば数える', b(s, k), 1);
// なぞり書き（2年生のおすすめ）
s = kid(2); is('2年までの子は なぞりから', [C.nazo(s), C.nazo(kid(3))], [true, false]); wr(s, '引', 0, { trace: true, peek: true }); is('なぞれたら 次は空欄', [C.kanjiNew(s, '引'), b(s, '引'), due(s, '引')], [false, 0, 1]);
s = kid(2); C.setKanji(s, 1, 0); var ALL = {}; Object.keys(KAN).forEach(function (c) { if (KAN[c].g === 1) ALL[c] = { b: 3, due: due0(50), n: 3 }; }); s.hero.kan = ALL; is('2年生で 1年の字から始めた子は、終わったら2年の字へ', C.fk.kanji(s, KAN, day(0), '').g, 2); s.pack.g = 1; is('学校の学年より上へは進まない', C.fk.kanji(s, KAN, day(0), ''), null);
// 前の記録
s = kid(2); s.grade.kana = 0; s.ver = 34; s.hero.kan = { 一: { b: 5, due: 20900, n: 9, t: 6, o: 6, day: day(0) }, 四: { b: 5, due: 20900, n: 9, t: 3, o: 3, ct: 2, co: 2, day: day(0) }, 五: { b: 3, due: 20900, n: 9, t: 2, o: 2, ct: 1, co: 1, day: day(0) }, 二: { b: 3, due: 20900, n: 4, t: 3, o: 3, day: day(0) }, 三: { b: 0, due: 20900, n: 1, day: day(0) } }; s.hero.won = 0; C.upgrade(s); is('前の段を写す', ['一', '二', '三', '四', '五'].map(function (x) { return b(s, x); }), [3, 2, 0, 3, 1]); is('2年生は ひらがなも出す', [s.grade.kana, s.grade.nazo], [1, 1]);
// 字の形を見た日は 上がらない（Astra3 2回目）。どれも、段2で復習の日が来た字から
var two = function () { var v = kid(3); v.hero.kan = {}; v.hero.kan[k] = { b: 2, a: due0(-14), due: due0(0), n: 5, t: 2, o: 2, day: day(-14), k: 1 }; return v; };
s = two(); wr(s, k, 0); is('何も見なければ マスター', b(s, k), 3);
s = two(); wr(s, k, 0, { trace: true, peek: true }); wr(s, k, 0); is('習った字を なぞった日', [b(s, k), due(s, k)], [2, 1]); wr(s, k, 1); is('次の日ならマスター', b(s, k), 3);
s = two(); wr(s, k, 0, { g: 'rough', raw: 'ok', aid: 2 }); wr(s, k, 0); is('下書きを見た日', [b(s, k), due(s, k)], [2, 1]);
s = two(); C.fk.saw(s, k, day(0)); wr(s, k, 0); is('「みる」の後に よけた日', [b(s, k), due(s, k)], [2, 1]);
s = kid(3); C.fk.saw(s, k, day(0)); wr(s, k, 0); is('はじめての字を見て よけた日', b(s, k), 0); wr(s, k, 1); is('次の日なら1回', b(s, k), 1);
s = kid(2); s.hero.kana = { い: { b: 2, a: due0(-14), due: due0(0), n: 5, day: day(-14), k: 1 } }; var kd = function (o) { C.kanaDone(s, { g: 'ok', sec: 5, list: [Object.assign({ k: 'い', g: 'ok', order: true }, o)] }, day(0)); return s.hero.kana['い'].b; }; is('ひらがなも なぞった日・下書きの日は 上がらない', [kd({ trace: true, peek: true }), kd({}), kd({ aid: 1 }), kd({})], [2, 2, 2, 2]);
s = kid(2); s.hero.kan = { 学: { b: 1, due: due0(0), n: 1, k: 1 } }; s.hero.kana = { ぶ: { b: 3, due: due0(50), n: 3 } }; kw = C.wordFor(s, [{ w: '学ぶ', g: 1, h: ['学'], x: [KAN['学'], { k: 'ぶ', kn: 1, s: KW.ch['ぶ'].s }] }], KAN, '学', day(0)); is('漢字の言葉の中の マスターしたひらがな', kw.list.map(function (v) { return !!v.given; }), [false, true]);
s = kid(3); s.ver = 34; s.hero.won = 0; s.hero.kan = { 一: { b: 4, due: 20900, n: 9, t: 3, o: 3, ct: 2, co: 2, day: day(0) }, 二: { b: 5, due: due0(20), n: 9, t: 5, o: 5 } }; delete s.got; is('古い記録の日付', C.gotInit(JSON.parse(JSON.stringify(s)))['kj|二'], day(-40)); C.upgrade(s); is('手がかりを見ていた段4', b(s, '一'), 2);
// 紙の宿題で書いた漢字
s = kid(3); C.kanjiPaper(s, [{ g: 'good', k: k }], day(0)); is('宿題：はじめての字は 次の日の復習へ', [b(s, k), due(s, k), C.fk.kanji(s, KAN, day(1), '').k], [0, 1, k]); wr(s, k, 0); is('宿題：その日は 数えない', b(s, k), 0); C.kanjiPaper(s, [{ g: 'good', k: k }], day(1)); is('宿題：次の日に書けたら1回分', [b(s, k), due(s, k)], [1, 4]); C.kanjiPaper(s, [{ g: 'good', k: k }], day(2)); is('宿題：間があく前は 進まない', [b(s, k), due(s, k)], [1, 4]);
s = two(); C.kanjiPaper(s, [{ g: 'rough', k: k, peek: true }], day(0)); is('宿題：お手本を見たら もどる・次の日', [b(s, k), due(s, k)], [1, 1]); s = kid(3); C.kanjiPaper(s, [{ g: 'miss', k: k, peek: true }], day(0)); is('宿題：書けなかった字も 次の日', [b(s, k), due(s, k)], [0, 1]);
s = kid(3); var x0 = s.hero.exp || 0, d0 = JSON.stringify(s.quiz.days || {}); C.kanjiPaper(s, [{ g: 'good', k: k }], day(0)); is('宿題：経験値と問題の数を 二重に足さない', [s.hero.exp || 0, JSON.stringify(s.quiz.days || {})], [x0, d0]);
// お手本を見た問題：その日の宿題は終わる・1回目の正解に数えない・次の日にまた出る
(function () {
  var P = { id: 't2612010000aa', d: day(0), g: 3, t: 'x', q: [['1＋1', '2', '3', '4', ''], ['1＋2', '3', '4', '5', '']] }, o0 = C.packs, z; C.packs = function () { return [P]; };
  s = kid(3); s.pack = { g: 3, st: {} }; var n0 = C.owNow(s, day(0)).length, c0 = s.coin; C.mitaSet(s, P.id + ':0', day(0), 1);
  C.packDone(s, { sub: 'pk', k: P.id + ':0', right: true, sec: 5, hint: 1 }, day(0)); z = s.pack.st[P.id][0]; is('見た問題：宿題は1問へる・コインと正解に入らない', [n0, C.owNow(s, day(0)).length, s.ow.N, s.ow.ok, z.r, z.w, s.coin - c0, C.quizDay(s, day(0)).sok], [2, 1, 2, 1, 0, 0, 0, 0]);
  C.packDone(s, { sub: 'pk', k: P.id + ':0', right: true, sec: 5, hint: 0 }, day(0)); is('見た問題：同じ日に書き直しても 1回目の正解にしない', z.r, 0);
  var k0 = C.quizDay(s, day(0)).sok; C.packDone(s, { sub: 'pk', k: P.id + ':0', right: false, sec: 5, hint: 0 }, day(0)); var r2 = { sub: 'pk', k: P.id + ':0', right: true, sec: 5, hint: 0 }; C.packDone(s, r2, day(0)); is('見た問題：後で まちがえても、見た印は消えない（メダルは付く）', [C.quizDay(s, day(0)).sok - k0, r2.mita, r2.mite, z.r], [0, 1, false, 0]);
  C.mitaSet(s, P.id + ':1', day(0), 1); r2 = { sub: 'pk', k: P.id + ':1', right: true, sec: 5, hint: 0 }; C.packDone(s, r2, day(0)); is('見た問題：どの答え方で解いても、見た後の1回目はメダルなし', r2.mite, true);
  is('見た問題：次の日に また出る', C.owNow(s, day(1)).map(function (q) { return q.i; }).sort(), [0, 1]); C.packDone(s, { sub: 'pk', k: P.id + ':0', right: true, sec: 5, hint: 0 }, day(1)); is('見た問題：次の日に 見ずに書けたら正解', z.r, 1); C.packs = o0;
})();
var R2 = J('rules.json'); delete R2.fuku; R2.kanji.wait = [0, 1, 3, 7, 14, 30]; delete R2.kanji.hint; var C2 = require('../js/core.js').make(R2, G, J('town.json'), K); s = kid(3); [0, 1, 2, 3, 5].forEach(function (d) { C2.kanjiDone(s, { g: 'ok', k: k, sec: 5 }, day(d)); }); is('古い rules.json でも 間は同じ', [b(s, k), R2.kanji.hint.one], [2, 10]);
// 計算
var q = function (a, b1, c) { return [a + ' − ' + b1 + ' は？', String(a - b1), String(a - b1 + 10), String(a - b1 + 1), 'x']; }, P = Pack.clean({ v: 1, packs: [{ id: 'p270101a', d: '2027-01-01', g: 2, t: 'けいさん', q: [q(52, 17), q(61, 24), q(73, 35), q(84, 58), q(45, 28)] }] }); is('紙', P.length, 1); C.packs = function () { return P; };
s = kid(2); var M = function (t, g, d) { C.fk.math(s, t, g, day(d)); }, m = function () { return s.ms.s2d.b; }; M('52 − 17 は？', 1, 0); is('1問では進まない', m(), 0); M('61 − 24 は？', 1, 0); is('2問続けて合えば1回目', m(), 1); M('61 − 24 は？', 1, 0); M('52 − 17 は？', 1, 1); M('61 − 24 は？', 1, 1); is('間があく前は進まない', m(), 1);
is('3日後に復習', [C.fk.maDue(s, day(2)), C.fk.maDue(s, day(3))], [[], ['s2d']]); var z = C.fk.maMake(s, P, Pack, day(3), Math.random); is('紙と同じ種類で 数がちがう', [C.fk.kata(z.x.q), z.x.like], ['s2d', 1]); M(z.x.q, 0, 3); is('まちがえたら もどる', [m(), C.fk.maDue(s, day(3)), C.fk.maDue(s, day(4))], [0, [], ['s2d']]);
C.packDone(s, { k: 'p270101a:0', step: 'p270101a', sub: 'pk', right: true, sec: 9 }, day(4)); C.packDone(s, { k: 'p270101a:1', step: 'p270101a', sub: 'pk', right: true, sec: 9 }, day(4)); is('紙の問題から数える', m(), 1); C.packDone(s, { k: 'p270101a:2', step: 'p270101a', sub: 'pk', right: true, hint: 1, sec: 9 }, day(7)); is('ヒントを見た正解は もどる', m(), 0);
// 1日の流れ：60日ぶん、受ける番を回す。p＝書ける割合
[[3, 0.85, 8], [2, 0.7, 8], [3, 0.85, 4], [3, 0.85, 20]].forEach(function (v) {
  var s = kid(v[0]), g = C.G = G.rng(7), nw = 0, mx = 0, cnt = {}, last = ''; if (v[0] === 2) C.setKana(s, 1); P[0].q.forEach(function (x, i) { (s.pack.st.p270101a = s.pack.st.p270101a || {})[i] = { r: 1, d: day(0), n: 1, w: 0 }; }); C.fk.math(s, '52 − 17 は？', 1, day(0));
  for (var d = 0; d < 60; d++) { var n = 0, n0 = Object.keys(s.hero.kan || {}).length; for (var i = 0; i < v[2]; i++) { var f = C.fk.next(s, { KAN: KAN, WORDS: WORDS, KW: KW, packs: P, Pack: Pack, day: day(d), rand: g, last: last }); if (!f) break; n++; cnt[f.t] = (cnt[f.t] || 0) + 1; var x = f.nx && f.nx.x, neu = !!x && C.kanjiNew(s, x.k), good = function () { return g() < v[1] ? 'ok' : 'miss'; }; C.fk.did(s, day(d), f.t, neu);
    if (f.t === 'ma') C.fk.math(s, f.z.x.q, g() < v[1], day(d)); else if (f.t === 'kn') C.kanaDone(s, { g: 'ok', sec: 9, list: f.wd.list.filter(function (a) { return !a.given; }).map(function (a) { return { k: a.x.k, g: a.first ? 'ok' : good(), order: true, first: a.first }; }) }, day(d)); else if (x) { last = x.k; C.kanjiDone(s, neu ? { g: 'ok', k: x.k, sec: 9, peek: true, trace: C.nazo(s) } : { g: good(), k: x.k, sec: 9 }, day(d)); } else C.kanjiWordDone(s, { g: 'ok', sec: 9, list: f.nx.kw.list.filter(function (a) { return !a.given; }).map(function (a) { return { k: a.x.k, kn: a.x.kn, g: good() }; }) }, day(d)); }
    nw = Math.max(nw, Object.keys(s.hero.kan || {}).length - n0); mx = Math.max(mx, n); }
  var S = C.fk.sheet(s, KAN, KW, day(59)); is(v[0] + '年 1日の新しい漢字は3字まで・復習は上限まで', [nw <= R.fuku.fresh, v[2] < R.fuku.day ? mx <= v[2] : mx === R.fuku.day], [true, true]); is('  学年より上の漢字は出ない', Object.keys(s.hero.kan).every(function (k) { return KAN[k].g <= v[0]; }), true); console.log('  1日' + v[2] + '回・書ける割合' + v[1] + '：60日で 漢字マスター' + S.kjTop + '字、途中' + S.kjGo + '字、ひらがな' + S.knTop + '字、計算' + S.maTop, JSON.stringify(cnt));
});
// ---- にがて（1回目のまちがいを残して、日をあけて くり返す） ----
var Quiz = require('../js/quiz.js'), KY = require('../js/kyouka.js'), no_ = [], op = function (d, x) { return Object.assign({ KAN: KAN, WORDS: WORDS, KW: KW, packs: [], Pack: {}, Q: KY, Quiz: Quiz, day: day(d), rand: Math.random }, x); }, nn = function (k) { var p = s.nig[k]; return [p.b, p.due - due0(0), p.m, p.n]; };
s = kid(3); is('ほかの学年には 出さない', [C.fk.nigNext(s, 'kt', op(0)), C.fk.nigNext(s, 'ku', op(0))], [null, null]);
s = kid(2); var n1 = C.fk.nigNext(s, 'kt', op(0)); is('はじめは「は・を・へ」', [n1.nig.step, n1.nig.t, n1.nig.x.c.length], ['kk02', 'わたし「は」 一年生です', 4]);
C.nigDone(s, n1.nig, { right: true, sec: 5 }, day(0)); is('1回目で合えば あと1回・2週間後', nn(n1.nig.k), [2, 14, 0, 1]);
C.fk.nigMiss(s, 'kk01:5', 'おねえさん', day(0)); C.nigDone(s, { k: 'kk01:5', t: 'おねえさん' }, { right: false, sec: 5 }, day(0)); is('まちがいは1回と数え、次の日', nn('kk01:5'), [0, 1, 1, 1]);
is('次の日に まちがえた物が先', C.fk.nigNext(s, 'kt', op(1)).nig.k, 'kk01:5'); [[1, 1, 4], [4, 2, 18], [18, 3, 78]].forEach(function (v) { C.nigDone(s, { k: 'kk01:5' }, { right: true, sec: 5 }, day(v[0])); is(v[0] + '日目に合った', nn('kk01:5').slice(0, 2), [v[1], v[2]]); });
C.nigDone(s, { k: 'kk01:5' }, { right: true, sec: 5 }, day(18)); is('同じ日に2回 合っても 1回分', nn('kk01:5')[0], 3);
is('九九を見つける', [['6 × 4 は？', '24'], ['しきは？', '6×4＝24'], ['1さらに いちごが 3こ、おさらは 5まい。ぜんぶで 何こ？', '15こ'], ['17 × 6 は？', '102'], ['3こと 5こ。ぜんぶで 何こ？', '8こ'], ['12こ。6こ もらうと ぜんぶで？', '18こ']].map(function (v) { return C.fk.kuOf(v[0], v[1]); }), ['6x4', '6x4', '3x5', '', '', '']);
is('道場が まだなら 九九は出ない', C.fk.nigNext(s, 'ku', op(0)), null); s.dj = { st: { 1: 1, 2: 1 }, g: { d: day(0), k: { '2×2': 1, '2×3': 1, '2×4': 1, '2×5': 1, '2×6': 1, '2×7': 1, '2×8': 1 } } }; is('道場で今日 答えた式は出さない', C.fk.nigNext(s, 'ku', op(0)).nig.k, '2x9');
C.fk.nigMiss(s, '6x4', C.fk.kuku('6x4'), day(0)); var n2 = C.fk.nigNext(s, 'ku', op(1)).nig; is('まちがえた式が先', [n2.k, n2.t, n2.x.a, n2.x.q], ['6x4', '6×4＝24', '24', '6 × 4 は？']);
// 新しい問題は1日 fresh 問まで・1日 day 問まで・にがてを先に
s = kid(2); C.setKana(s, 1); s.dj = { st: { 2: 1 } }; var cnt = {}; for (var z = 0; z < 20; z++) { var f = C.fk.next(s, op(0)); if (!f) break; cnt[f.t] = (cnt[f.t] || 0) + 1; C.fk.did(s, day(0), f.t, !!f.nw); if (f.nig) C.nigDone(s, f.nig, { right: true, sec: 5 }, day(0)); else if (f.wd) C.kanaDone(s, { g: 'ok', sec: 5, list: f.wd.list.filter(function (v) { return !v.given; }).map(function (v) { return { k: v.x.k, g: 'ok', first: v.first }; }) }, day(0)); } is('1日の数', [z, cnt.kt, cnt.ku, cnt.kn >= 4], [12, 2, 2, true]);
is('手書きだけの時は出さない', ['kt', 'ku'].map(function (t) { s.fk.n = { kt: 1, ku: 2 }[t]; return C.fk.next(s, op(1, { te: 1 })).t; }).every(function (t) { return t === 'kn' || t === 'kj'; }), true);
// ひらがな：読める字は数える。外れた字は、次の日に その1字だけ
s = kid(2); C.setKana(s, 1); s.hero.kana = { く: { b: 0, due: due0(0), n: 3, day: day(-1), k: 1 }, つ: { b: 0, due: due0(0), n: 3, day: day(-1), k: 1 } }; C.kanaDone(s, { g: 'ok', sec: 5, list: [{ k: 'つ', g: 'ok', raw: 'rough' }, { k: 'く', g: 'rough', raw: 'miss', miss: true, peek: true }] }, day(0)); is('形がくずれても読めれば1回・外れたら残す', [s.hero.kana.つ.b, s.hero.kana.く.b, s.hero.kana.く.m, s.hero.kana.く.ng], [1, 0, 1, 2]);
var w1 = C.kanaWord(s, KW, day(1), true), pen = w1.list.filter(function (v) { return !v.given; }); is('次の日は 言葉の中の「く」だけ書く', [pen.length > 0, pen.every(function (v) { return v.x.k === 'く' && !v.first && !v.cue; }), w1.word.length > 1], [true, true, true]); C.kanaDone(s, { g: 'ok', sec: 5, list: pen.map(function () { return { k: 'く', g: 'ok' }; }) }, day(1)); is('1字で書けたら 次は言葉ぜんぶ', [s.hero.kana.く.b, s.hero.kana.く.ng < 2], [1, true]);
// 前の記録から
s = kid(2); s.hero.kana = { く: { b: 0, due: due0(0), n: 2 } }; var D0 = {}; D0[day(-3)] = [{ b: 'kk', st: 'kk01', k: 'kk01:3', q: '「おかあさん」 正しいのは どれ？', a: 'おかあさん', w: ['おかさん'], ok: 1 }, { b: 'kk', st: 'kk01', k: 'x', a: 'がっこう', w: [], ok: 1 }, { b: 'pk', q: 'しきは？', a: '6×4＝24', w: ['6×4＝20'], ok: 1 }, { b: 'kn', l: [{ k: 'く', g: 'rough', ms: 1, pk: 1 }] }]; C.fk.nigSeed(s, D0, KY); C.fk.nigSeed(s, D0, KY);
is('前のまちがいを1回だけ入れる', [nn('kk01:3'), nn('kk01:0'), nn('6x4'), s.hero.kana.く.m], [[0, -2, 1, 1], [2, 11, 0, 1], [0, -2, 1, 0], 1]); is('表に まちがいが載る', C.fk.sheet(s, KAN, KW, day(0)).nig.map(function (v) { return v.ty + v.n + v.m; }).sort(), ['knく1', 'ktおかあさん1', 'ku6×4＝241']);
// 左右が反対の字
var mi = function (k) { return KW.ch[k].s.map(function (l) { return l.map(function (p) { return [109 - p[0], p[1]]; }); }); }; is('反対の字が分かる', 'くきさせろひ'.split('').map(function (k) { return Kanji.kagami(KW.ch[k].s, mi(k)); }), [true, true, true, true, true, true]); is('正しい字を反対と言わない', Object.keys(KW.ch).filter(function (k) { return Kanji.kagami(KW.ch[k].s, KW.ch[k].s); }), []);
console.log(bad ? 'NG ' + bad + '件' : '全部OK'); process.exit(bad ? 1 : 0);
