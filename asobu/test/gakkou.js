// node asobu/test/gakkou.js … 学校の宿題（gakkou.js）：にた問題は3問だけ・次の日と1週間後に1問ずつ・育つのは1日1回・ほかの紙は今までどおり
const J = f => JSON.parse(require('fs').readFileSync(__dirname + '/../data/' + f)), G = require('../js/engine.js'), K = require('../js/kyouka.js'), P = require('../js/pack.js'), R = J('rules.json'), C = require('../js/core.js').make(R, G, J('town.json'), K);
let bad = 0; const is = (k, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ← ' + JSON.stringify(b)); };
const q = (n, b) => Array.from({ length: n }, (_, i) => [`${b + i} ＋ ${i + 5} は？`, String(b + 2 * i + 5), String(b + 2 * i + 6), String(b + 2 * i + 15), '一の位から']), pk = (id, d, n, b) => ({ id, d, g: 3, t: 'しゅくだい', w: 1, n, q: q(n, b) });
const Aa = 't270108aaaaaa', Bb = 't270108bbbbbb', Cc = 't270109cccccc', D = i => new Date(Date.UTC(2027, 0, 8 + i)).toISOString().slice(0, 10);
C.packs = P.all; P.set({ v: 1, packs: [pk(Aa, D(0), 10, 20), pk(Bb, D(0), 6, 50), pk(Cc, D(1), 8, 70)] });
const s = C.newSave(5); s.pack = { g: 3, st: {}, own: { [Aa]: 1, [Bb]: 1 } }; s.friend = 'x'; s.hero.grade = 3;
const p = id => P.all().find(x => x.id === id), now = d => C.owNow(s, d).map(x => x.p.id[7] + x.i), ans = (k, ok, d) => C.packDone(s, { sub: 'pk', k: { a: Aa, b: Bb, c: Cc }[k[0]] + ':' + k.slice(1), right: ok, sec: 9 }, d), O = s => C.owDay(s, D(0));
C.gk.add(s, p(Aa), D(0)); C.owEat(s, D(0), Aa); is('10問の紙でも3問（始め・中・終わり）', now(D(0)), ['a0', 'a5', 'a9']); is('ヤギのおなかも3', C.owDay(s, D(0)).N, 3);
C.gk.add(s, p(Bb), D(0)); C.owJoin(s, D(0), Bb); is('2枚目は1問だけ足す', now(D(0)), ['a0', 'a5', 'a9', 'b3']); is('1つの宿題になる', s.gk.h.length, 1); is('いくつ目', C.gk.count(s, Aa), { at: 1, n: 4 });
ans('a0', true, D(0)); is('2つ目', C.gk.count(s, Aa).at, 2); is('残っている間は、育たない', C.gk.end(s, D(0)), null); ans('a5', false, D(0)); ans('a9', true, D(0)); is('まちがえた物は、今日もう一度', now(D(0)), ['b3', 'a5']); ans('b3', true, D(0)); ans('a5', true, D(0)); is('終わり', [now(D(0)), C.owDay(s, D(0)).left], [[], 0]);
is('1回育つ', C.gk.end(s, D(0)), { n: 1, add: true, up: false }); s.ow.end = 1; is('同じ日に2回は育たない', C.gk.end(s, D(0)), null); is('その日の次の紙は無い', C.owPaper(s, D(0)), '');
// 次の日：新しい宿題＋前の日の1問
s.pack.own[Cc] = 2; C.gk.add(s, p(Cc), D(1)); C.owEat(s, D(1), Cc); is('次の日は、今日の3問＋きのう まちがえた1問', now(D(1)), ['c0', 'c4', 'c7', 'a5']); ans('a5', false, D(1)); is('復習をまちがえたら、もう一度出して終わり', now(D(1)), ['c0', 'c4', 'c7', 'a5']); ans('a5', true, D(1)); ['c0', 'c4', 'c7'].forEach(k => ans(k, true, D(1))); is('2日目の終わり', now(D(1)), []); is('2回目の育ち', C.gk.end(s, D(1)).n, 2);
for (const i of [3, 4, 5, 6]) is(i + '日後は、きのうの宿題の分だけ', C.packDue(s, D(i)).map(x => x.p.id[7]), ['c']);
is('1週間後の1問（まだの にた問題）', C.packDue(s, D(7)).map(x => x.p.id[7] + x.i), ['c1', 'a1']); ans('a1', true, D(7)); ans('c1', true, D(7)); is('その日はもう出ない', C.packDue(s, D(7)).length, 0); is('8日後は c の1週間後', C.packDue(s, D(8)).map(x => x.p.id[7]), ['c']); ans('c2', true, D(8)); is('全部すんだら出ない', [C.packDue(s, D(9)).length, C.packDue(s, D(60)).length], [0, 0]);
// 間があいた時は、次の日の分と1週間後の分を1問にまとめる
{ const t = C.newSave(6); t.pack = { g: 3, st: {}, own: { [Aa]: 1 } }; C.gk.add(t, p(Aa), D(0)); C.gk.of(t, Aa).q[Aa].forEach(i => { t.pack.st[Aa] = Object.assign(t.pack.st[Aa] || {}, { [i]: { r: 1, d: D(0), n: 1, w: 0 } }); }); is('10日あいたら1問', C.packDue(t, D(10)).length, 1); C.packDone(t, { sub: 'pk', k: Aa + ':' + C.packDue(t, D(10))[0].i, right: true, sec: 9 }, D(10)); is('すんだら出ない', C.packDue(t, D(11)).length, 0); }
// 丸つけの終わった紙：× の種類が先頭に来るので、前から3問
{ const t = C.newSave(8); t.pack = { g: 3, st: {}, own: { [Aa]: 1 } }; const g = C.gk.add(t, p(Aa), D(0), true); is('返ってきた紙は、前から3問', [g.q[Aa], C.gk.red(t, Aa), C.gk.red(s, Aa)], [[0, 1, 2], true, false]); }
// 途中でやめた問題は残る。ほかの紙は、全部の問題が出る
{ const t = C.newSave(7); t.pack = { g: 3, st: {}, own: { [Aa]: 1, [Bb]: 1 } }; C.gk.add(t, p(Aa), D(0)); C.packDone(t, { sub: 'pk', k: Aa + ':0', right: false, quit: true, sec: 3 }, D(0)); is('やめた問題は残る', C.gk.rest(t, C.gk.of(t, Aa)).length, 3); C.owEat(t, D(0), Bb); is('ほかの紙は、今までどおり全部', C.owNow(t, D(0)).length, 6); is('解いた数の表', [C.packCount(t, p(Aa)).n, C.packCount(t, p(Bb)).n], [3, 6]); }
is('育ちの段', [0, 4, 5, 24, 25, 40].map(n => { const v = C.gk.look(n); return [v.f, v.at, v.of, v.left]; }), [[1, 0, 5, 5], [1, 4, 5, 1], [2, 0, 20, 20], [2, 19, 20, 1], [3, 1, 1, 0], [3, 1, 1, 0]]);
console.log(bad ? 'NG ' + bad : 'OK'); process.exit(bad ? 1 : 0);
