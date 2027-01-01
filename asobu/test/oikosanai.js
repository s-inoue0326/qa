// きょうだいのレベルを追い越さない（grow.js の g.lim・enkaku.js の setLim）。node asobu/test/oikosanai.js
var fs = require('fs'), P = __dirname + '/../', J = function (f) { return JSON.parse(fs.readFileSync(P + f, 'utf8')); }, R = J('data/rules.json'), G = require('../js/engine.js'), K = require('../js/enkaku.js'), bad = 0;
var C = require('../js/core.js').make(R, G, J('data/town.json'), require('../js/kyouka.js')), T = C.T;
function is(k, a, b) { var ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'ok' : 'NG', k, ok ? '' : JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }
function kid(lv) { var s = C.newSave(5); C.setMath(s, 1, 1); s.hero.lv = lv; s.hero.pass = 0; return s; }
function solve(s, n) { for (var i = 0; i < n; i++) { T.gain(s.hero, 10); C.solved(s); } }
var a = kid(3), b = kid(3); solve(a, 40); K.setLim(b, 8); solve(b, 40); is('相手より下なら、いつもと同じ', [a.hero.lv, a.hero.exp, a.coin], [b.hero.lv, b.hero.exp, b.coin]);
var s = kid(5), c0 = s.coin, was; K.setLim(s, 6); solve(s, 200); is('並ぶまで上がり、追い越さない', s.hero.lv, 6); is('その分は、ごほうびのコイン', s.coin > c0 + 500, true); var p0 = C.bar(s).p; solve(s, 1); is('棒は動き続ける', [C.bar(s).gift, C.bar(s).p !== p0], [true, true]);
var h = s.hero, e0 = h.exp; K.setLim(s, 7); solve(s, 20); is('相手が上がると、また上がる', h.lv, 7);
s = kid(8); K.setLim(s, 5); solve(s, 100); is('もう超えていても、下げない・上げない', s.hero.lv, 8);
is('止まっている間は、強さも扉も進まない（本人 2027-01-01）', [C.door(s).open, C.door(s).lv, C.door(s).wait], [false, 8, true]); K.setLim(s, 11); solve(s, 200); is('相手が章を越えたら、解いた分で開く', [s.hero.lv, C.door(s).open], [10, true]);
s = kid(9); s.hero.pass = 0; K.setLim(s, 10); solve(s, 200); is('相手がまだボスに勝っていない間は開かない', [s.hero.lv, C.door(s).open, C.door(s).wait], [10, false, true]);
s = kid(8); K.setLim(s, 5); s.hero.push = 600; var e1 = T.eff(s.hero); solve(s, 100); is('前に進んだ強さは下げない・増やさない', [e1 > 8, T.eff(s.hero)], [true, e1]); T.bossWon(s.hero); is('ボスに勝っても、レベルは追い越さない', s.hero.lv, 8); is('次の扉は、また解いてから', C.door(s).open, false); K.setLim(s, 9); solve(s, 1); is('まとめて上がらない', s.hero.lv <= 9, true);
function road(lim) { var s = kid(5), o = []; s.hero.exp = 0; if (lim) K.setLim(s, lim); for (var i = 0; i < 4; i++) { s.hero.pass = s.hero.won; var n = 0; while (!C.door(s).open && n < 5000) { solve(s, 1); n++; } o.push(n); T.bossWon(s.hero); } return o; }
is('相手がずっと先なら、扉までの問題数は同じ', road(900), road(0));
s = kid(29); s.hero.won = s.hero.pass = 3; s.hero.exp = 261; s.hero.push = 1850; K.setLim(s, 30); var e2 = T.eff(s.hero), ls = 0, up = 0; for (var i = 30; i <= 40; i++) { K.setLim(s, i); solve(s, 60); if (T.eff(s.hero) < e2) ls++; if (T.eff(s.hero) > Math.max(e2, i)) up++; } is('先に進んだ分は、レベルが追いつくまで そのまま（下がらない・相手を越えて のびない）', [ls, up, s.hero.lv, C.door(s).open], [0, 0, 40, false]); K.setLim(s, 41); is('相手が次の章に入ると開く', C.door(s).open, true);
s = kid(8); s.hero.bank = 900; s.hero.won = 1; K.setLim(s, 8); solve(s, 50); is('ためた経験値でも追い越さない', s.hero.lv, 8);
s = kid(5); K.setLim(s, 5); solve(s, 100); K.setLim(s, null); solve(s, 30); is('決まりを外すと、いつもどおり', [s.hero.lv > 5, 'lim' in s.hero], [true, false]);
s = kid(5); K.setLim(s, '9'); is('変な数字は入れない', 'lim' in s.hero, false);
s = kid(40); s.hero.won = s.hero.pass = 3; s.hero.exp = s.hero.bank = 0; K.setLim(s, 40); var c4 = s.coin; for (var q = 0; q < 300; q++) { T.gain(s.hero, 5); C.solved(s); } C.gift(s); is('章の上で待つ間も ごほうびになり、経験値は消えない', [s.coin - c4 >= 750, s.hero.bank, C.gohanN(s) > 0, C.door(s).wait], [true, 0, true, true]); K.setLim(s, 41); is('相手が進むと すぐ開く', C.door(s).open, true);
K.setLim(s, '40'); K.setLim(s, {}); is('変な数字では外れない', s.hero.lim, 41); K.setLim(s, undefined); is('抜けた返事では外れない', s.hero.lim, 41); s.friend = 'p1'; s.friends = ['p1']; K.apply(s, 'hazusu00', { friend: 'l0' }, { C: C, kumi: true }); is('選び直した後に届いた、前の「決めない」では外れない', s.hero.lim, 41); var ra = K.apply(s, 'hazusu01', { friend: 'l0' }, { C: C }); is('親の画面から外す', [ra.ng || null, 'lim' in s.hero, s.friend, s.friends.length], [null, false, 'p1', 1]);
var P3 = { id: 't270102b', t: 'x', g: 2, q: [['1+1', '2'], ['2+1', '3']] }; C.packs = function () { return [P2, P3]; }; s = kid(5); s.pack = { g: 2, st: {} }; s.pack.st[P2.id] = { 0: { r: 2, d: '2027-01-02', n: 2, w: 0 } }; C.packSumi(s, P3.id, 0, '2027-01-03'); is('復習まで済んだ問いは、撮り直しても出ない', s.pack.st[P3.id][0].r, 2);
// 3日待ったら扉が開く（本人 2027-01-01）
function day3(lv, won, lim, f) { var s = kid(lv), o = []; s.hero.won = s.hero.pass = won; s.hero.exp = 0; K.setLim(s, lim); for (var i = 1; i <= 6; i++) { if (f) f(s, i); C.matsu(s, '2027-01-0' + i); o.push(C.door(s).open ? 1 : 0); } return [o.join(''), s]; }
var w1 = day3(40, 3, 40); is('扉の前で、来た日から3日で開く', w1[0], '000111'); is('相手が遊ばず、並んで止まっていても3日で開く', day3(35, 3, 35)[0], '000111'); is('相手が毎日進む間は数え直す', day3(31, 3, 31, function (s, i) { K.setLim(s, 30 + i); s.hero.lv = 30 + i; })[0], '000000');
is('止まっていない子は開かない', day3(33, 3, 36)[0], '000000'); is('前に進んだ強さで扉の前にいる子は、相手が進んでいても来た日から3日', day3(30, 3, 30, function (s, i) { s.hero.push = 99999; K.setLim(s, 30 + i); })[0], '000111');
s = w1[1]; T.bossWon(s.hero); solve(s, 300); C.matsu(s, '2027-01-06'); is('勝った次の章は、また待つ・レベルは追い越さない', [s.hero.lv, C.door(s).open, 'ake' in s.hero], [40, false, false]);
// 別の番号で入った同じ面（matomete.js の sumi・core.js の packSumi）
var M = require('../js/matomete.js'), L = function (o) { return ['12+5', '9+8', '7+6', '15-7', '8+4'].map(function (q, i) { return { i: i, q: q, c: String(eval(q)), st: o[i] }; }); }, all = [1, 1, 1, 1, 1], X = { p: '3' }; s = kid(5); M.give(s, 'a', L([1, 1, 0, 1, 1]), 'M', X); is('数えた問いだけ分かる', [M.sumi(s, 'b', L(all), 'M', X), M.sumi(s, 'a', L(all), 'M', X)], [[0, 1, 3, 4], []]); M.give(s, 'a', L(all), 'M', X); delete s.mt.f.a; is('問いの印が消えた古い面も、全部できていれば全部', M.sumi(s, 'b', L(all), 'M', X).length, 5);
var P2 = { id: 't270101a', t: 'x', g: 2, q: [['1+1', '2'], ['2+1', '3']] }; C.packs = function () { return [P2]; }; s = kid(5); s.pack = { g: 2, st: {} }; var n9 = C.packDue(s, '2027-01-01').length, c9 = [s.coin, s.hero.exp]; C.packSumi(s, P2.id, 0, '2027-01-01'); is('数えた問いは もう出ない・ほうびは増えない', [n9, C.packDue(s, '2027-01-01').length, C.packDue(s, '2027-01-05').length, s.coin === c9[0], s.hero.exp === c9[1]], [2, 1, 2, true, true]);
console.log(bad ? 'NG ' + bad : '全部 ok'); process.exit(bad ? 1 : 0);
